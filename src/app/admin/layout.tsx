import { portalMetadata } from '@/lib/app-info';

export const metadata = portalMetadata('admin');
export default function Layout({ children }: { children: React.ReactNode }) { return children; }
