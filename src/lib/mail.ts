/* Email helper. Configure SMTP_* in .env.local to send real mail; otherwise logs to the server console. */
import nodemailer from 'nodemailer';
import { EMAIL_LOGO_CID, EMAIL_LOGO_PNG } from './email-logo';

export type MailPayload = {
  to: string;
  subject: string;
  text: string;
  html?: string;
  /** When set, Reply goes to this address (e.g. the client who submitted the form). */
  replyTo?: string | { name: string; address: string };
};

export function mailConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

/** Always send as "Desconservices <address>" so inboxes show the brand name (not "me" for other recipients). */
function fromAddress() {
  const name = (process.env.SMTP_FROM_NAME || 'Desconservices').replace(/^["']|["']$/g, '').trim() || 'Desconservices';
  const raw = (process.env.SMTP_FROM || process.env.SMTP_USER || '').replace(/^["']|["']$/g, '').trim();
  const match = raw.match(/^(.*?<)?\s*([^<>\s]+@[^<>\s]+)\s*>?$/);
  const address = match?.[2] || process.env.SMTP_USER || 'noreply@desconservices.local';
  return { name, address };
}

export async function sendMail(payload: MailPayload): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const from = fromAddress();
  if (!mailConfigured()) {
    console.info('[mail:dev] SMTP not configured — message logged only\n', {
      from: `${from.name} <${from.address}>`, to: payload.to, subject: payload.subject, text: payload.text,
    });
    return { ok: true, skipped: true };
  }
  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || '' } : undefined,
    });
    await transporter.sendMail({
      from,
      to: payload.to,
      replyTo: payload.replyTo,
      subject: payload.subject,
      text: payload.text,
      html: payload.html ?? `<pre style="font-family:sans-serif">${payload.text}</pre>`,
      attachments: payload.html?.includes(`cid:${EMAIL_LOGO_CID}`)
        ? [{ filename: 'desconservices.png', content: EMAIL_LOGO_PNG, encoding: 'base64', contentType: 'image/png', cid: EMAIL_LOGO_CID, contentDisposition: 'inline' }]
        : undefined,
    });
    return { ok: true };
  } catch (e) {
    const error = e instanceof Error ? e.message : 'Failed to send email';
    console.error('[mail]', error);
    return { ok: false, error };
  }
}

/** Address of the site, for links in emails. */
export function appUrl() {
  return (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');
}

export function adminInbox() {
  return process.env.ADMIN_NOTIFY_EMAIL || process.env.SMTP_USER || process.env.SEED_ADMIN_EMAIL || 'admin@desconservices.demo';
}
