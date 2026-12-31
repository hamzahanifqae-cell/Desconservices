/* What the client has paid for a request. The office writes payments down; the client sees them; engineers never do. */
import { addPayment, removePayment } from '@/actions/payments';
import { agreedTotal, dateInput, fmtDate, MAX_PRICE, PAY_METHODS, rupees, type Role } from '@/lib/format';
import type { RequestDetail } from '@/lib/queries';
import { DateInput } from './fields';
import { ActionButton, ModalForm } from './interactive';
import { Select } from './select';
import { Card, Chip, Opt, Req } from './ui';

export function PaymentsCard({ r, role }: { r: RequestDetail; role: Role }) {
  const list = r.payments, quoted = r.quotations.some(q => q.status === 'accepted'), total = agreedTotal({ price: r.priced ? r.price : null, discount: r.discount }, r.quotations);
  if (role === 'employee' || (!list.length && (role === 'client' || r.status === 'cancelled'))) return null;
  const paid = list.reduce((n, p) => n + p.amount, 0), left = total === null ? null : total - paid, today = dateInput(new Date());
  return (
    <div id="payments" className="mb-3 qt-box o-report">
      <Card title="Payments" right={left === 0 ? <Chip cls="good" icon="bi-check2-circle">Paid in full</Chip> : undefined}>
        {(list.length > 0 || left !== null) && <dl className="qt-sums">
          {left !== null && <div><dt>{quoted ? 'Quotation total' : 'Price'}</dt><dd>{rupees(total!)}</dd></div>}
          <div className={left === null ? 'qt-total' : ''}><dt>Paid</dt><dd>{rupees(paid)}</dd></div>
          {left !== null && <div className="qt-total"><dt>Left to pay</dt><dd>{rupees(left)}</dd></div>}
        </dl>}
        {list.length > 0 && <ul className="pay-list">{list.map(p => (
          <li key={p.id}><div><b>{rupees(p.amount)}</b> · {p.method}<div className="small text-muted">{fmtDate(p.paidOn)}{role === 'admin' && ` · entered by ${p.addedBy}`}{p.note && ` · ${p.note}`}</div></div>
            {role === 'admin' && <ActionButton className="btn btn-sm btn-outline-danger" title="Remove this payment" action={removePayment.bind(null, p.id)} confirmText={`Remove the payment of ${rupees(p.amount)}? Use this only if it was entered by mistake.`}><i className="bi bi-trash3" /></ActionButton>}</li>
        ))}</ul>}
        {role === 'admin' && r.status !== 'cancelled' && left !== 0 && (
          <div className="qt-none"><span>{list.length ? '' : 'Write down each payment you receive from this client.'}</span>
            <ModalForm trigger={<><i className="bi bi-cash-coin" /> Record payment</>} triggerClass="btn btn-outline-primary" title="Record payment" action={addPayment.bind(null, r.id)} submitLabel="Save payment">
              <div className="mb-3"><label className="form-label" htmlFor="pay-amount">Amount received in rupees<Req /></label><input id="pay-amount" type="number" inputMode="numeric" className="form-control" name="amount" min={1} max={left ?? MAX_PRICE} step={1} defaultValue={left ?? ''} required placeholder="e.g. 25000" />{left !== null && <div className="form-text">{rupees(left)} is left to pay.</div>}</div>
              <div className="row g-3 mb-3"><div className="col-sm-6"><label className="form-label">Paid by<Req /></label><Select name="method" ariaLabel="Paid by" options={PAY_METHODS.map(m => ({ value: m, label: m }))} /></div>
                <div className="col-sm-6"><label className="form-label" htmlFor="pay-day">Day paid<Req /></label><DateInput id="pay-day" name="paidOn" max={today} defaultValue={today} required /></div></div>
              <div><label className="form-label" htmlFor="pay-note">Reference<Opt /></label><input id="pay-note" className="form-control" name="note" maxLength={200} placeholder="e.g. Cheque 00123" /></div>
            </ModalForm></div>
        )}
      </Card>
    </div>
  );
}
