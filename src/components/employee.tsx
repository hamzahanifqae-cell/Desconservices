/* Employee-portal helpers shared by several pages. */
import { Req } from './ui';
import { inArray } from 'drizzle-orm';
import { db, schema as s } from '@/db';
import { declineJob } from '@/actions/portal';
import { getRequests } from '@/lib/queries';
import { ModalForm } from './interactive';
import { Select } from './select';

export async function myJobs(empId: string) {
  const ids = (await db.select({ id: s.assignments.requestId }).from(s.assignments).where(inArray(s.assignments.employeeId, [empId]))).map(x => x.id);
  return ids.length ? getRequests(inArray(s.requests.id, ids)) : [];
}

export function DeclineButton({ id, className }: { id: number; className?: string }) {
  return (
    <ModalForm trigger="Decline" triggerClass={className ?? 'btn btn-sm btn-outline-danger'} title="Decline job" action={declineJob} submitLabel="Decline job" submitClass="btn-danger" redirectTo="/employee">
      <input type="hidden" name="id" value={id} />
      <label className="form-label">Reason<Req /></label>
      <Select name="reason" options={['Already on another job', 'Too far from my location', 'Not my skill', 'Sick / personal'].map(v => ({ value: v, label: v }))} />
    </ModalForm>
  );
}

