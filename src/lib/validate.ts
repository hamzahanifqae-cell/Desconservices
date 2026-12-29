/* Rules for people's names, phone numbers, emails and attached files, shared by the forms and the Server Actions. */
export const onlyLetters = (v: string) => v.replace(/[^\p{L}\p{M} ]/gu, '');
export const onlyDigits = (v: string) => v.replace(/[^0-9]/g, '');

/** Each returns the message to show, or '' when the value is fine. */
export const nameError = (v: string) => (/^\p{L}[\p{L}\p{M} ]*$/u.test(v.trim()) ? '' : 'The name can only have letters (no numbers or symbols).');
export const phoneError = (v: string) => (/^[0-9]{10,13}$/.test(v.trim()) ? '' : 'The phone number can only have digits, 10 to 13 of them, e.g. 03001234567.');
/** Any provider (Gmail, Yahoo, Outlook, a company's own…): one @, no spaces, and a domain with an ending such as .com or .com.pk. */
export const emailError = (v: string) => (/^(?=.{6,200}$)[a-z0-9_]+(?:(?:\.|[%+'-]+)[a-z0-9_]+)*[+-]?@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i.test(v.trim()) ? '' : 'Please enter a full email address, e.g. name@example.com.');

/** The most one file, and everything attached to one form, may weigh. Above it Next.js would cut the upload off (bodySizeLimit). */
export const MAX_FILE = 10 * 1024 * 1024;
const MAX_FILES = 12, FILE_TYPES = /\.(jpe?g|png|webp|gif|heic|heif|pdf|docx?|xlsx?)$/i;
export const fileError = (f: { name: string; size: number }) =>
  f.size > MAX_FILE ? `${f.name} is larger than 10 MB.` : !FILE_TYPES.test(f.name) ? `${f.name} cannot be sent. Use photos, PDF, Word or Excel files.` : '';
export const filesError = (files: { name: string; size: number }[]) =>
  files.length > MAX_FILES ? `Please send up to ${MAX_FILES} files at a time.` : files.map(fileError).find(Boolean) ?? '';

/** A password the office sets for a client or an engineer: 8 to 18 characters. */
export const givenPasswordError = (v: string) => (v.length < 8 ? 'The password must be at least 8 characters.' : v.length > 18 ? `The password can have at most 18 characters. This one has ${v.length}.` : '');

/** A new password: at least 8 characters, typed twice. */
export function checkNewPassword(fd: FormData): { password: string } | { error: string } {
  const password = String(fd.get('password') ?? '');
  if (password.length < 8) return { error: 'The password must be at least 8 characters.' };
  if (password !== String(fd.get('passwordConfirm') ?? '')) return { error: 'The two passwords do not match.' };
  return { password };
}

/** Made-up sign-in addresses (…@desconservices.demo) that no email can reach. */
export const noInbox = (email: string) => /\.demo$/i.test(email.trim());
