'use client';
/* The pop-up after signing in with the password from the email. It cannot be closed: the client chooses a new password or signs out. */
import { useState, useSyncExternalStore, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { logout } from '@/actions/auth';
import { setOwnPassword } from '@/actions/portal';
import { Modal, useToast } from './interactive';
import { send } from './online';
import { Req } from './ui';

const never = () => () => {};

export function NewPasswordBox({ email }: { email: string }) {
  const inBrowser = useSyncExternalStore(never, () => true, () => false); // the server cannot draw a pop-up
  const [err, setErr] = useState('');
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const save = (fd: FormData) => { setErr(''); start(async () => {
    const r = await send(() => setOwnPassword(fd));
    if (r?.error) return setErr(r.error);
    toast('Your new password is saved.');
    router.replace('/client');
  }); };
  if (!inBrowser) return null;
  return (
    <Modal title="Please change your password" size="modal-ask">
      <form onSubmit={e => { e.preventDefault(); save(new FormData(e.currentTarget)); }}>
        <div className="modal-body">
          <p className="mb-3">You signed in with the password from our email. Choose a new one that only you know, and use it from now on.</p>
          {err && <div className="alert alert-danger py-2 small" role="alert">{err}</div>}
          <input type="hidden" name="username" autoComplete="username" value={email} readOnly />
          <div className="mb-3"><label className="form-label fw-semibold" htmlFor="np-1">New password<Req /></label><input id="np-1" type="password" className="form-control" name="password" required minLength={8} autoComplete="new-password" placeholder="At least 8 characters" /></div>
          <div><label className="form-label fw-semibold" htmlFor="np-2">Type it again<Req /></label><input id="np-2" type="password" className="form-control" name="passwordConfirm" required minLength={8} autoComplete="new-password" placeholder="The same password" /></div>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-light" disabled={pending} onClick={() => start(() => logout('client'))}>Sign out</button>
          <button className="btn btn-primary" disabled={pending}>{pending ? <span className="spinner-border spinner-border-sm" /> : 'Save new password'}</button>
        </div>
      </form>
    </Modal>
  );
}
