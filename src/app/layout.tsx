import type { Metadata } from 'next';
import './globals.css';
import AppProviders from '@/components/providers/AppProviders';

export const metadata: Metadata = {
  title: 'AyoCPNS — Simulasi Tryout CBT SKD CPNS',
  description:
    'Platform Tryout CBT SKD CPNS (TWK, TIU, TKP) berbasis CAT dengan sistem penilaian otomatis, timer 100 menit, pembahasan lengkap, dan manajemen paket soal.',
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('cbt_cpns_theme_preference');
    if (saved === 'dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen font-sans">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
