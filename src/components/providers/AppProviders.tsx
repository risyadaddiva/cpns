'use client';

import React from 'react';
import { SessionProvider } from 'next-auth/react';
import { ThemeProvider } from '@/context/ThemeContext';
import { ExamProvider } from '@/context/ExamContext';

export default function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <ThemeProvider>
        <ExamProvider>{children}</ExamProvider>
      </ThemeProvider>
    </SessionProvider>
  );
}
