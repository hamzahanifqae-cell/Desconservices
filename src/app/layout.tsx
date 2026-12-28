import { DigitsOnly } from '@/components/fields';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { Public_Sans } from 'next/font/google';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.min.css';
import './globals.css';
import { AppSetup } from '@/components/app-shell';
import { Ripple, ToastProvider } from '@/components/interactive';
import { appViewport } from '@/lib/app-info';

// Public Sans: the typeface used by the Vuexy theme.
const publicSans = Public_Sans({ subsets: ['latin'], weight: ['300', '400', '500', '600', '700'], variable: '--font-main' });

export const metadata: Metadata = {
  title: { default: 'Desconservices', template: '%s · Desconservices' },
  description: 'Desconservices client, admin and employee portals.',
};

export const viewport = appViewport;

// Runs before the page is drawn: applies the saved theme, and keeps the browser's "install" offer until the app asks for it.
const BOOT = "try{if(localStorage.getItem('ff-theme')==='dark')document.documentElement.setAttribute('data-bs-theme','dark')}catch(e){}addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.ffInstall=e;dispatchEvent(new Event('ff-install'))})";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  return (
    <html lang="en" className={publicSans.variable} suppressHydrationWarning>
      <head><script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: BOOT }} /></head>
      <body><ToastProvider>{children}</ToastProvider><Ripple /><DigitsOnly /><AppSetup /><div className="turn-back"><i className="bi bi-phone" aria-hidden="true" /><b>Please turn your phone upright</b><span>Nothing you typed is lost.</span></div></body>
    </html>
  );
}
