export const ALLOWED_ADMIN_ROLES = ['super_admin', 'admin', 'editor', 'support'] as const;
export type AllowedAdminRole = (typeof ALLOWED_ADMIN_ROLES)[number];

export const ADMIN_LOGOUT_STORAGE_KEY = 'prime_admin_logout_ts';
export const GENERIC_CREDENTIAL_ERROR =
  'Invalid administrator email or password. Please check your credentials and try again.';

export interface AdminUserProfile {
  uid: string;
  email: string;
  name: string;
  role: AllowedAdminRole;
  claims: Record<string, unknown>;
}

export interface AdminVerificationInput {
  uid: string;
  email?: string | null;
  displayName?: string | null;
  claims?: Record<string, unknown> | null;
  adminDocExists: boolean;
  adminDocData?: Record<string, unknown> | null;
  adminDocReadErrorCode?: string | null;
}

export type AdminVerificationOutcome =
  | { authorized: true; profile: AdminUserProfile }
  | { authorized: false; reason: string };

const ROLE_RANK: Record<AllowedAdminRole, number> = {
  support: 1,
  editor: 2,
  admin: 3,
  super_admin: 4,
};

export function normalizeAdminRole(raw: unknown): AllowedAdminRole | null {
  if (typeof raw !== 'string') return null;
  const normalized = raw.trim().toLowerCase().replace('-', '_');
  if ((ALLOWED_ADMIN_ROLES as readonly string[]).includes(normalized)) {
    return normalized as AllowedAdminRole;
  }
  return null;
}

export function resolveClaimRole(claims: Record<string, unknown> = {}): AllowedAdminRole | null {
  const normalizedClaimRole = normalizeAdminRole(claims.role);
  if (claims.superAdmin === true || normalizedClaimRole === 'super_admin') {
    return 'super_admin';
  }
  if (claims.admin === true || normalizedClaimRole === 'admin') {
    return 'admin';
  }
  return normalizedClaimRole;
}

export function mapAuthErrorMessage(error: unknown): string {
  const code = (error as { code?: string })?.code || '';
  const rawMessage = (error as { message?: string })?.message || '';

  if (
    code === 'auth/wrong-password' ||
    code === 'auth/invalid-credential' ||
    code === 'auth/user-not-found'
  ) {
    return GENERIC_CREDENTIAL_ERROR;
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many failed sign-in attempts. Please wait a few minutes before trying again.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'This domain is not authorized in Firebase Authentication. Add it under Authorized domains in the Firebase Console.';
  }
  if (code === 'auth/invalid-email') {
    return 'Please enter a valid email address.';
  }
  if (code === 'auth/user-disabled') {
    return 'This administrator account is currently disabled.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error while connecting to Firebase Authentication.';
  }
  return rawMessage || 'Authentication failed. Please try again.';
}

/**
 * Pure fail-closed administrator session verification.
 * Evaluates Firebase custom claims alongside the `admins/{uid}` registry document:
 * - Rejects deactivated accounts (`active === false`), UID mismatches, and email mismatches.
 * - Fails closed when both custom claims and `admins/{uid}` exist and disagree on role rank.
 * - Fails closed on unexpected Firestore verification errors.
 */
export function evaluateAdminAuthorization(
  input: AdminVerificationInput
): AdminVerificationOutcome {
  if (!input.uid || typeof input.uid !== 'string') {
    return {
      authorized: false,
      reason: 'Access denied: invalid administrator session.',
    };
  }

  if (input.adminDocReadErrorCode) {
    const normalizedErr = input.adminDocReadErrorCode.toLowerCase();
    if (!normalizedErr.includes('permission-denied')) {
      return {
        authorized: false,
        reason: 'Unable to verify administrator authorization. Please try again.',
      };
    }
  }

  const claims = (input.claims || {}) as Record<string, unknown>;
  const claimRole = resolveClaimRole(claims);

  let docRole: AllowedAdminRole | null = null;
  let adminDocName = '';

  if (input.adminDocExists) {
    const data = (input.adminDocData || {}) as Record<string, unknown>;
    adminDocName = typeof data.name === 'string' ? data.name.trim() : '';

    if (data.active === false) {
      return {
        authorized: false,
        reason: 'Access denied: this administrator account has been deactivated.',
      };
    }

    if (typeof data.uid === 'string' && data.uid.trim() && data.uid.trim() !== input.uid) {
      return {
        authorized: false,
        reason: 'Access denied: administrator record mismatch.',
      };
    }

    const userEmail = (input.email || '').trim().toLowerCase();
    const docEmail = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
    if (docEmail && userEmail && docEmail !== userEmail) {
      return {
        authorized: false,
        reason: 'Access denied: administrator email mismatch.',
      };
    }

    const rawDocRole = typeof data.role === 'string' ? data.role.trim() : '';
    if (rawDocRole) {
      docRole = normalizeAdminRole(rawDocRole);
      if (!docRole) {
        return {
          authorized: false,
          reason: 'Access denied: unrecognized administrator role in registry.',
        };
      }
    } else {
      docRole = 'admin';
    }

    if (claimRole && ROLE_RANK[claimRole] !== ROLE_RANK[docRole]) {
      return {
        authorized: false,
        reason: 'Access denied: administrator claims conflict with the administrator registry.',
      };
    }
  }

  const resolvedRole = claimRole || docRole;
  if (!resolvedRole) {
    return {
      authorized: false,
      reason: 'Access denied: this account does not have administrator permissions.',
    };
  }

  const email = (input.email || '').trim();
  const displayName = (input.displayName || '').trim();

  return {
    authorized: true,
    profile: {
      uid: input.uid,
      email,
      name: displayName || adminDocName || (email ? email.split('@')[0] : 'Administrator'),
      role: resolvedRole,
      claims,
    },
  };
}
