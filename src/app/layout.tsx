import type { Metadata } from 'next';
import { Public_Sans } from 'next/font/google';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.min.css';
import './globals.css';
import { Ripple, ToastProvider } from '@/components/interactive';

// Public Sans: the typeface used by the Vuexy theme.
const publicSans = Public_Sans({ subsets: ['latin'], weight: ['300', '400', '500', '600', '700'], variable: '--font-main' });

export const metadata: Metadata = {
  title: { default: 'Desconservices', template: '%s · Desconservices' },
  description: 'Desconservices client, admin and employee portals.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={publicSans.variable} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: "try{if(localStorage.getItem('ff-theme')==='dark')document.documentElement.setAttribute('data-bs-theme','dark')}catch(e){}" }} /></head>
      <body><ToastProvider>{children}</ToastProvider><Ripple /></body>
    </html>
  );
}
