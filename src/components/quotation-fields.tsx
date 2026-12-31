'use client';
/* The office's quotation form, with the total worked out while typing. The Server Action works it out again. */
import { useState } from 'react';
import { MAX_PRICE, rupees } from '@/lib/format';
import { PercentInput } from './percent-input';
import { Select } from './select';
import { Opt, Req } from './ui';

export function QuotationFields({ price, discount, from }: { price: number | null; discount: number | null; from?: { amount: number; discount: number; percent: number | null; note: string } }) {
  const [amount, setAmount] = useState(String(from?.amount ?? price ?? ''));
  const [kind, setKind] = useState(from ? (!from.discount ? '' : from.percent ? 'percent' : 'rupees') : discount ? 'percent' : '');
  const [value, setValue] = useState(from ? (from.discount ? String(from.percent ?? from.discount) : '') : String(discount ?? ''));
  const a = Number(amount) || 0, v = Number(value) || 0;
  const off = kind === 'percent' ? Math.round(a * v / 100) : kind === 'rupees' ? v : 0;
  return (
    <>
      <div className="mb-3"><label className="form-label" htmlFor="qt-amount">Amount in rupees<Req /></label>
        <input id="qt-amount" type="number" inputMode="numeric" className="form-control" name="amount" min={1} max={MAX_PRICE} step={1} value={amount} onChange={e => setAmount(e.target.value)} required placeholder="e.g. 25000" />
        {!from && price !== null && <div className="form-text">Filled in from the service&apos;s price. Change it to fit this job.</div>}
        {!from && price === null && discount !== null && <div className="form-text">The client saw {discount}% off this service, so that discount is filled in below.</div>}</div>
      <div className="row g-3 mb-3">
        <div className="col-sm-6"><label className="form-label">Discount</label><Select name="discountKind" ariaLabel="Discount" value={kind} onChange={k => { setKind(k); setValue(''); }} options={[{ value: '', label: 'No discount' }, { value: 'percent', label: 'Percent (%)', icon: 'bi-percent' }, { value: 'rupees', label: 'Rupees (Rs)', icon: 'bi-cash' }]} /></div>
        {kind && <div className="col-sm-6"><label className="form-label" htmlFor="qt-value">{kind === 'percent' ? 'Percent off' : 'Rupees off'}<Req /></label>
          {kind === 'percent' ? <PercentInput id="qt-value" name="discountValue" value={value} onValue={setValue} required placeholder="e.g. 10" />
            : <input id="qt-value" type="number" inputMode="numeric" className="form-control" name="discountValue" min={1} max={Math.max(1, a - 1)} step={1} value={value} onChange={e => setValue(e.target.value)} required placeholder="e.g. 2500" />}</div>}
      </div>
      <dl className="qt-sums" aria-live="polite">
        {kind && <><div><dt>Original amount</dt><dd>{rupees(a)}</dd></div><div className="qt-off"><dt>Discount</dt><dd>− {rupees(off)}</dd></div></>}
        <div className="qt-total"><dt>{kind ? 'Final total' : 'Total'}</dt><dd>{a > off ? rupees(a - off) : '—'}</dd></div>
      </dl>
      <div><label className="form-label" htmlFor="qt-note">Note for the client<Opt /></label><textarea id="qt-note" className="form-control" name="note" rows={3} maxLength={1000} defaultValue={from?.note} placeholder="e.g. Includes parts and transport. Work takes 2 days." /></div>
    </>
  );
}
