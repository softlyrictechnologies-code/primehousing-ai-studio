import { validateEmail, validateIndianMobile } from './validation';

export function formatCurrency(amount: number): string {
  const numeric = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(numeric);
}

export function formatCompactCurrency(amount: number): string {
  const numeric = Number.isFinite(amount) ? amount : 0;
  if (numeric <= 0) return 'Price on Request';
  if (numeric >= 10000000) {
    return `₹${(numeric / 10000000).toFixed(2)} Cr`;
  }
  if (numeric >= 100000) {
    return `₹${(numeric / 100000).toFixed(2)} Lakh`;
  }
  return formatCurrency(numeric);
}

export function formatArea(area: number, unit: string): string {
  if (!Number.isFinite(area) || area <= 0) return 'Area on Request';
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
  }).format(area);
  return `${formatted} ${unit || 'Sq. Ft.'}`;
}

export function computePricePerSqFt(price: number, area: number, unit: string): number | null {
  if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(area) || area <= 0) return null;
  const normalizedUnit = String(unit || '').toLowerCase().trim();
  let sqFt = 0;
  if (normalizedUnit.includes('sq')) {
    sqFt = area;
  } else if (normalizedUnit.includes('cent')) {
    sqFt = area * 435.6;
  } else if (normalizedUnit.includes('acre')) {
    sqFt = area * 43560;
  } else if (normalizedUnit.includes('hectare')) {
    sqFt = area * 107639.104;
  } else if (normalizedUnit.includes('perch')) {
    sqFt = area * 272.25;
  } else {
    return null;
  }
  if (sqFt <= 0) return null;
  return Math.round(price / sqFt);
}

export function formatDate(isoString: string | null | undefined): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(isoString: string | null | undefined): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function generateReference(prefix: string): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `${prefix}-${suffix}`;
}

export function isValidPhone(phone: string): boolean {
  return validateIndianMobile(phone, { required: true }).valid;
}

export function isValidEmail(email: string): boolean {
  return validateEmail(email, { required: false }).valid;
}
