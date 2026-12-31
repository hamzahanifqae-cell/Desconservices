'use client';
/* Text fields that accept only one kind of text. The Server Actions check the same rules again. */
import { useEffect, useRef, useState, type InputHTMLAttributes, type RefObject } from 'react';
import { dateInput, dueDay, LAST_DAY } from '@/lib/format';
import { TERMS_VERSION } from '@/lib/emergency';
import { shrinks } from '@/lib/shrink-images';
import { emailError, fileError, filesError, givenPasswordError, MAX_FILE, nameError, onlyDigits, onlyLetters, phoneError } from '@/lib/validate';
import { Tick } from './ui';

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onInput'>;

function CheckedInput({ clean, check, defaultValue, ...props }: Props & { type: string; clean?: (v: string) => string; check: (v: string) => string }) {
  const ref = useRef<HTMLInputElement>(null);
  const update = () => {
    const el = ref.current;
    if (!el) return;
    if (clean && clean(el.value) !== el.value) {
      // drop what is not allowed and keep the cursor where it was
      const at = clean(el.value.slice(0, el.selectionStart ?? el.value.length)).length;
      el.value = clean(el.value);
      el.setSelectionRange(at, at);
    }
    el.setCustomValidity(el.value.trim() ? check(el.value) : ''); // "required" looks after an empty field
  };
  useEffect(update); // also covers a filled-in default value
  return <input ref={ref} className="form-control" defaultValue={clean ? clean(String(defaultValue ?? '')) : defaultValue} {...props} onInput={update} />;
}

/** A person's name: letters and spaces. */
export const NameInput = (p: Props) => <CheckedInput type="text" maxLength={80} autoCapitalize="words" clean={onlyLetters} check={nameError} {...p} />;
/** Digits only; phones show the number keypad. */
export const PhoneInput = (p: Props) => <CheckedInput type="tel" inputMode="numeric" placeholder="03001234567" clean={v => onlyDigits(v).slice(0, 13)} check={phoneError} {...p} />;
/** An email address of any provider. */
export const EmailInput = (p: Props) => <CheckedInput type="email" maxLength={200} placeholder="name@example.com" check={emailError} {...p} />;

/** A password the office sets for someone else. */
export const GivenPasswordInput = ({ hidden, ...p }: Omit<Props, 'hidden'> & { hidden?: boolean }) => <CheckedInput type={hidden ? 'password' : 'text'} required autoComplete="new-password" placeholder="8 to 18 characters" check={givenPasswordError} {...p} />;

/** A date box. Real phones draw an empty one blank and without a calendar, so there it gets its own hint and icon (.date-box in the css). */
export function DateInput({ ref, ...p }: Props & { ref?: RefObject<HTMLInputElement | null> }) {
  const own = useRef<HTMLInputElement>(null), el = ref ?? own;
  const [empty, setEmpty] = useState(!p.defaultValue);
  useEffect(() => {
    const i = el.current; if (!i) return;
    const h = () => setEmpty(!i.value);
    i.addEventListener('input', h); i.addEventListener('change', h);
    return () => { i.removeEventListener('input', h); i.removeEventListener('change', h); };
  }, [el]);
  return <span className={`date-box ${empty ? 'empty' : ''}`}><input {...p} ref={el} type="date" className="form-control" /><span aria-hidden="true">Choose a date</span><i className="bi bi-calendar3" aria-hidden="true" /></span>;
}

/** The preferred date of a request. It follows the "How urgent?" choice in the same form; the client can still pick a later or earlier day. */
export function PreferredDate({ urgency, day }: { urgency: string; day?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const el = ref.current, form = el?.form;
    if (!el || !form) return;
    const h = (e: Event) => {
      const t = e.target;
      if (!(t instanceof HTMLInputElement) || t.name !== 'urgency') return;
      el.min = dateInput(new Date()); // the form may have been open past midnight
      el.value = dueDay(t.value); el.dispatchEvent(new Event('input'));
    };
    form.addEventListener('change', h);
    return () => form.removeEventListener('change', h);
  }, []);
  return <DateInput ref={ref} name="date" min={[dateInput(new Date()), day ?? '9'].sort()[0]} max={LAST_DAY} defaultValue={day ?? dueDay(urgency)} required />;
}

/** The emergency terms, shown while "Emergency" is chosen in the same form. The form cannot be sent until they are accepted. */
export function EmergencyTerms({ urgency }: { urgency: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(urgency === 'Emergency');
  useEffect(() => {
    const form = ref.current?.closest('form');
    const h = (e: Event) => { const t = e.target; if (t instanceof HTMLInputElement && t.name === 'urgency') setOn(t.value === 'Emergency'); };
    form?.addEventListener('change', h);
    return () => form?.removeEventListener('change', h);
  }, []);
  return (
    <div ref={ref}>
      {on && (
        <div className="em-terms">
          <Tick id="em-terms" name="terms" value={TERMS_VERSION} required />
          {/* a new tab, so the form stays as it is */}
          <label htmlFor="em-terms">I accept all the <a href="/terms" target="_blank" rel="noopener">terms and conditions</a>.<span className="lbl-req" aria-hidden="true"> *</span></label>
        </div>
      )}
    </div>
  );
}

const fileSize = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);
const sameFile = (a: File, b: File) => a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;

/** Attachments: lists what was chosen, each with a remove button, and refuses files that are too large as soon as they are picked. */
export function FilesInput({ name, accept }: { name: string; accept: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [err, setErr] = useState('');
  const keep = (list: File[]) => {
    const dt = new DataTransfer();
    list.forEach(f => dt.items.add(f));
    ref.current!.files = dt.files; // what the form really sends
    setFiles(list);
  };
  const add = () => {
    // choosing again adds to the list; a cancelled choice leaves it as it was
    const list = [...files], problems: string[] = [];
    for (const f of ref.current!.files ?? []) {
      if (list.some(x => sameFile(x, f))) continue;
      const next = [...list, f];
      const problem = fileError(f) || filesError(next)
        || (next.reduce((n, x) => n + (shrinks(x) ? 0 : x.size), 0) > MAX_FILE ? `${f.name} was not added: the files together are over 10 MB.` : '');
      if (problem) problems.push(problem); else list.push(f);
    }
    setErr([...new Set(problems)].join(' '));
    keep(list);
  };
  return (
    <>
      <input ref={ref} type="file" className="form-control" name={name} accept={accept} multiple onChange={add} />
      {err && <div className="file-err" role="alert">{err}</div>}
      {files.length > 0 && <ul className="file-list">{files.map(f => (
        <li key={`${f.name}-${f.size}-${f.lastModified}`}>
          <i className={`bi ${f.type.startsWith('image/') ? 'bi-image' : 'bi-file-earmark-text'}`} />
          <span className="file-name" title={f.name}>{f.name}</span><span className="file-size">{fileSize(f.size)}</span>
          <button type="button" aria-label={`Remove ${f.name}`} title="Remove" onClick={() => { setErr(''); keep(files.filter(x => x !== f)); }}><i className="bi bi-trash3" /></button>
        </li>
      ))}</ul>}
      <div className="form-text">Up to 10 MB in total.</div>
    </>
  );
}

/** Number fields everywhere: some browsers let letters, "e", "+" and "-" through. */
export function DigitsOnly() {
  useEffect(() => {
    const h = (e: InputEvent) => {
      const el = e.target;
      if (el instanceof HTMLInputElement && el.type === 'number' && e.data && /[^0-9.]/.test(e.data)) e.preventDefault();
    };
    document.addEventListener('beforeinput', h);
    return () => document.removeEventListener('beforeinput', h);
  }, []);
  return null;
}
