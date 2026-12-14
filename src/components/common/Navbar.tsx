'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signIn, signOut, useSession } from 'next-auth/react';
import {
  BookCheck,
  LogIn,
  LogOut,
  Shield,
  ShoppingBag,
} from 'lucide-react';
import AppLogo from './AppLogo';
import ThemeToggle from './ThemeToggle';

interface NavbarProps {
  currentStep?: 'landing' | 'identitas' | 'paket' | 'konfirmasi' | 'hasil' | 'store' | 'admin';
}

export default function Navbar({ currentStep = 'store' }: NavbarProps) {
  const pathname = usePathname();
  const { data: session, status } = useSession();

  const isAdmin = session?.user?.role === 'admin';

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85 dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="focus:outline-none">
            <AppLogo subtitle="Platform Tryout SKD CPNS" />
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Navigasi utama">
            <Link
              href="/"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                pathname === '/'
                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Katalog Paket
            </Link>

            {session?.user && (
              <Link
                href="/paket-saya"
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                  pathname.startsWith('/paket-saya')
                    ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <BookCheck className="h-3.5 w-3.5" />
                Paket &amp; Riwayat Saya
              </Link>
            )}

            {isAdmin && (
              <Link
                href="/admin"
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                  pathname.startsWith('/admin') || currentStep === 'admin'
                    ? 'bg-blue-700 text-white dark:bg-blue-600'
                    : 'text-blue-700 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/60'
                }`}
              >
                <Shield className="h-3.5 w-3.5" />
                Panel Admin
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />

          {status === 'loading' ? (
            <div className="h-9 w-24 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
          ) : session?.user ? (
            <div className="flex items-center gap-2">
              {isAdmin && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-2.5 py-2 text-xs font-bold text-white md:hidden"
                >
                  <Shield className="h-3.5 w-3.5" />
                  Admin
                </Link>
              )}

              <Link
                href="/paket-saya"
                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700"
                title={session.user.email || ''}
              >
                {session.user.image ? (
                  <img
                    src={session.user.image}
                    alt={session.user.name || 'Avatar'}
                    className="h-6 w-6 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-700 text-[11px] font-bold text-white">
                    {(session.user.name || 'U').charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="hidden max-w-[130px] truncate font-semibold text-slate-800 dark:text-slate-100 sm:inline">
                  {session.user.name}
                </span>
              </Link>

              <button
                type="button"
                onClick={() => void signOut({ callbackUrl: '/' })}
                title="Keluar dari akun"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-red-50 hover:text-red-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-red-950/50 dark:hover:text-red-400"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void signIn('google', { callbackUrl: pathname || '/' })}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 sm:text-sm"
            >
              <LogIn className="h-4 w-4" />
              <span>Login Google</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile quick nav bar when logged in */}
      {session?.user && (
        <div className="flex items-center gap-2 overflow-x-auto border-t border-slate-100 bg-slate-50/70 px-4 py-1.5 text-xs dark:border-slate-800 dark:bg-slate-900/70 md:hidden">
          <Link
            href="/"
            className={`whitespace-nowrap rounded-md px-2.5 py-1 font-semibold ${
              pathname === '/'
                ? 'bg-blue-700 text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Katalog Paket
          </Link>
          <Link
            href="/paket-saya"
            className={`whitespace-nowrap rounded-md px-2.5 py-1 font-semibold ${
              pathname.startsWith('/paket-saya')
                ? 'bg-blue-700 text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Paket &amp; Riwayat Saya
          </Link>
          {isAdmin && (
            <Link
              href="/admin"
              className={`whitespace-nowrap rounded-md px-2.5 py-1 font-semibold ${
                pathname.startsWith('/admin')
                  ? 'bg-blue-700 text-white'
                  : 'text-blue-700 dark:text-blue-400'
              }`}
            >
              Panel Admin
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
