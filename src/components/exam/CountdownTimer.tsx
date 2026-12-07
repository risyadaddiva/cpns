'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Clock } from 'lucide-react';
import {
  formatCountdownMMSS,
  getRemainingSeconds,
  getTimerUrgencyLevel,
} from '@/lib/timerManager';

interface CountdownTimerProps {
  endTime: number;
  onTimeExpired: () => void;
  isSubmitting?: boolean;
}

export default function CountdownTimer({
  endTime,
  onTimeExpired,
  isSubmitting = false,
}: CountdownTimerProps) {
  const [remainingSeconds, setRemainingSeconds] = useState<number>(() =>
    getRemainingSeconds(endTime)
  );
  const expiredTriggeredRef = useRef(false);
  const onTimeExpiredRef = useRef(onTimeExpired);

  useEffect(() => {
    onTimeExpiredRef.current = onTimeExpired;
  }, [onTimeExpired]);

  useEffect(() => {
    expiredTriggeredRef.current = false;

    const tick = () => {
      const rem = getRemainingSeconds(endTime);
      setRemainingSeconds(rem);
      if (rem <= 0 && !expiredTriggeredRef.current) {
        expiredTriggeredRef.current = true;
        onTimeExpiredRef.current();
      }
    };

    tick();
    const intervalId = window.setInterval(tick, 500);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        tick();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [endTime]);

  const urgency = getTimerUrgencyLevel(remainingSeconds);
  const formatted = formatCountdownMMSS(remainingSeconds);

  const containerStyle =
    urgency === 'critical' || urgency === 'expired'
      ? 'border-red-500 bg-red-600 text-white shadow-sm animate-pulse dark:border-red-500 dark:bg-red-600'
      : urgency === 'warning'
        ? 'border-amber-400 bg-amber-50 text-amber-900 dark:border-amber-600 dark:bg-amber-950/70 dark:text-amber-200'
        : 'border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-800 dark:bg-blue-950/70 dark:text-blue-200';

  return (
    <div className="flex items-center gap-2">
      <div
        role="timer"
        aria-live="off"
        aria-label={`Sisa waktu pengerjaan ${formatted}`}
        className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 font-mono text-sm font-extrabold tracking-wider transition-colors sm:px-3.5 sm:py-2 sm:text-base ${containerStyle}`}
      >
        {urgency === 'critical' || urgency === 'warning' ? (
          <AlertTriangle className="h-4 w-4 shrink-0" />
        ) : (
          <Clock className="h-4 w-4 shrink-0" />
        )}
        <span>{isSubmitting && remainingSeconds <= 0 ? '00:00' : formatted}</span>
      </div>
    </div>
  );
}
