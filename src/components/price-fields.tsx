'use client';
/* The price and discount of a service, with what clients will see worked out while typing. The Server Action checks both again. */
import { useState } from 'react';
import { clash, MAX_PRICE, pickDiscount, type Choice } from '@/lib/format';
import { Opt, Price } from './ui';

export function PriceFields({ price: savedPrice, discount: savedDiscount, promo, choice }: { price: number | null; discount: number | null; /** From the banner, while it is on. */ promo: number | null; /** Which of the two counts now. */ choice?: Choice }) {
  const [price, setPrice] = useState(String(savedPrice ?? ''));
  const [discount, setDiscount] = useState(String(savedDiscount ?? ''));
  const p = Number(price), d = Number(discount);
  const valid = Number.isInteger(p) && p > 0 && p <= MAX_PRICE, own = price && d > 0 && d < 100 ? d : null;
  const asks = clash(own, promo) && (own !== savedDiscount || !choice); // saving will ask, so the new one is shown until then
  const off = asks ? own : pickDiscount(own, promo, choice);
  return (
    <>
      <div className="col-md-7"><label className="form-label" htmlFor="sv-price">Price in rupees<Opt /></label><input id="sv-price" type="number" inputMode="numeric" className="form-control" name="price" min={1} max={MAX_PRICE} step={1} value={price} onChange={e => setPrice(e.target.value)} placeholder="e.g. 25000" /></div>
      <div className="col-md-5"><label className="form-label" htmlFor="sv-discount">Discount in percent<Opt /></label><input id="sv-discount" type="number" inputMode="decimal" className="form-control" name="discount" min={0} max={99.99} step={0.01} value={price ? discount : ''} onChange={e => setDiscount(e.target.value)} disabled={!price} placeholder={price ? 'e.g. 10' : 'Enter a price first'} /></div>
      <div className="col-12 mt-2"><div className="sv-preview" aria-live="polite"><span>Clients see</span><Price value={valid ? p : null} discount={off} /></div>
        <div className="form-text">{price ? 'Clients pay this price. A quotation is optional.' : 'Without a price, you must send a quotation for every request.'}{promo && ` The banner gives this service ${promo}% off.${asks ? ' When you save, you choose which discount counts.' : clash(own, promo) ? ` You chose ${off === own ? 'this service’s own discount' : 'the banner’s discount'}.` : ''}`}</div></div>
    </>
  );
}
