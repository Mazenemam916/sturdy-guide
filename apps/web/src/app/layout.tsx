import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'خدمات بلدي | Mazen AI',
  description: 'منصة الخدمات المحلية الذكية — اكتشف، اطلب، تابع',
  manifest: '/manifest.json',
  appleWebApp: { capable: true, title: 'خدمات بلدي', statusBarStyle: 'black-translucent' },
};

export const viewport: Viewport = {
  themeColor: '#0b2928',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className="min-h-screen bg-[#f4f7f5] text-[#142b2b] dark:bg-[#091817] dark:text-[#edf8f2]">
        {children}
      </body>
    </html>
  );
}
