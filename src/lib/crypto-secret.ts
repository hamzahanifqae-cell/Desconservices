/* Codes, and reading the links of older welcome emails. */
import { createDecipheriv, createHash, randomInt } from 'node:crypto';

function key() {
  const raw = process.env.CREDENTIAL_SECRET || process.env.SEED_ADMIN_PASSWORD || 'factoryfix-dev-secret';
  return createHash('sha256').update(raw).digest();
}

export function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

/** Opens `iv:tag:ciphertext` (all base64url) from an older welcome link. */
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
