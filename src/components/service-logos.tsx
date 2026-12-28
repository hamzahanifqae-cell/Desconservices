'use client';
/* Pictures for categories and services. The portal frame supplies the looks of everything in the catalogue, so callers only need ids. */
import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react';
import { CUSTOM_IMAGE, categoryImage, serviceImage } from '@/lib/catalog';

export type CatalogLooks = { categories: Record<string, { icon: string; color: string; image: string | null }>; services: Record<string, string | null> };
const Looks = createContext<CatalogLooks>({ categories: {}, services: {} });
export function LooksProvider({ value, children }: { value: CatalogLooks; children: ReactNode }) { return <Looks.Provider value={value}>{children}</Looks.Provider>; }

/** Service picture, else its category's picture, else the category's icon on its colour. `variant="image"` always shows the category. */
export function ServiceLogo({ serviceId, categoryId, color, size = 40, className = '', variant = 'auto', eager = false }: {
  serviceId?: string | null; categoryId?: string | null; color: string; size?: number; className?: string; variant?: 'auto' | 'image'; eager?: boolean;
}) {
  const looks = useContext(Looks);
  const cat = categoryId ? looks.categories[categoryId] : undefined;
  const src = (serviceId && variant === 'auto' ? serviceImage(serviceId, looks.services[serviceId]) : null)
    ?? (categoryId ? categoryImage(categoryId, cat?.image) : CUSTOM_IMAGE);
  if (src) return (
    <span className={`svc-logo svc-logo-3d ${className}`} style={{ width: size, height: size }} aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" width={size} height={size} loading={eager ? 'eager' : 'lazy'} />
    </span>
  );
  const tone = cat?.color ?? color;
  return (
    <span className={`svc-logo svc-logo-badge ${className}`} style={{ width: size, height: size, fontSize: size * .48, background: `linear-gradient(145deg, color-mix(in srgb, ${tone} 80%, #000), color-mix(in srgb, ${tone} 62%, #000))` }} aria-hidden>
      <i className={`bi ${cat?.icon ?? 'bi-tools'}`} />
    </span>
  );
}

/** Fetches the pictures of a list once the page itself has loaded, so changing category shows them at once. Skipped when the phone saves data. */
export function useLogosReady(items: { serviceId: string; categoryId: string }[]) {
  const looks = useContext(Looks);
  const kept = useRef<HTMLImageElement[]>([]); // held so the browser keeps them in memory
  const list = [...new Set(items.map(i => serviceImage(i.serviceId, looks.services[i.serviceId]) ?? categoryImage(i.categoryId, looks.categories[i.categoryId]?.image)).filter(Boolean))].join('\n');
  useEffect(() => {
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const load = () => { kept.current = list.split('\n').filter(Boolean).map(src => { const i = new Image(); i.fetchPriority = 'low'; i.src = src; return i; }); };
    if (document.readyState === 'complete') { const t = setTimeout(load, 300); return () => clearTimeout(t); }
    window.addEventListener('load', load, { once: true });
    return () => window.removeEventListener('load', load);
  }, [list]);
}

export const CategoryLogo = ({ categoryId, color, size = 22 }: { categoryId: string; color: string; size?: number }) =>
  <ServiceLogo categoryId={categoryId} color={color} size={size} className="svc-logo-inline" />;
