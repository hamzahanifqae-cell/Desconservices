'use client';
/* A discount in percent. A number that is too high (or below 0) is not taken: the box keeps what it had and says why.
   step="any": the arrows go up and down by 1, and decimals can still be typed. The Server Actions check it again. */
import { useState, type ComponentProps } from 'react';

const MAX = 99.99;
type Props = Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'type'> & { id: string; value: string; onValue: (v: string) => void; /** Shows a % sign after the box. */ sign?: boolean };

export function PercentInput({ value, onValue, sign, ...p }: Props) {
  const [refused, setRefused] = useState('');
  const input = <input type="number" inputMode="decimal" className="form-control" min={0} max={MAX} step="any" {...p} value={value} aria-describedby={refused ? `${p.id}-msg` : undefined}
    onChange={e => { const v = e.target.value, why = Number(v) > MAX ? 'The discount must be less than 100%.' : Number(v) < 0 ? 'The discount can’t be below 0.' : ''; setRefused(why); if (!why) onValue(v); }} onBlur={() => setRefused('')} />;
  return (
    <>
      {sign ? <span className="input-group">{input}<span className="input-group-text">%</span></span> : input}
      {refused && <div id={`${p.id}-msg`} className="form-text text-danger pct-msg" role="alert">{refused}</div>}
    </>
  );
}
