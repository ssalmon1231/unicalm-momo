import type { Metadata } from 'next';
import { Be_Vietnam_Pro } from 'next/font/google';
import { DemoProvider } from '@/components/providers/DemoProvider';
import { TopBar } from '@/components/shell/TopBar';
import { ToastHost } from '@/components/shell/ToastHost';
import './globals.css';

// Chủ file: Người 3. Người 1 cần font/provider mới thì nhắn Người 3.
const beVietnam = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-be-vietnam',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'UniCalm — Trợ lý tài chính & chống lừa đảo cho sinh viên',
  description: 'Hạ nhiệt FOMO mùa sale, mô phỏng domino nợ Ví trả sau, khiên chống lừa đảo và Risk Workspace.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi" className={beVietnam.variable}>
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">
        <DemoProvider>
          <TopBar />
          <ToastHost />
          {children}
        </DemoProvider>
      </body>
    </html>
  );
}
