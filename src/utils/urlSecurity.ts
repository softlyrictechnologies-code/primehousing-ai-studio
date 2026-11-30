const CONTROL_CHARS_REGEX = /[\u0000-\u001F\u007F]/;
const SAFE_DATA_IMAGE_REGEX = /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;
const SAFE_EMAIL_REGEX = /^[^\s@/?#]+@[^\s@/?#]+\.[^\s@/?#]+$/;

export interface SafeUrlOptions {
  allowRelative?: boolean;
}

export interface SafeImageUrlOptions {
  allowBlob?: boolean;
  allowDataImage?: boolean;
}

/**
 * Allows only https:, http:, and optionally safe single-slash relative paths (never //evil.com).
 * Rejects javascript:, data:, vbscript:, file:, and control characters.
 */
export function sanitizeSafeUrl(raw: unknown, options: SafeUrlOptions = {}): string {
  const { allowRelative = true } = options;
  const trimmed = String(raw ?? '').trim();
  if (!trimmed || CONTROL_CHARS_REGEX.test(trimmed)) {
    return '';
  }

  if (allowRelative && trimmed.startsWith('/')) {
    if (trimmed.startsWith('//') || trimmed.includes('\\')) {
      return '';
    }
    try {
      const resolved = new URL(trimmed, 'https://primehousing.co.in');
      if (resolved.origin !== 'https://primehousing.co.in') {
        return '';
      }
      return trimmed;
    } catch {
      return '';
    }
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

/**
 * Sanitizes image URLs for <img src>.
 * Allows https:, http:, safe relative '/' paths, and optionally blob: or raster base64 data:image/ URLs.
 * Disallows svg data URIs, javascript:, and protocol-relative // URLs.
 */
export function sanitizeImageUrl(raw: unknown, options: SafeImageUrlOptions = {}): string {
  const { allowBlob = true, allowDataImage = true } = options;
  const trimmed = String(raw ?? '').trim();
  if (!trimmed || CONTROL_CHARS_REGEX.test(trimmed)) {
    return '';
  }

  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//') || trimmed.includes('\\')) {
      return '';
    }
    try {
      const resolved = new URL(trimmed, 'https://primehousing.co.in');
      if (resolved.origin !== 'https://primehousing.co.in') {
        return '';
      }
      return trimmed;
    } catch {
      return '';
    }
  }

  if (allowDataImage && SAFE_DATA_IMAGE_REGEX.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    if (allowBlob && parsed.protocol === 'blob:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

/**
 * Sanitizes an image URL before interpolation into CSS url("...").
 */
export function sanitizeCssBackgroundUrl(raw: unknown): string {
  const safe = sanitizeImageUrl(raw, { allowBlob: false, allowDataImage: false });
  if (!safe) return '';
  return safe.replace(/["'()\\]/g, (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`);
}

/**
 * Sanitizes a phone string into a safe tel: href containing only optional leading '+' and digits.
 */
export function sanitizeTelHref(raw: unknown): string {
  const str = String(raw ?? '').trim();
  if (!str || CONTROL_CHARS_REGEX.test(str)) {
    return '';
  }
  const hasLeadingPlus = str.startsWith('+');
  const digitsOnly = str.replace(/\D/g, '');
  if (digitsOnly.length < 6 || digitsOnly.length > 18) {
    return '';
  }
  return `tel:${hasLeadingPlus ? '+' : ''}${digitsOnly}`;
}

/**
 * Sanitizes an email string into a safe mailto: href, blocking query/header injection.
 */
export function sanitizeMailtoHref(raw: unknown): string {
  const clean = String(raw ?? '').trim();
  if (!clean || clean.length > 254 || CONTROL_CHARS_REGEX.test(clean)) {
    return '';
  }
  if (!SAFE_EMAIL_REGEX.test(clean)) {
    return '';
  }
  return `mailto:${clean}`;
}

/**
 * Ensures post-login admin redirects stay strictly within /admin routes.
 */
export function sanitizeAdminRedirectPath(raw: unknown): string {
  if (typeof raw !== 'string') return '/admin';
  const trimmed = raw.trim();
  if (!trimmed || CONTROL_CHARS_REGEX.test(trimmed)) {
    return '/admin';
  }
  if (trimmed.startsWith('//') || trimmed.includes('\\')) {
    return '/admin';
  }
  if (
    trimmed === '/admin' ||
    trimmed.startsWith('/admin/') ||
    trimmed.startsWith('/admin?') ||
    trimmed.startsWith('/admin#')
  ) {
    return trimmed;
  }
  return '/admin';
}
