'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

export function useAutoRefresh(
  intervalMs: number = 60000,
  onRefresh?: () => void
) {
  const [countdown, setCountdown] = useState(Math.floor(intervalMs / 1000));
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const countdownRef = useRef<NodeJS.Timeout | null>(null);
  const isHiddenRef = useRef(false);

  const triggerRefresh = useCallback(() => {
    setCountdown(Math.floor(intervalMs / 1000));
    onRefresh?.();
  }, [intervalMs, onRefresh]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      isHiddenRef.current = document.hidden;
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    countdownRef.current = setInterval(() => {
      if (!isHiddenRef.current) {
        setCountdown((prev) => {
          if (prev <= 1) {
            return Math.floor(intervalMs / 1000);
          }
          return prev - 1;
        });
      }
    }, 1000);

    intervalRef.current = setInterval(() => {
      if (!isHiddenRef.current) {
        triggerRefresh();
      }
    }, intervalMs);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (countdownRef.current) clearInterval(countdownRef.current);
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [intervalMs, triggerRefresh]);

  return { countdown, triggerRefresh };
}

export function useEventStatus() {
  const [status, setStatus] = useState<'Upcoming' | 'Live' | 'Completed'>('Upcoming');

  useEffect(() => {
    fetch(`/api/data?t=${Date.now()}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setStatus(d.eventInfo?.status ?? 'Upcoming'))
      .catch(() => {});
  }, []);

  return status;
}

