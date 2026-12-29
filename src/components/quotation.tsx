/* The quotation of a request: the office sends it, the client answers it. Engineers never see it. */
import { answerQuotation, sendQuotation } from '@/actions/quotations';
import { fmtDate, fmtTime, OPEN, priceAfter, quoteCode, quoteTotal, rupees, type Role } from '@/lib/format';
import type { RequestDetail } from '@/lib/queries';
import { ActionButton, ModalForm } from './interactive';
import { QuotationFields } from './quotation-fields';
import { Card, Chip, Opt } from './ui';

type Quote = RequestDetail['quotations'][number];
const when = (d: Date) => `${fmtDate(d)}, ${fmtTime(d)}`;
const STATE: Record<string, [text: string, cls: string, icon: string]> = {
  sent: ['Waiting for an answer', 'warn', 'bi-hourglass-split'], accepted: ['Accepted', 'good', 'bi-check2-circle'], declined: ['Declined', 'bad', 'bi-x-circle'], replaced: ['Replaced', '', 'bi-arrow-repeat'],
};

function Sums({ q, set }: { q: Pick<Quote, 'amount' | 'discount' | 'discountPercent'>; /** The set price of the service, not a quotation. */ set?: boolean }) {
  return (
    <dl className="qt-sums">
      {q.discount > 0 && <>
        <div><dt>{set ? 'Original price' : 'Original amount'}</dt><dd>{rupees(q.amount)}</dd></div>
        <div className="qt-off"><dt>Discount{q.discountPercent ? ` (${q.discountPercent}%)` : ''}</dt><dd>− {rupees(q.discount)}</dd></div>
      </>}
      <div className="qt-total"><dt>{set ? (q.discount > 0 ? 'Price after discount' : 'Price') : q.discount > 0 ? 'Final total' : 'Total'}</dt><dd>{rupees(quoteTotal(q))}</dd></div>
    </dl>
  );
}

export function QuotationCard({ r, role }: { r: RequestDetail; role: Role }) {
  const [now, ...earlier] = r.quotations; // newest first
  const open = OPEN.includes(r.status);
  if (role === 'employee' || (!now && !r.priced && (role === 'client' || !open))) return null;
  const waiting = now?.status === 'sent';
  const form = (trigger: React.ReactNode, cls: string) => (
    <ModalForm trigger={trigger} triggerClass={cls} title={waiting ? 'Change quotation' : 'Create quotation'} action={sendQuotation.bind(null, r.id)} submitLabel="Send to client">
      {waiting && <div className="alert alert-info small py-2"><i className="bi bi-info-circle me-1" />The client gets this as a new quotation. It takes the place of {quoteCode(now.id)}.</div>}
      <QuotationFields price={r.price} discount={r.discount} from={now && { amount: now.amount, discount: now.discount, percent: now.discountPercent, note: now.note }} />
    </ModalForm>
  );
  // the service had a price when the client asked for it: that price counts, and a quotation is up to the office
  if (!now && r.priced) return (
    <div id="quotation" className="mb-3 qt-box o-report">
      <Card title="Price">
        <Sums set q={{ amount: r.price!, discount: r.price! - priceAfter(r.price!, r.discount), discountPercent: r.discount }} />
        {role === 'client' ? <div className="small text-muted">The price of this service when you sent the request. This is what you pay for the job.</div>
          : open && <div className="qt-none"><span>The client agreed to this price when they sent the request. Send a quotation only if this job costs something else.</span>{form(<><i className="bi bi-receipt" /> Create quotation</>, 'btn btn-outline-primary')}</div>}
      </Card>
    </div>
  );
  const [text, cls, icon] = STATE[now?.status] ?? STATE.sent;
  return (
    <div id="quotation" className={`mb-3 qt-box ${waiting && open && role === 'client' ? 'o-actions qt-ask' : 'o-report'}`}>
      <Card title={<span>Quotation{now && <span className="qt-ref">{quoteCode(now.id)}</span>}</span>} right={now && <Chip cls={open || !waiting ? cls : ''} icon={icon}>{!open && waiting ? 'Not answered' : text}</Chip>}>
        {!now && <div className="qt-none"><span>Send the client a price for this job. They can accept or decline it here.</span>{form(<><i className="bi bi-receipt" /> Create quotation</>, 'btn btn-primary')}</div>}
        {now && <>
          <Sums q={now} />
          {now.note && <p className="qt-note">{now.note}</p>}
          <div className="small text-muted">Sent {when(now.sentAt)}{role === 'admin' && ` by ${now.sentBy}`}{now.answeredAt && <> · {now.status === 'accepted' ? 'Accepted' : 'Declined'} by {now.answeredBy}, {when(now.answeredAt)}</>}</div>
          {now.answerNote && <blockquote className="review-text mt-2 mb-0">{now.answerNote}</blockquote>}
          {now.status === 'declined' && r.priced && <div className="small mt-2">The set price of this service still counts: <b>{rupees(priceAfter(r.price!, r.discount))}</b></div>}
          {open && waiting && role === 'client' && (
            <div className="qt-btns">
              <ActionButton className="btn btn-success" action={answerQuotation.bind(null, now.id, true)} confirmText={`Accept quotation ${quoteCode(now.id)} for ${rupees(quoteTotal(now))}?`}><i className="bi bi-check2" /> Accept</ActionButton>
              <ModalForm trigger="Decline" triggerClass="btn btn-outline-danger" title={`Decline ${quoteCode(now.id)}`} action={answerQuotation.bind(null, now.id, false)} submitLabel="Decline quotation" submitClass="btn-danger">
                <label className="form-label" htmlFor="qt-reason">Why are you declining?<Opt /></label>
                <textarea id="qt-reason" className="form-control" name="reason" rows={3} maxLength={500} placeholder="e.g. The price is above our budget" />
              </ModalForm>
            </div>
          )}
          {open && role === 'admin' && now.status !== 'accepted' && <div className="qt-btns">{form(waiting ? <><i className="bi bi-pencil" /> Change quotation</> : <><i className="bi bi-receipt" /> Send a new quotation</>, waiting ? 'btn btn-outline-primary' : 'btn btn-primary')}</div>}
          {earlier.length > 0 && <details className="em-accepted mt-2 small"><summary>Earlier quotations ({earlier.length})</summary><ul className="qt-old">{earlier.map(q => <li key={q.id}><b>{quoteCode(q.id)}</b> · {rupees(quoteTotal(q))} · {STATE[q.status]?.[0]} · {when(q.answeredAt ?? q.sentAt)}</li>)}</ul></details>}
        </>}
      </Card>
    </div>
  );
}
