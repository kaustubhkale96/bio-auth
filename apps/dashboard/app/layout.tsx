import type { Metadata } from 'next';
import './globals.css';
import Sidebar from './components/shell/Sidebar';

export const metadata: Metadata = {
  title: 'BehaveBio — Behavioral Biometrics Dashboard',
  description: 'Session risk scoring and replay POC',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full flex">
        <Sidebar />
        <main className="flex-1 overflow-y-auto">{children}</main>
      </body>
    </html>
  );
}
