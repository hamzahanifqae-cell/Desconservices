import { code, validId, viewerOf } from '@/lib/format';
import { notFound } from 'next/navigation';
import { requireClient } from '@/lib/auth';
import { getCatalog, getRequestDetail } from '@/lib/queries';
import { RequestDetailView } from '@/components/request-detail';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const id = validId((await params).id);
  return { title: id ? code(id) : 'Not found' };
}

export default async function ClientRequest({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await requireClient();
  const r = await getRequestDetail(Number(id));
  if (!r || r.clientId !== c.id) notFound();
  const catalog = await getCatalog();
  return <RequestDetailView r={r} viewer={viewerOf('client', { id: c.id, name: c.contactName })} categories={catalog.map(k => ({ id: k.id, name: k.name }))} plants={c.plants.map(p => ({ id: p.id, name: p.name }))} />;
}
