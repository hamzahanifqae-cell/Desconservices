import { createRequest } from '@/actions/portal';
import { requireClient } from '@/lib/auth';
import { getCatalog } from '@/lib/queries';
import { ServiceBrowser } from '@/components/forms';

export const metadata = { title: 'Request a service' };

export default async function ClientServices({ searchParams }: { searchParams: Promise<{ cat?: string }> }) {
  const c = await requireClient();
  const { cat } = await searchParams;
  const catalog = await getCatalog({ activeOnly: true });
  return <ServiceBrowser catalog={catalog} plants={c.plants.map(p => ({ id: p.id, name: p.name }))} createAction={createRequest} initialCat={cat} />;
}
