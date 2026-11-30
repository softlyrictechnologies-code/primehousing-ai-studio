import { sanitizeSafeUrl } from './urlSecurity';

export interface ValidationResult<T = string> {
  valid: boolean;
  error?: string;
  normalized?: T;
}

const EMAIL_LOCAL_REGEX = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+$/;
const EMAIL_DOMAIN_LABEL_REGEX = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/;
const EMAIL_TLD_REGEX = /^[A-Za-z]{2,}$/;
const PHONE_ALLOWED_CHARS_REGEX = /^[0-9+\s()-]+$/;
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isStrictEmailFormat(rawEmail: string): boolean {
  const trimmed = rawEmail.trim();
  if (!trimmed || trimmed.length > 254 || /\s/.test(trimmed)) {
    return false;
  }

  const parts = trimmed.split('@');
  if (parts.length !== 2) {
    return false;
  }

  const [localPart, domainPart] = parts;
  if (!localPart || localPart.length > 64) {
    return false;
  }
  if (
    localPart.startsWith('.') ||
    localPart.endsWith('.') ||
    localPart.includes('..') ||
    !EMAIL_LOCAL_REGEX.test(localPart)
  ) {
    return false;
  }

  if (!domainPart || domainPart.length < 3 || domainPart.length > 253) {
    return false;
  }
  if (
    domainPart.startsWith('.') ||
    domainPart.endsWith('.') ||
    domainPart.includes('..') ||
    !domainPart.includes('.')
  ) {
    return false;
  }

  const labels = domainPart.split('.');
  if (labels.length < 2) {
    return false;
  }

  for (const label of labels) {
    if (!EMAIL_DOMAIN_LABEL_REGEX.test(label)) {
      return false;
    }
  }

  const tld = labels[labels.length - 1];
  return EMAIL_TLD_REGEX.test(tld);
}

export function validateEmail(
  value: unknown,
  options: { required?: boolean; label?: string } = {}
): ValidationResult<string> {
  const { required = false, label = 'email address' } = options;
  const trimmed = String(value ?? '').trim();

  if (!trimmed) {
    if (required) {
      return { valid: false, error: `Please enter a valid ${label}.` };
    }
    return { valid: true, normalized: '' };
  }

  if (!isStrictEmailFormat(trimmed)) {
    return {
      valid: false,
      error: required
        ? 'Please enter a valid email address (for example, name@example.com).'
        : 'Please enter a valid email address (for example, name@example.com) or leave it blank.',
    };
  }

  return { valid: true, normalized: trimmed };
}

export function validateIndianMobile(
  value: unknown,
  options: { required?: boolean; label?: string } = {}
): ValidationResult<string> {
  const { required = true, label = 'mobile number' } = options;
  const raw = String(value ?? '').trim();

  if (!raw) {
    if (required) {
      return {
        valid: false,
        error: `Please enter a valid 10-digit mobile number (e.g. 9876543210 or +91 98765 43210).`,
      };
    }
    return { valid: true, normalized: '' };
  }

  if (/[\t\r\n]/.test(raw) || /\s{2,}/.test(raw) || /^\+\s+/.test(raw)) {
    return {
      valid: false,
      error: `Please enter a valid 10-digit mobile number without irregular spacing.`,
    };
  }

  if (!PHONE_ALLOWED_CHARS_REGEX.test(raw)) {
    return {
      valid: false,
      error: `Please enter a valid 10-digit mobile number using digits only (letters and symbols are not allowed).`,
    };
  }

  const plusCount = (raw.match(/\+/g) || []).length;
  if (plusCount > 1 || (plusCount === 1 && !raw.startsWith('+'))) {
    return {
      valid: false,
      error: `Please enter a valid 10-digit mobile number (only a leading +91 prefix is supported).`,
    };
  }

  const compact = raw.replace(/[\s()-]/g, '');
  let normalized = '';

  if (compact.startsWith('+')) {
    if (!/^\+91[0-9]{10}$/.test(compact)) {
      return {
        valid: false,
        error: 'Please enter a valid 10-digit mobile number after +91 (e.g. +91 98765 43210).',
      };
    }
    normalized = compact.slice(3);
  } else if (/^0091[0-9]{10}$/.test(compact)) {
    normalized = compact.slice(4);
  } else if (/^91[0-9]{10}$/.test(compact)) {
    normalized = compact.slice(2);
  } else if (/^0[0-9]{10}$/.test(compact)) {
    normalized = compact.slice(1);
  } else if (/^[0-9]{10}$/.test(compact)) {
    normalized = compact;
  } else {
    return {
      valid: false,
      error: 'Please enter an exact 10-digit mobile number (e.g. 9876543210 or +91 98765 43210).',
    };
  }

  if (/^0{10}$/.test(normalized)) {
    return {
      valid: false,
      error: 'Please enter a valid 10-digit mobile number.',
    };
  }

  return { valid: true, normalized };
}

export function validateTextLength(
  value: unknown,
  label: string,
  options: { required?: boolean; min?: number; max?: number } = {}
): ValidationResult<string> {
  const { required = true, min = 1, max = 2000 } = options;
  const trimmed = String(value ?? '').trim();

  if (!trimmed) {
    if (required) {
      return { valid: false, error: `Please enter ${label}.` };
    }
    return { valid: true, normalized: '' };
  }

  if (trimmed.length < min) {
    return {
      valid: false,
      error: `${label} must be at least ${min} character${min === 1 ? '' : 's'}.`,
    };
  }

  if (trimmed.length > max) {
    return {
      valid: false,
      error: `${label} cannot exceed ${max} characters.`,
    };
  }

  return { valid: true, normalized: trimmed };
}

export function validateRequired(
  value: unknown,
  label: string,
  maxLength = 500
): ValidationResult<string> {
  return validateTextLength(value, label, { required: true, min: 1, max: maxLength });
}

export function validatePositiveNumber(
  value: unknown,
  label: string,
  options: { required?: boolean; max?: number } = {}
): ValidationResult<number | undefined> {
  const { required = true, max } = options;
  const raw = String(value ?? '').trim();

  if (!raw) {
    if (required) {
      return { valid: false, error: `${label} is required.` };
    }
    return { valid: true, normalized: undefined };
  }

  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return { valid: false, error: `${label} must be a positive number greater than 0.` };
  }

  if (max !== undefined && parsed > max) {
    return { valid: false, error: `${label} cannot exceed ${max}.` };
  }

  return { valid: true, normalized: parsed };
}

export function validateNonNegativeNumber(
  value: unknown,
  label: string,
  options: { required?: boolean; max?: number } = {}
): ValidationResult<number | undefined> {
  const { required = false, max } = options;
  const raw = String(value ?? '').trim();

  if (!raw) {
    if (required) {
      return { valid: false, error: `${label} is required.` };
    }
    return { valid: true, normalized: undefined };
  }

  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return { valid: false, error: `${label} cannot be negative.` };
  }

  if (max !== undefined && parsed > max) {
    return { valid: false, error: `${label} cannot exceed ${max}.` };
  }

  return { valid: true, normalized: parsed };
}

export function validateNumericRange(
  minRaw: unknown,
  maxRaw: unknown,
  label: string
): ValidationResult<{ min?: number; max?: number }> {
  const minRes = validateNonNegativeNumber(minRaw, `Minimum ${label}`, { required: false });
  if (!minRes.valid) return { valid: false, error: minRes.error };

  const maxRes = validateNonNegativeNumber(maxRaw, `Maximum ${label}`, { required: false });
  if (!maxRes.valid) return { valid: false, error: maxRes.error };

  if (
    minRes.normalized !== undefined &&
    maxRes.normalized !== undefined &&
    minRes.normalized > maxRes.normalized
  ) {
    return {
      valid: false,
      error: `Minimum ${label} cannot be greater than maximum ${label}.`,
    };
  }

  return {
    valid: true,
    normalized: { min: minRes.normalized, max: maxRes.normalized },
  };
}

export function validatePriceRange(minRaw: unknown, maxRaw: unknown) {
  return validateNumericRange(minRaw, maxRaw, 'price');
}

export function validateAreaRange(minRaw: unknown, maxRaw: unknown) {
  return validateNumericRange(minRaw, maxRaw, 'size');
}

export function validateLatitude(value: unknown): ValidationResult<number | undefined> {
  const raw = String(value ?? '').trim();
  if (!raw) return { valid: true, normalized: undefined };
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < -90 || parsed > 90) {
    return { valid: false, error: 'Latitude must be between -90 and 90.' };
  }
  return { valid: true, normalized: parsed };
}

export function validateLongitude(value: unknown): ValidationResult<number | undefined> {
  const raw = String(value ?? '').trim();
  if (!raw) return { valid: true, normalized: undefined };
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < -180 || parsed > 180) {
    return { valid: false, error: 'Longitude must be between -180 and 180.' };
  }
  return { valid: true, normalized: parsed };
}

export function validateEnum<T extends string>(
  value: unknown,
  allowedValues: readonly T[],
  label: string,
  options: { required?: boolean } = {}
): ValidationResult<T | ''> {
  const { required = true } = options;
  const clean = String(value ?? '').trim();
  if (!clean) {
    if (required) {
      return { valid: false, error: `Please select a valid ${label}.` };
    }
    return { valid: true, normalized: '' };
  }
  if (!(allowedValues as readonly string[]).includes(clean)) {
    return { valid: false, error: `Selected ${label} is not valid.` };
  }
  return { valid: true, normalized: clean as T };
}

export function validateUrl(
  value: unknown,
  label = 'URL',
  options: { required?: boolean; allowRelative?: boolean } = {}
): ValidationResult<string> {
  const { required = false, allowRelative = true } = options;
  const trimmed = String(value ?? '').trim();
  if (!trimmed) {
    if (required) {
      return { valid: false, error: `Please enter a valid ${label}.` };
    }
    return { valid: true, normalized: '' };
  }

  const safe = sanitizeSafeUrl(trimmed, { allowRelative });
  if (!safe) {
    return {
      valid: false,
      error: `Please enter a valid http:// or https:// ${label}.`,
    };
  }

  return { valid: true, normalized: safe };
}

export function validateSlug(
  value: unknown,
  options: { required?: boolean; label?: string } = {}
): ValidationResult<string> {
  const { required = false, label = 'URL slug' } = options;
  const trimmed = String(value ?? '').trim().toLowerCase();
  if (!trimmed) {
    if (required) {
      return { valid: false, error: `Please enter a valid ${label}.` };
    }
    return { valid: true, normalized: '' };
  }
  if (!SLUG_REGEX.test(trimmed) || trimmed.length > 120) {
    return {
      valid: false,
      error: `${label} must contain only lowercase letters, numbers, and hyphens.`,
    };
  }
  return { valid: true, normalized: trimmed };
}

export function validateFirebaseUid(value: unknown): ValidationResult<string> {
  const uid = String(value ?? '').trim();
  if (!uid || uid.length > 128 || /[\/\s]/.test(uid)) {
    return {
      valid: false,
      error: 'Please enter a valid Firebase Auth User UID (no spaces or slashes).',
    };
  }
  return { valid: true, normalized: uid };
}

export function validateBooleanConsent(
  checked: unknown,
  message = 'Please confirm consent before submitting.'
): ValidationResult<boolean> {
  if (checked !== true) {
    return { valid: false, error: message };
  }
  return { valid: true, normalized: true };
}

export function validateFileType(
  file: Pick<File, 'name' | 'type'> | null | undefined,
  allowedMimeTypes: readonly string[]
): ValidationResult<boolean> {
  if (!file) return { valid: false, error: 'No file selected.' };
  const type = String(file.type || '').toLowerCase();
  const isPdfAllowed = allowedMimeTypes.includes('application/pdf');
  const isPdfByExt = String(file.name || '').toLowerCase().endsWith('.pdf');
  if (allowedMimeTypes.includes(type) || (isPdfAllowed && isPdfByExt)) {
    return { valid: true, normalized: true };
  }
  return {
    valid: false,
    error: `"${file.name}" has an unsupported file type.`,
  };
}

export function validateFileSize(
  file: Pick<File, 'name' | 'size'> | null | undefined,
  maxBytes: number
): ValidationResult<boolean> {
  if (!file) return { valid: false, error: 'No file selected.' };
  if (!(file.size > 0)) {
    return { valid: false, error: `"${file.name}" is empty.` };
  }
  if (file.size > maxBytes) {
    const mb = Math.round(maxBytes / (1024 * 1024));
    return { valid: false, error: `"${file.name}" exceeds the ${mb} MB size limit.` };
  }
  return { valid: true, normalized: true };
}

export function validateFileCount(
  currentCount: number,
  incomingCount: number,
  maxCount: number
): ValidationResult<number> {
  if (currentCount + incomingCount > maxCount) {
    return {
      valid: false,
      error: `You may upload up to ${maxCount} file${maxCount === 1 ? '' : 's'}.`,
    };
  }
  return { valid: true, normalized: currentCount + incomingCount };
}

export function normalizeQueryParamEnum<T extends string>(
  raw: string | null | undefined,
  allowedValues: readonly T[],
  fallback: T
): T {
  const clean = String(raw ?? '').trim();
  if ((allowedValues as readonly string[]).includes(clean)) {
    return clean as T;
  }
  return fallback;
}

export function focusFirstInvalidField(
  fieldOrder: readonly string[],
  errors: Record<string, string | undefined>,
  refs?: Partial<Record<string, HTMLElement | null>>
): void {
  for (const field of fieldOrder) {
    if (errors[field]) {
      const target = refs?.[field];
      if (target && typeof target.focus === 'function') {
        target.focus();
      }
      break;
    }
  }
}
