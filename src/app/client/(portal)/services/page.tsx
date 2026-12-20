import { createRequest } from '@/actions/portal';
import { requireClient } from '@/lib/auth';
import { getClientCatalog } from '@/lib/queries';
import { ServiceBrowser } from '@/components/forms';

export const metadata = { title: 'Request a service' };

export default async function ClientServices({ searchParams }: { searchParams: Promise<{ cat?: string }> }) {
  const c = await requireClient();
  const { cat } = await searchParams;
  return <ServiceBrowser catalog={await getClientCatalog()} plants={c.plants.map(p => ({ id: p.id, name: p.name }))} createAction={createRequest} initialCat={cat} />;
}
