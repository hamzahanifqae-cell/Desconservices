/* Sign-in page shared by the three portals — Vuexy "cover" layout: illustration area on the left, full-height form panel on the right. */
import type { Role } from '@/lib/format';
import { requestClientAccess } from '@/actions/signup';
import { AuthSlides, FlipCard, FlipTrigger, LoginForm } from './interactive';
import { AuthBackground } from './ui';

const IMG = (id: string) => `/auth/${id}.jpg`; // saved locally in public/auth (Unsplash License)

const FLOAT: Record<Role, [string, string, string][]> = {
  client: [['bi-check-circle-fill', 'Job completed', 'teal'], ['bi-lightning-charge-fill', 'Engineer on the way', 'primary']],
  admin: [['bi-inbox-fill', '3 requests to assign', 'primary'], ['bi-alarm-fill', '100% response target met', 'teal']],
  employee: [['bi-geo-alt-fill', 'Site: Lahore Rolling Mill', 'primary'], ['bi-shield-check', 'Safety checklist done', 'teal']],
};

const COPY: Record<Role, { title: string; icon: string; lead: string; slides: string[]; images: string[] }> = {
  client: {
    title: 'Client portal', icon: 'bi-buildings', lead: 'Sign in to continue to your Desconservices client portal.',
    slides: ['Request certified engineers for your plant in under a minute.', 'Track every job live — from assignment to sign-off.', 'Digital job reports with photos, parts and your signature.'],
    images: [IMG('1795909661854-a58cc1ee8d6a'), IMG('1759692071969-c32285cffc40'), IMG('1620203853151-496c7228306c')],
  },
  admin: {
    title: 'Admin portal', icon: 'bi-speedometer2', lead: 'Sign in to continue to the Desconservices control room.',
    slides: ['Every request in one inbox, with a response clock on each.', 'Smart assignment by skill, city, availability and certificates.', 'Response times, ratings and workload at a glance.'],
    images: [IMG('1716191300020-b52dec5b70a8'), IMG('1768128834406-f5b1b962af9d'), IMG('1675860094441-5127d5b05820')],
  },
  employee: {
    title: 'Employee portal', icon: 'bi-person-gear', lead: 'Sign in to see your jobs for today.',
    slides: ['Your jobs, site address and client contact in one place.', 'Safety checklist before every job starts.', 'Paperless reports with photos and the client signature.'],
    images: [IMG('1758101755915-462eddc23f57'), IMG('1595856898575-9d187bd32fd6'), IMG('1649777689164-c4ad5dd3a83c')],
  },
};

export function LoginView({ role, demo, demoPassword }: { role: Role; demo: [string, string][]; demoPassword?: string }) {
  const p = COPY[role];
  const card = (
      <div className="vx-auth-card">
    <section className="vx-auth-art" aria-hidden="true">
      <div className="vx-auth-shape" />
      <div className="vx-auth-frame">
        <aside className="auth-side vx-auth-photo">
          <AuthSlides slides={p.slides} images={p.images}>
            <div className="auth-tag">Industrial services, on demand</div>
          </AuthSlides>
        </aside>
        {FLOAT[role].map(([ic, t, c], k) => <div key={t} className={`vx-float vx-float-${k + 1}`} style={{ ['--c' as string]: `var(--${c})` }}><span><i className={`bi ${ic}`} /></span>{t}</div>)}
      </div>
    </section>
    <main className="vx-auth-panel">
      <div className="vx-auth-inner">
        <span className="auth-badge"><i className={`bi ${p.icon}`} /> {p.title}</span>
        <h4 className="vx-auth-title">Welcome to Desconservices! <span className="vx-wave-hand">👋</span></h4>
        <p className="auth-lead">{p.lead}</p>
        <LoginForm
          role={role}
          needsPassword={role === 'admin' || role === 'employee' || role === 'client'}
          demo={demo}
          demoPassword={demoPassword}
        />
        {role === 'client' && (
          <div className="auth-signup">
            <div className="auth-or"><span>New to Desconservices?</span></div>
            <FlipTrigger className="btn btn-outline-primary w-100"><i className="bi bi-building-add" /> Request client access</FlipTrigger>
          </div>
        )}
        <div className="vx-auth-foot">© {new Date().getFullYear()} Desconservices · Industrial workforce services</div>
      </div>
    </main>
    </div>
  );
  return (
    <div className="vx-auth">
      <AuthBackground />
      <a href="/" className="brand vx-auth-logo"><span className="brand-mark"><i className="bi bi-wrench-adjustable" /></span><span>Descon<b>services</b></span></a>
      {role === 'client' ? <FlipCard action={requestClientAccess} front={card} /> : card}
    </div>
  );
}
