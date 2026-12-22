/* Phone photos are often 5–10 MB. This makes them smaller before they are sent, so they upload quickly on a weak signal. */
import { MAX_FILE } from './validate';

const BIG = 1_000_000, MAX_SIDE = 2000;

/** Whether a file is made smaller before it is sent. */
export const shrinks = (f: File) => f.type.startsWith('image/') && f.type !== 'image/gif' && f.type !== 'image/svg+xml' && f.size >= BIG;

async function shrink(f: File): Promise<File> {
  if (!shrinks(f)) return f;
  try {
    const img = await createImageBitmap(f, { imageOrientation: 'from-image' });
    const k = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    img.close();
    const blob = await new Promise<Blob | null>(done => c.toBlob(done, 'image/jpeg', 0.85));
    return blob && blob.size < f.size ? new File([blob], f.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : f;
  } catch { return f; } // a picture this browser cannot open is sent as it is
}

/** Returns the form data with its photos made smaller, or an error when the files are still too large together. */
export async function shrinkImages(fd: FormData): Promise<{ fd: FormData; error?: string }> {
  const out = new FormData();
  let total = 0;
  for (const [k, v] of fd.entries()) {
    if (typeof v === 'string') { out.append(k, v); continue; }
    const f = await shrink(v);
    total += f.size;
    out.append(k, f, f.name);
  }
  return total > MAX_FILE ? { fd: out, error: 'These files are too large together (over 10 MB). Please send fewer files.' } : { fd: out };
}
