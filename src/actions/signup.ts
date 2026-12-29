'use server';
/* New client accounts: asked for on the sign-in page and approved, or added by the admin. Either way the admin sets the first password and the client gets a welcome email with a private link that shows it once. */
import { revalidatePath } from 'next/cache';
import { and, eq, isNull, sql } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { db, schema as s } from '@/db';
import { currentAdmin } from '@/lib/auth';
import { CITIES } from '@/lib/format';
import { encryptSecret, hashToken, newClaimToken } from '@/lib/crypto-secret';
import { rejectionEmail, signupRequestEmail, welcomeEmail } from '@/lib/email-templates';
import { adminInbox, appUrl, sendMail } from '@/lib/mail';
import { notify, str } from '@/lib/mutate';
import { givenPasswordError, emailError, nameError } from '@/lib/validate';
import { countAttempt, tooMany, visitorIp } from '@/lib/throttle';

export type Result = { ok?: boolean; error?: string; message?: string };
const done = (r: Result = { ok: true }): Result => { revalidatePath('/', 'layout'); return { ok: true, ...r }; };
const fail = (error: string): Result => ({ error });

const LINK_DAYS = 7;
const TAKEN = 'A client with this email already exists.';
const newClientId = (name: string) => `c-${name.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 12) || 'client'}-${Date.now().toString(36)}`;
const pendingFor = (email: string) => and(eq(sql`lower(${s.clientApplications.email})`, email), eq(s.clientApplications.status, 'pending'));

export async function requestClientAccess(fd: FormData): Promise<Result> {
  const companyName = str(fd, 'companyName').slice(0, 100), contactName = str(fd, 'contactName').slice(0, 100);
  const email = str(fd, 'email').toLowerCase(), city = str(fd, 'city');
  if (!companyName || !contactName || !email) return fail('Please fill in all required fields.');
  if (!CITIES.includes(city)) return fail('Please choose your city.');
  const wrong = nameError(contactName) || emailError(email);
  if (wrong) return fail(wrong);

  // 10 an hour per connection; when the address is unknown, a site-wide cap of 50 an hour instead
  const ip = await visitorIp();
  const key = ip ? `signup:${ip}` : 'signup:all';
  if (await tooMany(key, ip ? 10 : 50, 60)) return fail('Too many requests right now. Please try again in an hour.');
  await countAttempt(key);

  const [existingClient] = await db.select({ id: s.clients.id }).from(s.clients).where(eq(sql`lower(${s.clients.email})`, email));
  if (existingClient) return fail('An account with this email already exists. Please sign in.');
  const [pending] = await db.select({ id: s.clientApplications.id }).from(s.clientApplications).where(pendingFor(email));
  if (pending) return fail('You already have a pending request. Our team will email you soon.');

  // the other details are filled in later, on the client's own profile page
  const [row] = await db.insert(s.clientApplications).values({ companyName, contactName, email, industry: '', contactRole: '', phone: '', plantName: '', plantCity: city, plantAddress: '' })
    .returning({ id: s.clientApplications.id });
  const link = `/admin/clients?tab=applications&id=${row.id}`;
  await notify('admin', `New client signup: ${companyName} (${contactName})`, link);
  await sendMail({
    to: adminInbox(),
    subject: `New client access request — ${companyName}`,
    ...signupRequestEmail({ companyName, contactName, email, city, reviewUrl: `${appUrl()}${link}` }),
    // Client did not send this mail — Desconservices did. Reply-To lets you answer the client directly.
    replyTo: { name: `${contactName} via ${companyName}`, address: email },
  });
  return done({ message: 'Our team will review it. Once it is approved, we will email you a private link to your password.' });
}

/** The password the admin types for the client. */
async function officePassword(fd: FormData) {
  const password = String(fd.get('password') ?? '');
  const wrong = givenPasswordError(password);
  if (wrong) return { error: wrong };
  return { password, hash: await bcrypt.hash(password, 10) };
}

/** Emails a private link that shows the password once, after a code (earlier links stop working). Returns the sentence to show the admin. */
async function sendWelcome(c: { id: string; name: string; contactName: string; email: string }, password: string) {
  await db.update(s.credentialClaims).set({ passwordEnc: '', expiresAt: new Date() }).where(and(eq(s.credentialClaims.clientId, c.id), isNull(s.credentialClaims.revealedAt)));
  const token = newClaimToken();
  await db.insert(s.credentialClaims).values({ clientId: c.id, tokenHash: hashToken(token), passwordEnc: encryptSecret(password), email: c.email, expiresAt: new Date(Date.now() + LINK_DAYS * 864e5) });
  const mailed = await sendMail({
    to: c.email, subject: 'Welcome to Desconservices: your account is ready',
    ...welcomeEmail({ contactName: c.contactName, companyName: c.name, email: c.email, claimUrl: `${appUrl()}/client/claim/${token}`, loginUrl: `${appUrl()}/client/login`, days: LINK_DAYS }),
  });
  return mailed.ok && !mailed.skipped ? `Welcome email sent to ${c.email}` : 'The welcome email could not be sent. Please give the client the password yourself.';
}

/** Clients → Add client: a name, an email and a password. */
export async function addClient(fd: FormData): Promise<Result> {
  if (!await currentAdmin()) return fail('Please sign in again.');
  const name = str(fd, 'name'), email = str(fd, 'email').toLowerCase();
  if (name.length < 2 || name.length > 100) return fail('Please enter the client’s name.');
  const wrong = emailError(email);
  if (wrong) return fail(wrong);
  const pw = await officePassword(fd);
  if ('error' in pw) return fail(pw.error!);
  const [client] = await db.insert(s.clients).values({ id: newClientId(name), name, contactName: name, email, industry: '', contactRole: '', phone: '', passwordHash: pw.hash })
    .onConflictDoNothing({ target: s.clients.email }).returning();
  if (!client) return fail(TAKEN);
  // they had also asked for an account themselves: nothing is left to approve
  await db.update(s.clientApplications).set({ status: 'approved', adminNote: 'Added by the office', reviewedAt: new Date() }).where(pendingFor(email));
  return done({ message: `${name} added. ${await sendWelcome(client, pw.password)}` });
}

export async function approveClientApplication(applicationId: number, fd: FormData): Promise<Result> {
  const a = await currentAdmin();
  if (!a) return fail('Please sign in again.');
  const pw = await officePassword(fd);
  if ('error' in pw) return fail(pw.error!);
  const made = await db.transaction(async tx => {
    const [app] = await tx.select().from(s.clientApplications).where(eq(s.clientApplications.id, applicationId)).for('update');
    if (!app || app.status !== 'pending') return 'This application is not pending.';
    const [client] = await tx.insert(s.clients).values({
      id: newClientId(app.companyName), name: app.companyName, industry: app.industry, contactName: app.contactName, contactRole: app.contactRole, email: app.email.toLowerCase(), phone: app.phone, city: app.plantCity, passwordHash: pw.hash,
    }).onConflictDoNothing({ target: s.clients.email }).returning();
    if (!client) return TAKEN;
    // requests sent before the form was shortened came with a plant
    if (app.plantName) await tx.insert(s.plants).values({ id: `p-${Date.now().toString(36)}`, clientId: client.id, name: app.plantName, city: app.plantCity, address: app.plantAddress });
    await tx.update(s.clientApplications).set({ status: 'approved', adminNote: `Approved by ${a.name}`, reviewedAt: new Date() }).where(eq(s.clientApplications.id, app.id));
    return client;
  });
  if (typeof made === 'string') return fail(made);
  return done({ message: `${made.name} approved. ${await sendWelcome(made, pw.password)}` });
}

export async function rejectClientApplication(applicationId: number, fd: FormData): Promise<Result> {
  const a = await currentAdmin();
  if (!a) return fail('Please sign in again.');
  const reason = str(fd, 'reason') || 'Not approved at this time';
  const [app] = await db.select().from(s.clientApplications).where(eq(s.clientApplications.id, applicationId));
  if (!app || app.status !== 'pending') return fail('This application is not pending.');

  await db.update(s.clientApplications).set({
    status: 'rejected',
    adminNote: reason,
    reviewedAt: new Date(),
  }).where(eq(s.clientApplications.id, applicationId));

  const mail = rejectionEmail({ contactName: app.contactName, companyName: app.companyName, reason });
  await sendMail({
    to: app.email,
    subject: 'Desconservices access request update',
    text: mail.text,
    html: mail.html,
  });

  return done({ message: 'Application rejected and applicant notified.' });
}

/** A new password and a fresh private link, for a client who lost the first one. */
export async function reissueSecurePasswordLink(applicationId: number, fd: FormData): Promise<Result> {
  if (!await currentAdmin()) return fail('Please sign in again.');
  const [app] = await db.select().from(s.clientApplications).where(eq(s.clientApplications.id, applicationId));
  if (!app || app.status !== 'approved') return fail('Only approved applications can get a new link.');
  const pw = await officePassword(fd);
  if ('error' in pw) return fail(pw.error!);
  const [client] = await db.update(s.clients).set({ passwordHash: pw.hash }).where(eq(sql`lower(${s.clients.email})`, app.email.toLowerCase())).returning();
  if (!client) return fail('Client account not found for this application.');
  return done({ message: `New password set. ${await sendWelcome(client, pw.password)}` });
}
