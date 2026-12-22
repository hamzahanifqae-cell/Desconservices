'use client';
/* Client UI: request OTP → verify → show password once (kept in sessionStorage + server grace window). */
import { Req } from './ui';
import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { acknowledgeClaimPassword, sendClaimOtp, verifyClaimOtp } from '@/actions/claim';

const storageKey = (token: string) => `ff-claim-password:${token}`;

export function ClaimPasswordView({
  token, email, otpSent, alreadyRevealed, initialPassword,
}: {
  token: string; email: string; otpSent: boolean; alreadyRevealed?: boolean; initialPassword?: string;
}) {
  const [pending, start] = useTransition();
  const [otp, setOtp] = useState('');
  const [err, setErr] = useState('');
  const [info, setInfo] = useState(otpSent ? `A code was already sent to ${email}.` : '');
  const [password, setPassword] = useState(initialPassword ?? '');
  const [copied, setCopied] = useState(false);
  const [ready, setReady] = useState(Boolean(initialPassword));

  useEffect(() => {
    if (initialPassword) {
      try { sessionStorage.setItem(storageKey(token), initialPassword); } catch { /* ignore */ }
      setPassword(initialPassword);
      setReady(true);
      return;
    }
    try {
      const saved = sessionStorage.getItem(storageKey(token));
      if (saved) setPassword(saved);
    } catch { /* ignore */ }
    setReady(true);
  }, [token, initialPassword]);

  const showPassword = (value: string, message?: string) => {
    setPassword(value);
    setInfo(message ?? '');
    try { sessionStorage.setItem(storageKey(token), value); } catch { /* ignore */ }
  };

  const sendCode = () => start(async () => {
    setErr('');
    const r = await sendClaimOtp(token);
    if (r.error) setErr(r.error);
    else setInfo(r.message ?? 'Code sent.');
  });

  const verify = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      setErr('');
      const r = await verifyClaimOtp(token, otp);
      if (r.error) setErr(r.error);
      else if (r.password) showPassword(r.password, r.message);
      else setErr('Verification worked but no password was returned. Ask Desconservices to send a new link.');
    });
  };

  const finish = () => {
    try { sessionStorage.removeItem(storageKey(token)); } catch { /* ignore */ }
    void acknowledgeClaimPassword(token);
  };

  if (!ready) return <div className="text-muted small">Loading…</div>;

  if (password) {
    return (
      <div>
        {info && <div className="alert alert-success py-2 small">{info}</div>}
        {!info && alreadyRevealed && (
          <div className="alert alert-success py-2 small">Password unlocked. Copy it now — it will not be shown again.</div>
        )}
        <label className="form-label fw-semibold">Your password</label>
        <div className="d-flex gap-2 mb-3">
          <input className="form-control font-monospace" value={password} readOnly />
          <button
            type="button"
            className="btn btn-outline-primary"
            onClick={async () => {
              await navigator.clipboard.writeText(password);
              setCopied(true);
            }}
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        <p className="small text-muted mb-3">Store it somewhere safe. This link will not unlock it again after you leave.</p>
        <Link href="/client/login" className="btn btn-success w-100" onClick={finish}>
          Continue to sign in
        </Link>
      </div>
    );
  }

  if (alreadyRevealed) {
    return (
      <div>
        <div className="alert alert-warning py-2 small">
          This password was already viewed on this link. If you did not copy it, ask Desconservices to send a new secure link from Admin → Clients.
        </div>
        <Link href="/client/login" className="btn btn-primary w-100">Go to sign in</Link>
      </div>
    );
  }

  return (
    <div>
      {err && <div className="alert alert-danger py-2 small">{err}</div>}
      {info && !err && <div className="alert alert-info py-2 small">{info}</div>}
      <button type="button" className="btn btn-outline-primary w-100 mb-3" disabled={pending} onClick={sendCode}>
        {pending ? 'Sending…' : otpSent || info ? 'Resend code' : `Send code to ${email}`}
      </button>
      <form onSubmit={verify}>
        <label className="form-label fw-semibold" htmlFor="otp">6-digit code<Req /></label>
        <input
          id="otp"
          className="form-control mb-3 text-center font-monospace"
          style={{ letterSpacing: '.25em', fontSize: '1.25rem' }}
          inputMode="numeric"
          pattern="[0-9]{6}"
          maxLength={6}
          required
          value={otp}
          onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
          placeholder="••••••"
        />
        <button className="btn btn-success w-100" disabled={pending || otp.length !== 6}>
          {pending ? 'Checking…' : 'Verify & show password'}
        </button>
      </form>
    </div>
  );
}
