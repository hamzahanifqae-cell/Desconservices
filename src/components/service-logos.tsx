/* Desconservices logos: 3D category marks + unique per-service 3D images. */

const CATEGORY_3D: Record<string, string> = {
  elec: '/logos/logo-elec.jpg',
  mech: '/logos/logo-mech.jpg',
  inst: '/logos/logo-inst.jpg',
  weld: '/logos/logo-weld.jpg',
  hvac: '/logos/logo-hvac.jpg',
  civil: '/logos/logo-civil.jpg',
  maint: '/logos/logo-maint.jpg',
  test: '/logos/logo-test.jpg',
  proj: '/logos/logo-proj.jpg',
  man: '/logos/logo-man.jpg',
};

const CUSTOM_3D = '/logos/logo-custom.jpg';

/** Unique 3D logo for each subcategory service, matched to its name. */
const SERVICE_3D: Record<string, string> = {
  'elec-panel': '/logos/svc-elec-panel.jpg',
  'elec-cable': '/logos/svc-elec-cable.jpg',
  'elec-motor': '/logos/svc-elec-motor.jpg',
  'elec-trafo': '/logos/svc-elec-trafo.jpg',
  'elec-earth': '/logos/svc-elec-earth.jpg',
  'elec-light': '/logos/svc-elec-light.jpg',
  'mech-install': '/logos/svc-mech-install.jpg',
  'mech-rotating': '/logos/svc-mech-rotating.jpg',
  'mech-conveyor': '/logos/svc-mech-conveyor.jpg',
  'mech-boiler': '/logos/svc-mech-boiler.jpg',
  'mech-bearing': '/logos/svc-mech-bearing.jpg',
  'inst-cal': '/logos/svc-inst-cal.jpg',
  'inst-plc': '/logos/svc-inst-plc.jpg',
  'inst-panel': '/logos/svc-inst-panel.jpg',
  'inst-valve': '/logos/svc-inst-valve.jpg',
  'weld-pipe': '/logos/svc-weld-pipe.jpg',
  'weld-weld': '/logos/svc-weld-weld.jpg',
  'weld-steel': '/logos/svc-weld-steel.jpg',
  'weld-tank': '/logos/svc-weld-tank.jpg',
  'hvac-chiller': '/logos/svc-hvac-chiller.jpg',
  'hvac-cold': '/logos/svc-hvac-cold.jpg',
  'hvac-duct': '/logos/svc-hvac-duct.jpg',
  'civil-found': '/logos/svc-civil-found.jpg',
  'civil-floor': '/logos/svc-civil-floor.jpg',
  'civil-paint': '/logos/svc-civil-paint.jpg',
  'civil-insul': '/logos/svc-civil-insul.jpg',
  'maint-breakdown': '/logos/svc-maint-breakdown.jpg',
  'maint-pm': '/logos/svc-maint-pm.jpg',
  'maint-amc': '/logos/svc-maint-amc.jpg',
  'maint-shutdown': '/logos/svc-maint-shutdown.jpg',
  'test-thermo': '/logos/svc-test-thermo.jpg',
  'test-vib': '/logos/svc-test-vib.jpg',
  'test-oil': '/logos/svc-test-oil.jpg',
  'test-ndt': '/logos/svc-test-ndt.jpg',
  'test-energy': '/logos/svc-test-energy.jpg',
  'proj-line': '/logos/svc-proj-line.jpg',
  'proj-relocate': '/logos/svc-proj-relocate.jpg',
  'proj-revamp': '/logos/svc-proj-revamp.jpg',
  'proj-comm': '/logos/svc-proj-comm.jpg',
  'man-skilled': '/logos/svc-man-skilled.jpg',
  'man-super': '/logos/svc-man-super.jpg',
  'man-hse': '/logos/svc-man-hse.jpg',
};

function LogoImage({ src, size, className = '' }: { src: string; size: number; className?: string }) {
  return (
    <span className={`svc-logo svc-logo-3d ${className}`} style={{ width: size, height: size }} aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" width={size} height={size} />
    </span>
  );
}

export function ServiceLogo({
  serviceId, categoryId, color, size = 40, className = '', variant = 'auto',
}: {
  serviceId?: string | null; categoryId?: string | null; color: string; size?: number; className?: string;
  variant?: 'auto' | 'image' | 'badge';
}) {
  const serviceSrc = serviceId ? SERVICE_3D[serviceId] : null;
  const categorySrc = categoryId ? CATEGORY_3D[categoryId] : null;

  if (variant === 'image' || (!serviceId && (categorySrc || (!categoryId && CUSTOM_3D)))) {
    const src = categorySrc || CUSTOM_3D;
    return <LogoImage src={src} size={size} className={className} />;
  }

  if (serviceSrc) {
    return <LogoImage src={serviceSrc} size={size} className={className} />;
  }

  if (categorySrc) {
    return <LogoImage src={categorySrc} size={size} className={className} />;
  }

  // Fallback dimensional badge if an image is missing
  return (
    <span
      className={`svc-logo svc-logo-badge ${className}`}
      style={{
        width: size,
        height: size,
        background: `linear-gradient(145deg, color-mix(in srgb, ${color} 78%, #fff), ${color})`,
        boxShadow: `0 6px 14px color-mix(in srgb, ${color} 35%, transparent)`,
      }}
      aria-hidden
    />
  );
}

export function CategoryLogo({ categoryId, color, size = 22 }: { categoryId: string; color: string; size?: number }) {
  const src = CATEGORY_3D[categoryId];
  if (src) return <LogoImage src={src} size={size} className="svc-logo-inline" />;
  return <ServiceLogo categoryId={categoryId} color={color} size={size} variant="image" className="svc-logo-inline" />;
}
