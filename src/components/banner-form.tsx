'use client';
/* The office's form for the offer banner, with a live preview. The Server Action checks everything again. */
import { useState, useTransition } from 'react';
import { saveBanner } from '@/actions/banner';
import { topDiscount } from '@/lib/format';
import { OfferBanner } from './banner';
import { useToast } from './interactive';
import { send } from './online';
import { CategoryLogo } from './service-logos';
import { Opt, Price, Req } from './ui';

type Saved = { title: string; description: string; percent: number | null; each: boolean; discounts: Record<string, number> };
type Cat = { id: string; name: string; color: string; active: boolean; services: { id: string; name: string; price: number | null; discount: number | null; active: boolean }[] };
const num = (v: string | undefined) => { const n = Number(v); return n > 0 && n < 100 ? n : null; };

export function BannerForm({ saved, catalog }: { saved: Saved | null; catalog: Cat[] }) {
  const [title, setTitle] = useState(saved?.title ?? '');
  const [description, setDescription] = useState(saved?.description ?? '');
  const [percent, setPercent] = useState(String(saved?.percent ?? ''));
  const [each, setEach] = useState(saved?.each ?? false);
  const [own, setOwn] = useState<Record<string, string>>(() => Object.fromEntries(Object.entries(saved?.discounts ?? {}).map(([k, v]) => [k, String(v)])));
  const [err, setErr] = useState('');
  const [pending, start] = useTransition();
  const toast = useToast();
  const live = catalog.filter(c => c.active).flatMap(c => c.services).filter(v => v.active);
  const off = (id: string) => (each ? num(own[id]) : num(percent));
  const top = each ? topDiscount(live.map(v => off(v.id))) : num(percent);
  /** Ticking the box starts every service at the discount that was typed for all of them. */
  const toggle = (on: boolean) => { setEach(on); if (on && num(percent)) setOwn(o => Object.fromEntries(catalog.flatMap(c => c.services).map(v => [v.id, o[v.id] ?? percent]))); };
  return (
    <>
      <div className="small text-muted mb-2">What clients see</div>
      <OfferBanner preview title={title || 'Your heading'} description={description} percent={top} upTo={each} />
      <form className="card" onSubmit={e => { e.preventDefault(); const fd = new FormData(e.currentTarget); setErr(''); start(async () => { const r = await send(() => saveBanner(fd)); if (r?.error) setErr(r.error); else if ('message' in r && r.message) toast(r.message); }); }}>
        <div className="card-body">
          <div className="row g-3">
            <div className={each ? 'col-12' : 'col-md-8'}><label className="form-label" htmlFor="bn-title">Heading<Req /></label><input id="bn-title" className="form-control" name="title" value={title} onChange={e => setTitle(e.target.value)} required minLength={3} maxLength={80} placeholder="e.g. Flat 30% discount on every service" /></div>
            {!each && <div className="col-md-4"><label className="form-label" htmlFor="bn-percent">Discount in percent<Opt /></label><input id="bn-percent" type="number" inputMode="decimal" className="form-control" name="percent" min={0} max={99.99} step={0.01} value={percent} onChange={e => setPercent(e.target.value)} placeholder="e.g. 30" /></div>}
            <div className="col-12"><label className="form-label" htmlFor="bn-text">Description<Opt /></label><textarea id="bn-text" className="form-control" name="description" rows={2} maxLength={300} value={description} onChange={e => setDescription(e.target.value)} placeholder="e.g. Book any service before 31 January." /></div>
            <div className="col-12"><div className="form-check"><input id="bn-each" type="checkbox" className="form-check-input" name="each" value="1" checked={each} onChange={e => toggle(e.target.checked)} /><label className="form-check-label" htmlFor="bn-each">Give each service its own discount</label></div>
              <div className="form-text">If a service already has a bigger discount in the catalog, the bigger one counts.</div></div>
          </div>
          {each && <div className="bn-list">{catalog.filter(c => c.services.length).map(c => (
            <fieldset key={c.id}><legend><CategoryLogo categoryId={c.id} color={c.color} size={24} /> {c.name}</legend>
              {c.services.map(v => (
                <div className="bn-row" key={v.id}><label htmlFor={`bn-${v.id}`}>{v.name}</label><Price value={v.price} discount={Math.max(off(v.id) ?? 0, v.discount ?? 0) || null} />
                  <span className="input-group"><input id={`bn-${v.id}`} type="number" inputMode="decimal" className="form-control" name={`d:${v.id}`} min={0} max={99.99} step={0.01} value={own[v.id] ?? ''} onChange={e => setOwn(o => ({ ...o, [v.id]: e.target.value }))} placeholder="0" /><span className="input-group-text">%</span></span></div>
              ))}</fieldset>
          ))}</div>}
          {err && <div className="alert alert-danger py-2 small mt-3 mb-0" role="alert">{err}</div>}
        </div>
        <div className="card-footer bn-foot"><button className="btn btn-primary px-4" disabled={pending}>{pending ? <span className="spinner-border spinner-border-sm" /> : 'Save banner'}</button></div>
      </form>
    </>
  );
}
