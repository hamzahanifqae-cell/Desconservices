'use client';
/* Employee picture: choosing, cropping in the browser, saving and removing. */
import { useEffect, useRef, useState, useTransition, type ChangeEvent } from 'react';
import type { Result } from '@/actions/portal';
import { ActionButton, useToast } from './interactive';
import { Avatar } from './ui';

const SIDE = 512;

/** Crops to a square and shrinks to 512 px, so uploads are small. Re-drawing also drops hidden data such as GPS position. */
async function toSquare(file: File): Promise<File> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const w = img.naturalWidth, h = img.naturalHeight, side = Math.min(w, h);
    if (side < 100) throw new Error('This picture is too small. Please use one of at least 100 × 100 pixels.');
    const out = Math.min(SIDE, side);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = out;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, out, out);
    // in a tall photo the face is usually above the middle
    ctx.drawImage(img, (w - side) / 2, (h - side) * 0.25, side, side, 0, 0, out, out);
    const blob = await new Promise<Blob | null>(done => canvas.toBlob(done, 'image/jpeg', 0.86));
    if (!blob) throw new Error('This picture could not be prepared. Please try another one.');
    return new File([blob], 'photo.jpg', { type: 'image/jpeg' });
  } catch (e) {
    if (e instanceof DOMException) throw new Error('This picture could not be opened. Please use a JPG or PNG.');
    throw e;
  } finally { URL.revokeObjectURL(url); }
}

/** Picture field for a form: shows a preview and sends the cropped picture as "photo", or removePhoto=1 when the current one is taken away. */
export function PhotoField({ label = 'Photo', current = null, icon = 'bi-person', square, hint = 'JPG or PNG. It is cropped to a square.' }: { label?: string; current?: string | null; icon?: string; square?: boolean; hint?: string }) {
  const pick = useRef<HTMLInputElement>(null), send = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState('');
  const [removed, setRemoved] = useState(false);
  const shown = preview || (removed ? null : current);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  // a form sent while the picture is still being prepared would lose it
  useEffect(() => {
    const form = send.current?.form;
    if (!busy || !form) return;
    const wait = (e: Event) => { e.preventDefault(); e.stopPropagation(); toast('The picture is still being prepared. Please try again in a moment.', true); };
    form.addEventListener('submit', wait, true);
    return () => form.removeEventListener('submit', wait, true);
  }, [busy, toast]);
  const choose = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const photo = await toSquare(file);
      const list = new DataTransfer();
      list.items.add(photo);
      if (!send.current) return; // the pop-up was closed meanwhile
      send.current.files = list.files;
      setPreview(URL.createObjectURL(photo));
    } catch (err) { toast((err as Error).message, true); } finally { setBusy(false); }
  };
  const clear = () => { if (send.current) send.current.value = ''; setPreview(''); setRemoved(true); };
  return (
    <div className="photo-field">
      <span className={`photo-preview ${square ? 'square' : ''}`}>{busy ? <span className="spinner-border spinner-border-sm" /> : shown ? <img src={shown} alt={`${label} preview`} /> : <i className={`bi ${icon}`} />}</span>
      <div>
        <div className="form-label mb-1">{label} <span className="text-muted fw-normal">(optional)</span></div>
        <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => pick.current?.click()}><i className="bi bi-camera" /> {shown ? `Change ${label.toLowerCase()}` : `Choose ${label.toLowerCase()}`}</button>
        {shown && <button type="button" className="btn btn-sm btn-light ms-2" onClick={clear}>Remove</button>}
        <div className="small text-muted mt-1">{hint}</div>
      </div>
      <input ref={pick} type="file" accept="image/*" hidden onChange={choose} aria-label={`Choose ${label.toLowerCase()}`} />
      {removed && !preview && current && <input type="hidden" name="removePhoto" value="1" />}
      <input ref={send} type="file" name="photo" hidden tabIndex={-1} />
    </div>
  );
}

/** Large picture with a camera button; a chosen picture is saved straight away. */
export function PhotoEditor({ name, photo, save, remove }: { name: string; photo: string | null; save: (fd: FormData) => Promise<Result>; remove: () => Promise<Result> }) {
  const pick = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  const choose = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    start(async () => {
      try {
        const fd = new FormData();
        fd.set('photo', await toSquare(file));
        const r = await save(fd);
        toast(r.error ?? r.message ?? 'Photo saved', !!r.error);
      } catch (err) { toast((err as Error).message, true); }
    });
  };
  const label = photo ? 'Change photo' : 'Add photo';
  return (
    <div className="photo-editor">
      <span className="photo-pic">
        <Avatar name={name} photo={photo} size="lg" />
        <button type="button" className="photo-cam" aria-label={label} title={label} disabled={pending} onClick={() => pick.current?.click()}>
          {pending ? <span className="spinner-border spinner-border-sm" /> : <i className="bi bi-camera-fill" />}
        </button>
      </span>
      {photo && <ActionButton className="photo-remove" confirmText={`Remove the photo of ${name}?`} action={remove}>Remove photo</ActionButton>}
      <input ref={pick} type="file" accept="image/*" hidden onChange={choose} aria-label={label} />
    </div>
  );
}
