import { NextRequest } from 'next/server';

export function getExpectedPassword(): string {
  return (process.env.ADMIN_PASSWORD || 'sargamela2026')
    .trim()
    .replace(/^["']|["']$/g, '');
}

export function isAuthorized(request: NextRequest): boolean {
  const expected = getExpectedPassword();
  const headerPwd = (request.headers.get('x-admin-password') || '').trim();
  return Boolean(headerPwd && headerPwd === expected);
}
