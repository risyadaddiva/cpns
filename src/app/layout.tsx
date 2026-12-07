import type { Metadata } from 'next';
import './globals.css';
import { ThemeProvider } from '@/context/ThemeContext';
import { ExamProvider } from '@/context/ExamContext';

export const metadata: Metadata = {
  title: 'Simulasi Tryout CPNS — Sistem CBT SKD (TWK, TIU, TKP)',
  description:
    'Aplikasi web simulasi ujian Computer Based Test (CBT) Seleksi Kompetensi Dasar (SKD) CPNS dengan 5 paket soal, timer 100 menit, penilaian otomatis, dan pembahasan lengkap.',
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
        <ThemeProvider>
          <ExamProvider>{children}</ExamProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
