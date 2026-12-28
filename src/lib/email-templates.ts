/* HTML email layouts for Desconservices transactional mail (table-based for Gmail/Outlook).
   Styled after the Vuexy theme used by the portals: brand blue from the logo, #f8f7fa canvas, Public Sans,
   6px-radius cards with soft shadows, tinted "label" badges. Every gradient has a solid bgcolor fallback for Outlook. */

import { EMAIL_LOGO_CID } from './email-logo';

const LOGO_RED = '#e6161b';
const BRAND = '#01549b';
const BRAND_LIGHT = '#2b7cc0';
const BRAND_SOFT = '#e1edf7';
const INK = '#2b3646';
const MUTED = '#465364';
const FAINT = '#5d6b7c';
const BORDER = '#e6e6e8';
const CANVAS = '#f8f7fa';
const WHITE = '#ffffff';
const TEAL = '#12743d';
const TEAL_SOFT = '#ddf6e8';
const DANGER = '#c9252d';
const DANGER_SOFT = '#ffe2e3';
const FONT = "'Public Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif";

function esc(s: string) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function layout(opts: { preheader: string; title: string; body: string; footerNote?: string }) {
  const year = new Date().getFullYear();
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <link href="https://fonts.googleapis.com/css2?family=Public+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <title>${esc(opts.title)}</title>
</head>
<body style="margin:0;padding:0;background:${CANVAS};-webkit-font-smoothing:antialiased;font-family:${FONT};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(opts.preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${CANVAS}" style="background:${CANVAS};padding:28px 16px 36px;">
    <tr>
      <td align="center">
        <!-- logo above the card, as on the Vuexy sign-in pages -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
          <tr>
            <td style="padding:0 4px 18px;font-family:${FONT};">
              <img src="cid:${EMAIL_LOGO_CID}" width="56" height="56" alt="" style="display:inline-block;width:56px;height:56px;border:0;vertical-align:middle;" />
              <span style="font-size:20px;font-weight:700;color:${INK};letter-spacing:.01em;text-transform:uppercase;margin-left:8px;vertical-align:middle;">Descon<span style="color:${LOGO_RED};">services</span></span>
            </td>
          </tr>
        </table>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${WHITE}" style="max-width:560px;background:${WHITE};border-radius:6px;overflow:hidden;box-shadow:0 3px 12px rgba(47,43,61,.14);">
          <!-- brand banner -->
          <tr>
            <td bgcolor="${BRAND}" style="background:${BRAND};background-image:linear-gradient(72.47deg,${BRAND} 22.16%,${BRAND_LIGHT} 76.47%);padding:22px 32px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="font-family:${FONT};font-size:12px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:rgba(255,255,255,.85);">Industrial services, on demand</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:30px 32px 6px;font-family:${FONT};color:${INK};">
              ${opts.body}
            </td>
          </tr>
          <tr>
            <td style="padding:6px 32px 26px;font-family:${FONT};">
              <p style="margin:0;font-size:12px;line-height:1.55;color:${FAINT};">${esc(opts.footerNote || 'You are receiving this because of activity on Desconservices.')}</p>
            </td>
          </tr>
        </table>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
          <tr>
            <td style="padding:18px 8px 0;font-family:${FONT};font-size:12px;line-height:1.6;color:${FAINT};text-align:center;">
              © ${year} Desconservices · Industrial workforce services
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function heading(text: string) {
  return `<h1 style="margin:0 0 10px;font-family:${FONT};font-size:22px;line-height:1.35;font-weight:600;color:${INK};">${esc(text)}</h1>`;
}

function para(text: string) {
  return `<p style="margin:0 0 22px;font-family:${FONT};font-size:15px;line-height:1.6;color:${MUTED};">${esc(text)}</p>`;
}

function button(href: string, label: string, color = BRAND) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0 24px;">
    <tr>
      <td bgcolor="${color}" style="border-radius:6px;background:${color};box-shadow:0 2px 6px rgba(1,84,155,.38);">
        <a href="${esc(href)}" style="display:inline-block;padding:12px 24px;font-family:${FONT};font-size:14px;font-weight:600;color:${WHITE};text-decoration:none;border-radius:6px;">${esc(label)} &rarr;</a>
      </td>
    </tr>
  </table>`;
}

function detailRows(rows: [string, string][]) {
  const cells = rows.map(([k, v], i) => {
    const border = i === rows.length - 1 ? 'none' : `1px solid ${BORDER}`;
    return `<tr>
      <td style="padding:12px 0;border-bottom:${border};width:34%;font-family:${FONT};font-size:12px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:${FAINT};vertical-align:top;">${esc(k)}</td>
      <td style="padding:12px 0;border-bottom:${border};font-family:${FONT};font-size:14px;color:${INK};line-height:1.5;vertical-align:top;">${v}</td>
    </tr>`;
  }).join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${CANVAS}" style="margin:0 0 24px;background:${CANVAS};border:1px solid ${BORDER};border-left:3px solid ${BRAND};border-radius:6px;padding:4px 18px;">
    <tr><td style="padding:4px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${cells}</table></td></tr>
  </table>`;
}

/** One-time code as separate digit boxes (Vuexy two-steps style). */
function otpBoxes(otp: string) {
  const cells = [...otp].map(d => `<td style="padding:0 4px;"><div style="width:44px;height:52px;line-height:52px;border:1px solid ${BORDER};border-bottom:3px solid ${BRAND};border-radius:6px;background:${CANVAS};text-align:center;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:26px;font-weight:700;color:${INK};">${esc(d)}</div></td>`).join('');
  return `<table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:4px auto 24px;"><tr>${cells}</tr></table>`;
}

function link(href: string, label?: string) {
  return `<a href="${esc(href)}" style="color:${BRAND};text-decoration:none;font-weight:600;">${esc(label || href)}</a>`;
}

function badge(text: string, bg: string, fg: string) {
  return `<span style="display:inline-block;padding:5px 12px;border-radius:4px;background:${bg};color:${fg};font-family:${FONT};font-size:11px;font-weight:600;letter-spacing:.05em;text-transform:uppercase;margin-bottom:14px;">${esc(text)}</span>`;
}

export function signupRequestEmail(data: {
  companyName: string; industry: string; contactName: string; contactRole: string;
  email: string; phone: string; plantName: string; plantCity: string; plantAddress: string;
  notes?: string; reviewUrl: string;
}) {
  const text = [
    'A new company requested Desconservices client access.',
    '',
    `Company: ${data.companyName}`,
    `Industry: ${data.industry}`,
    `Contact: ${data.contactName} (${data.contactRole})`,
    `Email: ${data.email}`,
    `Phone: ${data.phone}`,
    `Plant: ${data.plantName}, ${data.plantCity}`,
    `Address: ${data.plantAddress}`,
    data.notes ? `Notes: ${data.notes}` : '',
    '',
    `Review in admin: ${data.reviewUrl}`,
  ].filter(Boolean).join('\n');

  const rows: [string, string][] = [
    ['Company', esc(data.companyName)],
    ['Industry', esc(data.industry)],
    ['Contact', `${esc(data.contactName)} · ${esc(data.contactRole)}`],
    ['Email', link(`mailto:${data.email}`, data.email)],
    ['Phone', link(`tel:${data.phone.replace(/\s+/g, '')}`, data.phone)],
    ['Plant', `${esc(data.plantName)} · ${esc(data.plantCity)}`],
    ['Address', esc(data.plantAddress)],
  ];
  if (data.notes) rows.push(['Notes', esc(data.notes)]);

  const html = layout({
    preheader: `${data.companyName} requested client access`,
    title: `New client access request — ${data.companyName}`,
    footerNote: 'Open the admin portal to create credentials or reject this request.',
    body: [
      badge('New signup', BRAND_SOFT, BRAND),
      heading('New client access request'),
      para('A company asked for Desconservices client portal access. Review the details below, then create credentials or reject the request.'),
      detailRows(rows),
      button(data.reviewUrl, 'Review in admin portal'),
    ].join(''),
  });

  return { text, html };
}

export function credentialsEmail(data: {
  contactName: string; companyName: string; email: string; claimUrl: string; loginUrl: string;
}) {
  const text = [
    `Hi ${data.contactName},`,
    '',
    `Your Desconservices account for ${data.companyName} is ready.`,
    '',
    'For security, your password is not in this email.',
    `Open this secure link, verify your email with a one-time code, then view your password once:`,
    data.claimUrl,
    '',
    `Sign-in page: ${data.loginUrl}`,
    `Email: ${data.email}`,
    '',
    'This link expires in 7 days and works only once.',
    '',
    '— Desconservices',
  ].join('\n');

  const html = layout({
    preheader: `Verify your email to view your Desconservices password`,
    title: 'Your Desconservices client account is ready',
    footerNote: 'If you did not request this account, reply to this email and we will help.',
    body: [
      badge('Account ready', TEAL_SOFT, TEAL),
      heading(`Welcome, ${data.contactName}`),
      para(`Your Desconservices client account for ${data.companyName} is ready. For security, we do not put the password in this email.`),
      detailRows([
        ['Email', esc(data.email)],
        ['Next step', 'Open the secure link, enter the code we email you, then view your password once.'],
      ]),
      button(data.claimUrl, 'View password securely'),
      `<p style="margin:0 0 12px;font-family:${FONT};font-size:13px;line-height:1.5;color:${MUTED};">After you have your password, sign in at ${link(data.loginUrl, 'the client portal')}. This link expires in 7 days and can only be used once.</p>`,
    ].join(''),
  });

  return { text, html };
}

export function claimOtpEmail(data: { contactName: string; otp: string }) {
  const text = [
    `Hi ${data.contactName},`,
    '',
    `Your Desconservices verification code is: ${data.otp}`,
    '',
    'It expires in 10 minutes. If you did not request this, ignore this email.',
    '',
    '— Desconservices',
  ].join('\n');

  const html = layout({
    preheader: `Your verification code is ${data.otp}`,
    title: 'Your verification code',
    footerNote: 'This code expires in 10 minutes.',
    body: [
      badge('Verification', BRAND_SOFT, BRAND),
      heading('Your verification code'),
      para(`Hi ${data.contactName}, enter this code on the Desconservices page to view your password.`),
      otpBoxes(data.otp),
      `<p style="margin:0;font-family:${FONT};font-size:13px;line-height:1.5;color:${MUTED};">If you did not request this code, you can ignore this email.</p>`,
    ].join(''),
  });

  return { text, html };
}

export function rejectionEmail(data: { contactName: string; companyName: string; reason: string }) {
  const text = [
    `Hi ${data.contactName},`,
    '',
    `We reviewed the access request for ${data.companyName}.`,
    'Status: not approved',
    `Note: ${data.reason}`,
    '',
    'You can reply to this email if you have questions.',
    '',
    '— Desconservices',
  ].join('\n');

  const html = layout({
    preheader: `Update on your Desconservices access request for ${data.companyName}`,
    title: 'Desconservices access request update',
    footerNote: 'Reply to this email if you need help with your request.',
    body: [
      badge('Not approved', DANGER_SOFT, DANGER),
      heading('Access request update'),
      para(`Hi ${data.contactName}, we reviewed the Desconservices access request for ${data.companyName}.`),
      detailRows([
        ['Status', '<strong style="color:' + DANGER + ';">Not approved</strong>'],
        ['Note', esc(data.reason)],
      ]),
      `<p style="margin:0;font-family:${FONT};font-size:14px;line-height:1.55;color:${MUTED};">You can reply to this email if you have questions.</p>`,
    ].join(''),
  });

  return { text, html };
}

/** To the admin: a client wants to correct a request that has no engineer yet. */
export function editAskedEmail(data: { number: string; service: string; companyName: string; contactName: string; reason: string; url: string }) {
  const text = [
    `${data.companyName} asks to edit request ${data.number}.`,
    '',
    `Service: ${data.service}`,
    `Client: ${data.contactName}, ${data.companyName}`,
    `What to correct: ${data.reason}`,
    '',
    `Allow or refuse: ${data.url}`,
  ].join('\n');

  const html = layout({
    preheader: `${data.companyName}: ${data.reason}`,
    title: `Edit request for ${data.number}`,
    footerNote: 'Once an engineer is assigned, the client can no longer edit the request.',
    body: [
      badge('Needs your answer', BRAND_SOFT, BRAND),
      heading(`${data.companyName} asks to edit ${data.number}`),
      para('Open the request to allow or refuse the change. If you allow it, the client can edit the request once.'),
      detailRows([
        ['Request', esc(data.number)],
        ['Service', esc(data.service)],
        ['Client', `${esc(data.contactName)} · ${esc(data.companyName)}`],
        ['What to correct', esc(data.reason)],
      ]),
      button(data.url, 'Open the request'),
    ].join(''),
  });

  return { text, html };
}

/** To the client: the admin's answer. */
export function editAnsweredEmail(data: { allowed: boolean; number: string; service: string; contactName: string; reason: string; url: string }) {
  const message = data.allowed
    ? `you can now edit request ${data.number}. You can save your changes once, and only until an engineer is assigned.`
    : `we could not allow changes to request ${data.number}. The request stays as it is. If you need help, open it and send us a message.`;
  const action = data.allowed ? 'Edit the request' : 'Open the request';
  const text = [
    `Hi ${data.contactName},`,
    '',
    message[0].toUpperCase() + message.slice(1),
    '',
    `Service: ${data.service}`,
    `You asked to correct: ${data.reason}`,
    '',
    `${action}: ${data.url}`,
    '',
    '— Desconservices',
  ].join('\n');

  const html = layout({
    preheader: data.allowed ? `You can now edit ${data.number}` : `${data.number} cannot be edited`,
    title: data.allowed ? `You can now edit ${data.number}` : `${data.number} cannot be edited`,
    body: [
      data.allowed ? badge('Allowed', TEAL_SOFT, TEAL) : badge('Not allowed', DANGER_SOFT, DANGER),
      heading(data.allowed ? `You can now edit ${data.number}` : `${data.number} cannot be edited`),
      para(`Hi ${data.contactName}, ${message}`),
      detailRows([
        ['Request', esc(data.number)],
        ['Service', esc(data.service)],
        ['You asked to correct', esc(data.reason)],
      ]),
      button(data.url, action),
    ].join(''),
  });

  return { text, html };
}

/** "Forgot password?": the code that lets the person choose a new password. */
export function resetCodeEmail(data: { name: string; account: string; code: string }) {
  const text = [
    `Hi ${data.name},`,
    '',
    `Your code to choose a new Desconservices password is: ${data.code}`,
    `Account: ${data.account}`,
    '',
    'It works for 10 minutes. Do not share it with anyone.',
    'If you did not ask for this, ignore this email. Your password stays the same.',
    '',
    '— Desconservices',
  ].join('\n');

  const html = layout({
    preheader: 'Your code to choose a new password. It works for 10 minutes.',
    title: 'Your password reset code',
    footerNote: 'Desconservices will never ask you for this code by phone or message.',
    body: [
      badge('Password reset', BRAND_SOFT, BRAND),
      heading('Choose a new password'),
      para(`Hi ${data.name}, enter this code on the Desconservices page to choose a new password for ${data.account}. It works for 10 minutes.`),
      otpBoxes(data.code),
      para('If you did not ask for this, ignore this email. Your password stays the same.'),
    ].join(''),
  });

  return { text, html };
}

/** To the client: the admin blocked or unblocked the account. */
export function accountBlockedEmail(data: { blocked: boolean; contactName: string; companyName: string; email: string; loginUrl: string }) {
  const title = `Your account has been ${data.blocked ? 'blocked' : 'unblocked'}`;
  const message = data.blocked
    ? `your Desconservices client account for ${data.companyName} has been blocked. You cannot sign in for now. Your requests and history are kept.`
    : `your Desconservices client account for ${data.companyName} has been unblocked. You can sign in again with the same email and password.`;
  const help = data.blocked ? 'If you think this is a mistake or need help, reply to this email.' : 'If you forgot your password, use "Forgot password?" on the sign-in page.';
  const text = [
    `Hi ${data.contactName},`,
    '',
    message[0].toUpperCase() + message.slice(1),
    '',
    `Account: ${data.email}`,
    ...(data.blocked ? [] : [`Sign in: ${data.loginUrl}`]),
    '',
    help,
    '',
    '— Desconservices',
  ].join('\n');

  const html = layout({
    preheader: data.blocked ? 'You cannot sign in for now. Reply to this email if you need help.' : 'You can sign in again.',
    title,
    footerNote: 'You are receiving this because you have a client account with Desconservices.',
    body: [
      data.blocked ? badge('Blocked', DANGER_SOFT, DANGER) : badge('Unblocked', TEAL_SOFT, TEAL),
      heading(title),
      para(`Hi ${data.contactName}, ${message}`),
      detailRows([['Company', esc(data.companyName)], ['Account', esc(data.email)]]),
      data.blocked ? '' : button(data.loginUrl, 'Sign in'),
      para(help),
    ].join(''),
  });

  return { text, html };
}

/** To the client or engineer: the admin blocked or unblocked them in one request's chat. */
export function chatBlockedEmail(data: { blocked: boolean; name: string; code: string; service: string; url: string }) {
  const title = `You have been ${data.blocked ? 'blocked' : 'unblocked'} in a chat`;
  const message = data.blocked
    ? `our office has blocked you in the chat of request ${data.code}. You cannot send messages or see new ones there. Your account and your other chats work as before.`
    : `our office has unblocked you in the chat of request ${data.code}. You can send messages again and see the ones you missed.`;
  const help = 'If you think this is a mistake, or something is urgent, reply to this email.';
  const text = [
    `Hi ${data.name},`,
    '',
    message[0].toUpperCase() + message.slice(1),
    '',
    `Request: ${data.code}`,
    `Service: ${data.service}`,
    ...(data.blocked ? ['', help] : [`Open the chat: ${data.url}`]),
    '',
    '— Desconservices',
  ].join('\n');

  const html = layout({
    preheader: data.blocked ? `You cannot send messages or see new ones in the chat of ${data.code}.` : `You can use the chat of ${data.code} again.`,
    title,
    footerNote: 'You are receiving this because you are part of this request with Desconservices.',
    body: [
      data.blocked ? badge('Blocked', DANGER_SOFT, DANGER) : badge('Unblocked', TEAL_SOFT, TEAL),
      heading(title),
      para(`Hi ${data.name}, ${message}`),
      detailRows([['Request', esc(data.code)], ['Service', esc(data.service)]]),
      data.blocked ? para(help) : button(data.url, 'Open the chat'),
    ].join(''),
  });

  return { text, html };
}
