'use server';
/* Public new-client signup + admin approve/reject with emailed credentials. */
import { revalidatePath } from 'next/cache';
import { and, eq, sql } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { db, schema as s } from '@/db';
import { currentAdmin } from '@/lib/auth';
import { encryptSecret, hashToken, newClaimToken } from '@/lib/crypto-secret';
import { credentialsEmail, rejectionEmail, signupRequestEmail } from '@/lib/email-templates';
import { adminInbox, sendMail } from '@/lib/mail';
import { notify, str } from '@/lib/mutate';
import { emailError, nameError, phoneError } from '@/lib/validate';
import { countAttempt, tooMany, visitorIp } from '@/lib/throttle';

export type Result = { ok?: boolean; error?: string; message?: string };
const done = (r: Result = { ok: true }): Result => { revalidatePath('/', 'layout'); return { ok: true, ...r }; };
const fail = (error: string): Result => ({ error });

function appUrl() {
  return (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');
}

export async function requestClientAccess(fd: FormData): Promise<Result> {
  const companyName = str(fd, 'companyName');
  const industry = str(fd, 'industry') || 'Other';
  const contactName = str(fd, 'contactName');
  const contactRole = str(fd, 'contactRole') || 'Contact';
  const email = str(fd, 'email').toLowerCase();
  const phone = str(fd, 'phone');
  const plantName = str(fd, 'plantName');
  const plantCity = str(fd, 'plantCity');
  const plantAddress = str(fd, 'plantAddress');
  const notes = str(fd, 'notes').slice(0, 1000);

  if (!companyName || !contactName || !email || !phone || !plantName || !plantCity || !plantAddress) {
    return fail('Please fill in all required fields.');
  }
  const wrong = nameError(contactName) || emailError(email) || phoneError(phone);
  if (wrong) return fail(wrong);

  // 10 an hour per connection; when the address is unknown, a site-wide cap of 50 an hour instead
  const ip = await visitorIp();
  const key = ip ? `signup:${ip}` : 'signup:all';
  if (await tooMany(key, ip ? 10 : 50, 60)) return fail('Too many requests right now. Please try again in an hour.');
  await countAttempt(key);

  const [existingClient] = await db.select({ id: s.clients.id }).from(s.clients).where(eq(sql`lower(${s.clients.email})`, email));
  if (existingClient) return fail('An account with this email already exists. Please sign in.');

  const [pending] = await db.select({ id: s.clientApplications.id }).from(s.clientApplications)
    .where(and(eq(sql`lower(${s.clientApplications.email})`, email), eq(s.clientApplications.status, 'pending')));
  if (pending) return fail('You already have a pending request. Our team will email you soon.');

  const [row] = await db.insert(s.clientApplications).values({
    companyName, industry, contactName, contactRole, email, phone, plantName, plantCity, plantAddress, notes,
  }).returning({ id: s.clientApplications.id });

  const link = `/admin/clients?tab=applications&id=${row.id}`;
  await notify('admin', `New client signup: ${companyName} (${contactName})`, link);

  const mail = signupRequestEmail({
    companyName, industry, contactName, contactRole, email, phone, plantName, plantCity, plantAddress, notes,
    reviewUrl: `${appUrl()}${link}`,
  });
  const adminMail = await sendMail({
    to: adminInbox(),
    subject: `New client access request — ${companyName}`,
    text: mail.text,
    html: mail.html,
    // Client did not send this mail — Desconservices did. Reply-To lets you answer the client directly.
    replyTo: { name: `${contactName} via ${companyName}`, address: email },
  });

  return done({
    message: adminMail.skipped
      ? 'Request sent. Our team will review it and email your login details.'
      : 'Request sent. Check your email — we will reply with login details after review.',
  });
}

function slugId(name: string) {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 12) || 'client';
  return `c-${base}-${Date.now().toString(36)}`;
}

export async function approveClientApplication(applicationId: number, fd: FormData): Promise<Result> {
  const a = await currentAdmin();
  if (!a) return fail('Please sign in again.');
  const [app] = await db.select().from(s.clientApplications).where(eq(s.clientApplications.id, applicationId));
  if (!app || app.status !== 'pending') return fail('This application is not pending.');

  const [taken] = await db.select({ id: s.clients.id }).from(s.clients).where(eq(sql`lower(${s.clients.email})`, app.email.toLowerCase()));
  if (taken) return fail('A client with this email already exists.');

  const password = str(fd, 'password');
  const passwordConfirm = str(fd, 'passwordConfirm');
  if (password.length < 8) return fail('Password must be at least 8 characters.');
  if (password !== passwordConfirm) return fail('Passwords do not match.');
  const passwordHash = await bcrypt.hash(password, 10);
  const clientId = slugId(app.companyName);
  const plantId = `p-${Date.now().toString(36)}`;

  await db.insert(s.clients).values({
    id: clientId,
    name: app.companyName,
    industry: app.industry,
    contactName: app.contactName,
    contactRole: app.contactRole,
    email: app.email.toLowerCase(),
    phone: app.phone,
    passwordHash,
  });
  await db.insert(s.plants).values({
    id: plantId,
    clientId,
    name: app.plantName,
    city: app.plantCity,
    address: app.plantAddress,
  });
  await db.update(s.clientApplications).set({
    status: 'approved',
    adminNote: `Approved by ${a.name}`,
    reviewedAt: new Date(),
  }).where(eq(s.clientApplications.id, applicationId));

  const claimToken = newClaimToken();
  await db.insert(s.credentialClaims).values({
    clientId,
    tokenHash: hashToken(claimToken),
    passwordEnc: encryptSecret(password),
    email: app.email.toLowerCase(),
    expiresAt: new Date(Date.now() + 7 * 864e5),
  });

  const loginUrl = `${appUrl()}/client/login`;
  const claimUrl = `${appUrl()}/client/claim/${claimToken}`;
  const mail = credentialsEmail({
    contactName: app.contactName,
    companyName: app.companyName,
    email: app.email,
    claimUrl,
    loginUrl,
  });
  const mailed = await sendMail({
    to: app.email,
    subject: 'Your Desconservices client account is ready',
    text: mail.text,
    html: mail.html,
  });

  if (!mailed.ok) {
    return done({
      message: `Account created, but email failed (${mailed.error ?? 'unknown'}). Secure link (copy manually): ${claimUrl}`,
    });
  }

  await notify('admin', `Credentials created for ${app.companyName}`, `/admin/clients`);
  return done({
    message: mailed.skipped
      ? `Account created. Secure link (dev): ${claimUrl}`
      : `Account created. Secure password link emailed to ${app.email}`,
  });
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

/** Reset client password + email a fresh secure claim link (for burned / lost links). */
export async function reissueSecurePasswordLink(applicationId: number, fd: FormData): Promise<Result> {
  const a = await currentAdmin();
  if (!a) return fail('Please sign in again.');

  const [app] = await db.select().from(s.clientApplications).where(eq(s.clientApplications.id, applicationId));
  if (!app || app.status !== 'approved') return fail('Only approved applications can get a new link.');

  const [client] = await db.select().from(s.clients).where(eq(sql`lower(${s.clients.email})`, app.email.toLowerCase()));
  if (!client) return fail('Client account not found for this application.');

  const password = str(fd, 'password');
  const passwordConfirm = str(fd, 'passwordConfirm');
  if (password.length < 8) return fail('Password must be at least 8 characters.');
  if (password !== passwordConfirm) return fail('Passwords do not match.');

  const passwordHash = await bcrypt.hash(password, 10);
  await db.update(s.clients).set({ passwordHash }).where(eq(s.clients.id, client.id));

  // Invalidate prior claims for this client
  await db.update(s.credentialClaims).set({
    passwordEnc: '',
    revealedAt: new Date(),
    expiresAt: new Date(),
  }).where(eq(s.credentialClaims.clientId, client.id));

  const claimToken = newClaimToken();
  await db.insert(s.credentialClaims).values({
    clientId: client.id,
    tokenHash: hashToken(claimToken),
    passwordEnc: encryptSecret(password),
    email: client.email.toLowerCase(),
    expiresAt: new Date(Date.now() + 7 * 864e5),
  });

  const loginUrl = `${appUrl()}/client/login`;
  const claimUrl = `${appUrl()}/client/claim/${claimToken}`;
  const mail = credentialsEmail({
    contactName: client.contactName,
    companyName: client.name,
    email: client.email,
    claimUrl,
    loginUrl,
  });
  const mailed = await sendMail({
    to: client.email,
    subject: 'Your Desconservices password link (new)',
    text: mail.text,
    html: mail.html,
  });

  if (!mailed.ok) {
    return done({
      message: `Password updated, but email failed (${mailed.error ?? 'unknown'}). Secure link (copy manually): ${claimUrl}`,
    });
  }

  await notify('admin', `New secure password link sent to ${client.name}`, `/admin/clients`);
  return done({
    message: mailed.skipped
      ? `New link (dev): ${claimUrl}`
      : `New secure password link emailed to ${client.email}`,
  });
}
