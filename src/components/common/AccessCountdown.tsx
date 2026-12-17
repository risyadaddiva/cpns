'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Clock3 } from 'lucide-react';

function formatRemaining(milliseconds: number): string {
  const totalMinutes = Math.max(0, Math.floor(milliseconds / 60_000));
  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const minutes = totalMinutes % 60;
  return [days, hours, minutes].map((value) => String(value).padStart(2, '0')).join(':');
}

export default function AccessCountdown({ expiresAt, onExpire }: { expiresAt: string; onExpire?: () => void }) {
  const [now, setNow] = useState(0);
  const notifiedExpiry = useRef(false);
  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const remaining = new Date(expiresAt).getTime() - now;
  const expired = now > 0 && remaining <= 0;
  useEffect(() => {
    if (expired && !notifiedExpiry.current) {
      notifiedExpiry.current = true;
      onExpire?.();
    }
  }, [expired, onExpire]);
  return (
    <div className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-[11px] font-semibold ${expired ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300' : 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'}`}>
      <span className="inline-flex items-center gap-1.5"><Clock3 className="h-3.5 w-3.5" />{expired ? 'Masa aktif habis' : 'Sisa masa aktif'}</span>
      <span className="font-mono font-bold">{now === 0 ? '--:--:--' : formatRemaining(remaining)}</span>
    </div>
  );
}
