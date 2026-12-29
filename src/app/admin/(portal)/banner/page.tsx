import { setBannerActive } from '@/actions/banner';
import { requireAdmin } from '@/lib/auth';
import { fmtDT } from '@/lib/format';
import { getBanner, getCatalog } from '@/lib/queries';
import { BannerForm } from '@/components/banner-form';
import { ActionSwitch } from '@/components/interactive';

export const metadata = { title: 'Banner' };

export default async function BannerPage() {
  await requireAdmin(); // here too, not only in the layout: a page can be asked for without its layout
  const [b, catalog] = await Promise.all([getBanner(), getCatalog()]);
  return (
    <>
      <div className="card mb-4"><div className="card-body bn-state">
        <div className="min-w-0"><h5 className="fw-bold mb-1">{b?.active ? 'The banner is on' : 'The banner is off'}</h5>
          <div className="small text-muted">{!b ? 'Write it below and save it first. Then you can switch it on.' : b.active ? 'Clients see it on their front page, and its discounts count.' : 'Clients don’t see it, and prices are as you saved them in the catalog.'}{b && ` Last changed ${fmtDT(b.updatedAt)} by ${b.updatedBy}.`}</div></div>
        <ActionSwitch checked={!!b?.active} label="Show the banner to clients" action={setBannerActive} />
      </div></div>
      <BannerForm saved={b && { title: b.title, description: b.description, percent: b.percent, each: b.each, discounts: b.discounts, choices: b.choices, active: b.active }}
        catalog={catalog.map(c => ({ id: c.id, name: c.name, color: c.color, active: c.active, services: c.services.map(v => ({ id: v.id, name: v.name, price: v.price, discount: v.discount, active: v.active })) }))} />
    </>
  );
}
