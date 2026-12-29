import { createRequest } from '@/actions/portal';
import { requireClient } from '@/lib/auth';
import { getBanner, getClientCatalog } from '@/lib/queries';
import { OfferNote } from '@/components/banner';
import { ServiceBrowser } from '@/components/forms';

export const metadata = { title: 'Request a service' };

export default async function ClientServices({ searchParams }: { searchParams: Promise<{ cat?: string }> }) {
  const c = await requireClient();
  const { cat } = await searchParams;
  const [catalog, banner] = await Promise.all([getClientCatalog(), getBanner()]);
  return <>{banner?.active && <OfferNote title={banner.title} description={banner.description} />}<ServiceBrowser catalog={catalog} plants={c.plants.map(p => ({ id: p.id, name: p.name }))} createAction={createRequest} initialCat={cat} /></>;
}
