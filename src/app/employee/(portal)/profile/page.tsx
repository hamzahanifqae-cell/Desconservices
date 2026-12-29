import { removeMyPhoto, setMyPhoto, toggleAvailability } from '@/actions/portal';
import { requireEmployee } from '@/lib/auth';
import { getCatalog } from '@/lib/queries';
import { EMP_STATUS, daysUntil, photoUrl } from '@/lib/format';
import { Card, CertChip, Chip } from '@/components/ui';
import { ActionButton } from '@/components/interactive';
import { PhotoEditor } from '@/components/photo';

export const metadata = { title: 'My profile' };

export default async function Profile() {
  const e = await requireEmployee();
  const catalog = await getCatalog();
  const [sl, sc] = EMP_STATUS[e.status] ?? ['—', ''];
  return (
    <div className="row g-3">
      <div className="col-lg-4"><div className="card h-100 overflow-hidden"><div className="card-body text-center">
        <div className="profile-cover" /><div className="profile-avatar"><PhotoEditor name={e.name} photo={photoUrl(e)} save={setMyPhoto} remove={removeMyPhoto} /></div><h5 className="fw-bold mt-3 mb-0">{e.name}</h5><div className="text-muted">{e.trade} · {e.city}</div><div className="mt-2"><Chip cls={sc}>{sl}</Chip></div>
        <div className="row mt-4"><div className="col"><div className="fw-bold fs-4 text-dark">{e.jobs ? e.rating.toFixed(1) : 'New'}</div><div className="small text-muted">Rating</div></div><div className="col"><div className="fw-bold fs-4 text-dark">{e.jobs}</div><div className="small text-muted">Jobs</div></div><div className="col"><div className="fw-bold fs-4 text-dark">{e.experience}</div><div className="small text-muted">Years</div></div></div>
        <hr /><div className="small"><i className="bi bi-envelope" /> {e.email}<br /><i className="bi bi-telephone" /> {e.phone}</div>
        <ActionButton className="btn btn-outline-secondary btn-sm mt-3" action={toggleAvailability}>{e.status === 'leave' ? 'Mark myself available' : 'Mark myself on leave'}</ActionButton>
      </div></div></div>
      <div className="col-lg-8">
        <Card className="mb-3" title="Skills">{e.skills.map(sk => <Chip key={sk}>{catalog.find(c => c.id === sk)?.name ?? sk}</Chip>)}{!e.skills.length && <span className="text-muted">No skills added yet. The office adds them.</span>}</Card>
        <Card title="Certificates">
          {e.certs.map(c => <div key={c.id} className="d-flex justify-content-between align-items-center border rounded p-2 mb-2"><span><i className="bi bi-patch-check" /> {c.name}</span><CertChip expiresAt={c.expiresAt} /></div>)}
          {e.certs.some(c => daysUntil(c.expiresAt) <= 30) && <div className="alert alert-warning small mt-2 mb-0">Renew soon. Jobs are not assigned to anyone with an expired certificate.</div>}
        </Card>
      </div>
    </div>
  );
}
