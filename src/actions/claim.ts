'use server';
/* One-time secure password reveal after email OTP. */
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { db, schema as s } from '@/db';
import { decryptSecret, hashToken, newOtp } from '@/lib/crypto-secret';
import { claimOtpEmail } from '@/lib/email-templates';
import { sendMail } from '@/lib/mail';
import { countAttempt, tooMany } from '@/lib/throttle';

export type ClaimResult = { ok?: boolean; error?: string; message?: string; password?: string };

const fail = (error: string): ClaimResult => ({ error });
const done = (r: ClaimResult = { ok: true }): ClaimResult => ({ ok: true, ...r });

/** Keep ciphertext briefly after reveal so a remount can still show the password. */
const GRACE_MS = 30 * 60 * 1000;

async function loadClaim(token: string) {
  if (!token || token.length < 20) return null;
  const [row] = await db.select().from(s.credentialClaims).where(eq(s.credentialClaims.tokenHash, hashToken(token)));
  return row ?? null;
}

function tryDecrypt(passwordEnc: string | null | undefined): string | null {
  if (!passwordEnc) return null;
  try {
    return decryptSecret(passwordEnc);
  } catch {
    return null;
  }
}

function inGrace(revealedAt: Date | null | undefined) {
  if (!revealedAt) return false;
  return Date.now() - revealedAt.getTime() < GRACE_MS;
}

export async function getClaimStatus(token: string) {
  const claim = await loadClaim(token);
  if (!claim) return { error: 'This link is invalid.' } as const;
  if (claim.expiresAt.getTime() < Date.now() && !claim.revealedAt) {
    return { error: 'This link has expired. Ask Desconservices to send a new one.' } as const;
  }
  const [client] = await db.select().from(s.clients).where(eq(s.clients.id, claim.clientId));

  if (claim.revealedAt) {
    const gracePassword = inGrace(claim.revealedAt) ? tryDecrypt(claim.passwordEnc) : null;
    // Past grace: wipe leftover ciphertext if any
    if (!gracePassword && claim.passwordEnc) {
      await db.update(s.credentialClaims).set({ passwordEnc: '' }).where(eq(s.credentialClaims.id, claim.id));
    }
    return {
      ok: true as const,
      revealed: true as const,
      email: claim.email,
      contactName: client?.contactName ?? 'there',
      companyName: client?.name ?? 'your company',
      otpSent: false,
      password: gracePassword ?? undefined,
    };
  }

  return {
    ok: true as const,
    revealed: false as const,
    email: claim.email,
    contactName: client?.contactName ?? 'there',
    companyName: client?.name ?? 'your company',
    otpSent: Boolean(claim.otpHash && claim.otpExpiresAt && claim.otpExpiresAt.getTime() > Date.now()),
    password: undefined as string | undefined,
  };
}

export async function sendClaimOtp(token: string): Promise<ClaimResult> {
  const claim = await loadClaim(token);
  if (!claim) return fail('This link is invalid.');
  if (claim.revealedAt) return fail('This password was already viewed.');
  if (claim.expiresAt.getTime() < Date.now()) return fail('This link has expired.');

  const key = `otp:${claim.id}`; // each new code allows 5 more guesses, so new codes are limited too
  if (await tooMany(key, 5, 60)) return fail('Too many codes were sent. Please try again in an hour.');
  await countAttempt(key);

  const otp = newOtp();
  const otpHash = await bcrypt.hash(otp, 8);
  await db.update(s.credentialClaims).set({
    otpHash,
    otpExpiresAt: new Date(Date.now() + 10 * 60 * 1000),
    otpAttempts: 0,
  }).where(eq(s.credentialClaims.id, claim.id));

  const [client] = await db.select().from(s.clients).where(eq(s.clients.id, claim.clientId));
  const mail = claimOtpEmail({ contactName: client?.contactName ?? 'there', otp });
  const sent = await sendMail({ to: claim.email, subject: 'Your Desconservices verification code', text: mail.text, html: mail.html });

  // without a working mail server the code must never appear on a live page: whoever holds the link could read it
  if (sent.skipped && process.env.NODE_ENV === 'production') return fail('The code could not be sent. Please contact Desconservices.');
  return done({
    message: sent.skipped
      ? `Code sent (dev mode). Check the server console — code: ${otp}`
      : `We sent a 6-digit code to ${claim.email}`,
  });
}

export async function verifyClaimOtp(token: string, otp: string): Promise<ClaimResult> {
  const claim = await loadClaim(token);
  if (!claim) return fail('This link is invalid.');
  if (claim.revealedAt) {
    // Remount race: OTP already verified — return password again while grace window is open
    if (inGrace(claim.revealedAt)) {
      const password = tryDecrypt(claim.passwordEnc);
      if (password) return done({ password, message: 'Password unlocked. Copy it now — it will not be shown again.' });
    }
    return fail('This password was already viewed on this link. Ask Desconservices to send a new secure link.');
  }
  if (claim.expiresAt.getTime() < Date.now()) return fail('This link has expired.');
  if (!claim.otpHash || !claim.otpExpiresAt) return fail('Request a verification code first.');
  if (claim.otpExpiresAt.getTime() < Date.now()) return fail('That code expired. Request a new one.');
  if (claim.otpAttempts >= 5) return fail('Too many attempts. Request a new code.');

  const match = await bcrypt.compare(otp.trim(), claim.otpHash);
  if (!match) {
    await db.update(s.credentialClaims).set({ otpAttempts: claim.otpAttempts + 1 }).where(eq(s.credentialClaims.id, claim.id));
    return fail('Incorrect code. Try again.');
  }

  if (!claim.passwordEnc) return fail('Password is no longer available on this link. Ask Desconservices to send a new one.');

  const password = tryDecrypt(claim.passwordEnc);
  if (!password) return fail('Could not unlock the password. Contact Desconservices.');

  // Mark revealed but KEEP ciphertext for a short grace window (survives remounts).
  await db.update(s.credentialClaims).set({
    revealedAt: new Date(),
    otpHash: null,
    otpExpiresAt: null,
  }).where(eq(s.credentialClaims.id, claim.id));

  return done({ password, message: 'Password unlocked. Copy it now — it will not be shown again.' });
}

/** Clear ciphertext after the user has copied the password (or left the page). */
export async function acknowledgeClaimPassword(token: string): Promise<ClaimResult> {
  const claim = await loadClaim(token);
  if (!claim) return fail('This link is invalid.');
  if (!claim.revealedAt) return fail('Verify your email first.');
  await db.update(s.credentialClaims).set({ passwordEnc: '' }).where(eq(s.credentialClaims.id, claim.id));
  return done();
}
