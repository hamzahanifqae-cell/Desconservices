import { code, validId, viewerOf } from '@/lib/format';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
import { getCatalog, getEmployees, getLeave, getRequestDetail } from '@/lib/queries';
import { RequestDetailView } from '@/components/request-detail';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const id = validId((await params).id);
  return { title: id ? code(id) : 'Not found' };
}

export default async function AdminRequest({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = await requireAdmin();
  const r = await getRequestDetail(Number(id));
  if (!r) notFound();
  const [E, catalog, leave] = await Promise.all([getEmployees(), getCatalog(), getLeave(r.id)]);
  return <RequestDetailView r={r} viewer={viewerOf('admin', a)} employees={E} leave={leave} categories={catalog.map(c => ({ id: c.id, name: c.name }))} />;
}
