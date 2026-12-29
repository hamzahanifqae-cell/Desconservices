/* The "Add client" form, and the password field it shares with "Approve". */
import { addClient } from '@/actions/signup';
import { GmailInput } from './fields';
import { ModalForm } from './interactive';
import { Req } from './ui';

export function FirstPassword({ who }: { who: React.ReactNode }) {
  return (
    <>
      <label className="form-label fw-semibold">Password<Req /></label>
      <input className="form-control" type="text" name="password" required minLength={8} autoComplete="new-password" placeholder="At least 8 characters" />
      <p className="small text-muted mt-2 mb-0">We email {who} a private link. They enter a code, then see this password once. They can change it later in their profile.</p>
    </>
  );
}

export const AddClient = () => (
  <ModalForm trigger={<><i className="bi bi-person-plus" /> Add client</>} triggerClass="btn btn-primary btn-sm text-nowrap" title="Add client" action={addClient} submitLabel="Save & send email">
    <div className="mb-3"><label className="form-label fw-semibold">Client name<Req /></label><input className="form-control" name="name" required minLength={2} maxLength={100} placeholder="Company or person" /></div>
    <div className="mb-3"><label className="form-label fw-semibold">Email<Req /></label><GmailInput name="email" required /></div>
    <FirstPassword who="the client" />
  </ModalForm>
);
