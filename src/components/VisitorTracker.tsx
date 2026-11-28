'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

const VISITOR_ID_KEY = 'sargamela_visitor_id';
const SESSION_INIT_KEY = 'sargamela_session_init';
const SESSION_PATHS_KEY = 'sargamela_session_paths';
const LAST_PING_KEY = 'sargamela_last_ping';
const HEARTBEAT_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '').slice(0, 16);
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

function sendHit(payload: {
  visitorId: string;
  isNewVisitor: boolean;
  isNewSession: boolean;
  path: string;
  isHeartbeat?: boolean;
}) {
  fetch('/api/visitors', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    keepalive: true,
  }).catch(() => {});
}

export default function VisitorTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith('/admin')) return;

    try {
      let visitorId = localStorage.getItem(VISITOR_ID_KEY);
      let isNewVisitor = false;
      if (!visitorId) {
        visitorId = generateId();
        localStorage.setItem(VISITOR_ID_KEY, visitorId);
        isNewVisitor = true;
      }

      const sessionInitialized = Boolean(sessionStorage.getItem(SESSION_INIT_KEY));
      const isNewSession = !sessionInitialized;
      if (isNewSession) {
        sessionStorage.setItem(SESSION_INIT_KEY, '1');
      }

      let visitedPaths: string[] = [];
      try {
        visitedPaths = JSON.parse(sessionStorage.getItem(SESSION_PATHS_KEY) || '[]');
      } catch {
        visitedPaths = [];
      }

      const alreadyVisitedPath = visitedPaths.includes(pathname);
      if (!alreadyVisitedPath) {
        visitedPaths.push(pathname);
        sessionStorage.setItem(SESSION_PATHS_KEY, JSON.stringify(visitedPaths));
        sessionStorage.setItem(LAST_PING_KEY, String(Date.now()));
        sendHit({
          visitorId,
          isNewVisitor,
          isNewSession,
          path: pathname,
          isHeartbeat: false,
        });
      }
    } catch {
      // Ignore storage errors (e.g. strict private browsing)
    }
  }, [pathname]);

  // Periodic heartbeat (every 5 min while tab is visible) for Active Now accuracy
  useEffect(() => {
    if (!pathname || pathname.startsWith('/admin')) return;

    const timer = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      try {
        const visitorId = localStorage.getItem(VISITOR_ID_KEY);
        if (!visitorId) return;
        const lastPing = Number(sessionStorage.getItem(LAST_PING_KEY) || '0');
        if (Date.now() - lastPing >= HEARTBEAT_INTERVAL_MS) {
          sessionStorage.setItem(LAST_PING_KEY, String(Date.now()));
          sendHit({
            visitorId,
            isNewVisitor: false,
            isNewSession: false,
            path: pathname,
            isHeartbeat: true,
          });
        }
      } catch {}
    }, HEARTBEAT_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [pathname]);

  return null;
}
