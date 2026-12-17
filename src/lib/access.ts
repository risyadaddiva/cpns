export const ACCESS_VALIDITY_MONTHS = 4;

export function calculateAccessExpiry(grantedAt: Date): Date {
  const expiry = new Date(grantedAt);
  const day = expiry.getDate();
  expiry.setDate(1);
  expiry.setMonth(expiry.getMonth() + ACCESS_VALIDITY_MONTHS);
  const lastDay = new Date(expiry.getFullYear(), expiry.getMonth() + 1, 0).getDate();
  expiry.setDate(Math.min(day, lastDay));
  return expiry;
}

export function getAccessExpiry(access: { grantedAt: Date; expiresAt?: Date | null }): Date {
  return access.expiresAt ? new Date(access.expiresAt) : calculateAccessExpiry(new Date(access.grantedAt));
}

export function isAccessCurrentlyValid(
  access: { status: string; grantedAt: Date; expiresAt?: Date | null },
  now = new Date()
): boolean {
  return access.status === 'active' && getAccessExpiry(access).getTime() > now.getTime();
}
