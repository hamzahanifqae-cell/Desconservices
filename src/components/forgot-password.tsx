'use client';
/* "Forgot password?" for the three portals: email → code and new password → done. */
import { useState, useTransition } from 'react';
import Link from 'next/link';
import { resetPassword, sendResetCode } from '@/actions/reset';
import type { Role } from '@/lib/format';
import { noInbox } from '@/lib/validate';
import { AuthBackground, Brand, Req } from './ui';

export function ForgotView({ role }: { role: Role }) {
  const [pending, start] = useTransition();
  const [step, setStep] = useState<'email' | 'code' | 'done'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');

  const send = (again = false) => start(async () => {
    setErr(''); setInfo('');
    const r = await sendResetCode(role, email);
    if (r.error) { setErr(r.error); return; }
    if (again) { setCode(''); setInfo('A new code is on its way. The old one no longer works.'); }
    setStep('code');
  });
  const save = () => start(async () => {
    setErr(''); setInfo('');
    const fd = new FormData();
    fd.set('code', code); fd.set('password', password); fd.set('passwordConfirm', confirm);
    const r = await resetPassword(role, email, fd);
    if (r.error) setErr(r.error); else setStep('done');
  });
  const back = <Link href={`/${role}/login`} className="d-block mx-auto small mt-3 vx-forgot"><i className="bi bi-arrow-left" /> Back to sign in</Link>;
  const type = show ? 'text' : 'password';

  return (
    <div className="vx-basic">
      <AuthBackground />
      <div className="vx-basic-wrap">
        <main className="vx-basic-card">
          <Link href={`/${role}/login`} className="brand vx-basic-logo"><Brand /></Link>
          <span className="auth-badge"><i className="bi bi-key" /> {{ client: 'Client', admin: 'Admin', employee: 'Employee' }[role]} portal</span>
          <h1 className="auth-title">{{ email: 'Forgot your password?', code: 'Choose a new password', done: 'Password changed' }[step]}</h1>
          {step === 'email' && <>
            <p className="auth-lead">Enter the email you sign in with. We will send you a 6-digit code.</p>
            <form onSubmit={e => { e.preventDefault(); send(); }}>
              <label className="form-label" htmlFor="email">Email address<Req /></label>
              <div className="auth-input mb-3"><i className="bi bi-envelope" /><input type="email" className="form-control" id="email" placeholder="you@company.com" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} required autoFocus /></div>
              {err && <div className="alert alert-danger py-2 small" role="alert">{err}</div>}
              <button className="btn btn-primary w-100" disabled={pending}>{pending ? 'Sending…' : 'Send the code'}</button>
            </form>
            {back}
          </>}
          {step === 'code' && <>
            <p className="auth-lead text-break">{role === 'client' ? <>We are sending a code to <b>{email.trim()}</b>.</> : <>If <b>{email.trim()}</b> has an account, a code is on its way{role === 'admin' && noInbox(email) ? ' to the office inbox' : ''}.</>} It works for 10 minutes. Check Spam too.</p>
            <form onSubmit={e => { e.preventDefault(); save(); }}>
              <input type="hidden" name="username" autoComplete="username" value={email} readOnly />
              <label className="form-label" htmlFor="code">6-digit code<Req /></label>
              <input id="code" className="form-control mb-3 text-center font-monospace vx-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" title="The 6 digits from the email" required autoFocus placeholder="••••••" value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} />
              <label className="form-label" htmlFor="pw">New password<Req /></label>
              <div className="auth-input mb-3"><i className="bi bi-lock" /><input type={type} className="form-control" id="pw" minLength={8} required autoComplete="new-password" placeholder="At least 8 characters" value={password} onChange={e => setPassword(e.target.value)} />
                <button type="button" className="auth-eye" onClick={() => setShow(!show)} title={show ? 'Hide password' : 'Show password'}><i className={`bi ${show ? 'bi-eye-slash' : 'bi-eye'}`} /></button></div>
              <label className="form-label" htmlFor="pw2">Type it again<Req /></label>
              <div className="auth-input mb-3"><i className="bi bi-lock" /><input type={type} className="form-control" id="pw2" minLength={8} required autoComplete="new-password" placeholder="The same password" value={confirm} onChange={e => setConfirm(e.target.value)} /></div>
              {err && <div className="alert alert-danger py-2 small" role="alert">{err}</div>}
              {info && <div className="alert alert-info py-2 small" role="status">{info}</div>}
              <button className="btn btn-primary w-100" disabled={pending}>{pending ? 'Please wait…' : 'Save new password'}</button>
            </form>
            <div className="d-flex justify-content-between mt-3 small">
              <button type="button" className="btn btn-link btn-sm p-0 vx-forgot" disabled={pending} onClick={() => { setErr(''); setInfo(''); setCode(''); setStep('email'); }}>Change email</button>
              <button type="button" className="btn btn-link btn-sm p-0 vx-forgot" disabled={pending} onClick={() => send(true)}>Send a new code</button>
            </div>
            {back}
          </>}
          {step === 'done' && <>
            <p className="auth-lead">You can sign in with your new password now. Other devices that were signed in have been signed out.</p>
            <Link href={`/${role}/login`} className="btn btn-primary w-100">Go to sign in</Link>
          </>}
        </main>
      </div>
    </div>
  );
}
