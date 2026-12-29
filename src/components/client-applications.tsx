'use client';
/* Admin UI to approve/reject new-client signup requests. */
import { approveClientApplication, rejectClientApplication, reissueSecurePasswordLink } from '@/actions/signup';
import { ModalForm } from './interactive';
import { FirstPassword } from './client-invite';
import { ClientCell, ReceivedCell, Req } from './ui';

type App = {
  id: number;
  companyName: string;
  industry: string;
  contactName: string;
  contactRole: string;
  email: string;
  phone: string;
  plantName: string;
  plantCity: string;
  plantAddress: string;
  notes: string;
  status: string;
  adminNote: string;
  createdAt: Date | string;
};

export function ClientApplications({ items }: { items: App[] }) {
  if (!items.length) {
    return <div className="empty-state py-5"><i className="bi bi-inbox" />No signup requests yet.</div>;
  }
  return (
    <div className="table-responsive">
      <table className="table table-clean table-stack mb-0 align-middle">
        <thead>
          <tr><th>Company</th><th>Contact</th><th>Location</th><th>Status</th><th>Received</th><th><span className="visually-hidden">Actions</span></th></tr>
        </thead>
        <tbody>
          {items.map(a => (
            <tr key={a.id} id={`app-${a.id}`} className={`req-row ${a.status === 'pending' ? 'cl-row-open' : 'cl-row-idle'}`}>
              <td>
                {a.industry ? <ClientCell name={a.companyName} sub={a.industry} icon="bi-briefcase" /> : <ClientCell name={a.companyName} sub={a.contactName} icon="bi-person" />}
                {a.notes ? <div className="app-note"><i className="bi bi-chat-left-text" />{a.notes}</div> : null}
              </td>
              <td>
                <div className="client-name">{a.contactName}</div>
                {a.contactRole && <div className="client-sub">{a.contactRole}</div>}
                <div className="cl-links"><a href={`mailto:${a.email}`} title={a.email}><i className="bi bi-envelope" />{a.email}</a>{a.phone && <a href={`tel:${a.phone}`}><i className="bi bi-telephone" />{a.phone}</a>}</div>
              </td>
              <td>
                {a.plantName ? <><span className="plant-chip" title={a.plantAddress}><i className="bi bi-buildings" />{a.plantName}</span>
                <div className="client-sub mt-1"><i className="bi bi-geo-alt" />{a.plantCity}</div></> : <div className="client-sub"><i className="bi bi-geo-alt" />{a.plantCity || 'Not given'}</div>}
              </td>
              <td>
                <span className={`st st-${a.status === 'pending' ? 'new' : a.status === 'approved' ? 'completed' : 'cancelled'}`}>{a.status}</span>
                {a.adminNote ? <div className="client-sub mt-1">{a.adminNote}</div> : null}
              </td>
              <td suppressHydrationWarning><ReceivedCell at={a.createdAt} /></td>
              <td className="text-end text-nowrap">
                {a.status === 'pending' && (
                  <div className="stack-acts d-flex gap-2 justify-content-end flex-wrap">
                    <ModalForm
                      trigger={<><i className="bi bi-check-lg" /> Approve</>}
                      triggerClass="btn btn-sm btn-success"
                      title="Approve client"
                      action={approveClientApplication.bind(null, a.id)}
                      submitLabel="Approve & send email"
                      submitClass="btn-success"
                    >
                      <FirstPassword who={<><b>{a.companyName}</b> ({a.email})</>} />
                    </ModalForm>
                    <ModalForm
                      trigger="Reject"
                      triggerClass="btn btn-sm btn-outline-danger"
                      title="Reject application"
                      action={rejectClientApplication.bind(null, a.id)}
                      submitLabel="Reject"
                      submitClass="btn-danger"
                    >
                      <label className="form-label">Reason (sent by email)<Req /></label>
                      <textarea className="form-control" name="reason" rows={3} required placeholder="e.g. Please contact sales first" />
                    </ModalForm>
                  </div>
                )}
                {a.status === 'approved' && (
                  <ModalForm
                    trigger={<><i className="bi bi-shield-lock" /> Resend secure link</>}
                    triggerClass="btn btn-sm btn-outline-primary"
                    title="Reset password & send new link"
                    action={reissueSecurePasswordLink.bind(null, a.id)}
                    submitLabel="Send new secure link"
                    submitClass="btn-primary"
                  >
                    <FirstPassword who={<><b>{a.companyName}</b> ({a.email})</>} />
                  </ModalForm>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
