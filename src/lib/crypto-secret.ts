/* Token hashing + AES-GCM for one-time password delivery. */
import { createCipheriv, createDecipheriv, createHash, randomBytes, randomInt } from 'node:crypto';

function key() {
  const raw = process.env.CREDENTIAL_SECRET || process.env.SEED_ADMIN_PASSWORD || 'factoryfix-dev-secret';
  return createHash('sha256').update(raw).digest();
}

export function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export function newClaimToken() {
  return randomBytes(32).toString('base64url');
}

/** Encrypt plaintext → `iv:tag:ciphertext` (all base64url). */
export function encryptSecret(plain: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64url')}.${tag.toString('base64url')}.${enc.toString('base64url')}`;
}

export function decryptSecret(payload: string) {
  const [ivB, tagB, dataB] = payload.split('.');
  if (!ivB || !tagB || !dataB) throw new Error('Invalid secret payload');
  const decipher = createDecipheriv('aes-256-gcm', key(), Buffer.from(ivB, 'base64url'));
  decipher.setAuthTag(Buffer.from(tagB, 'base64url'));
  return Buffer.concat([decipher.update(Buffer.from(dataB, 'base64url')), decipher.final()]).toString('utf8');
}

export function newOtp() {
  return String(randomInt(100000, 999999));
}
