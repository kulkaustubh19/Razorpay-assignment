import type { Metadata } from 'next';
import './globals.css';
import './workspace-theme.css';
import './layout-polish.css';

export const metadata: Metadata = { title: 'QuotePilot', description: 'A merchant-approved quote assistant. Student concept with sample data.' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
