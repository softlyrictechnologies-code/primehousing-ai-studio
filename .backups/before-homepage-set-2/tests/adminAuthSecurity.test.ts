import { describe, expect, it } from 'vitest';
import {
  ALLOWED_ADMIN_ROLES,
  GENERIC_CREDENTIAL_ERROR,
  evaluateAdminAuthorization,
  mapAuthErrorMessage,
  normalizeAdminRole,
  resolveClaimRole,
} from '../src/admin/utils/adminAuthVerification';
import { sanitizeAdminRedirectPath } from '../src/utils/urlSecurity';
import { canAdminRolePerformProjectAction } from '../src/services/projectService.js';

describe('Fail-Closed Admin Authentication & Authorization Verification', () => {
  it('authorizes matching claim and admins/{uid} document roles', () => {
    const result = evaluateAdminAuthorization({
      uid: 'super-1',
      email: 'lead@example.com',
      displayName: 'Lead Admin',
      claims: { superAdmin: true, role: 'super_admin' },
      adminDocExists: true,
      adminDocData: {
        uid: 'super-1',
        email: 'lead@example.com',
        role: 'super_admin',
        active: true,
      },
    });

    expect(result.authorized).toBe(true);
    if (result.authorized) {
      expect(result.profile.role).toBe('super_admin');
      expect(result.profile.uid).toBe('super-1');
    }
  });

  it('supports single-source claims-only and admins/{uid}-only configurations', () => {
    const claimsOnly = evaluateAdminAuthorization({
      uid: 'claims-only-uid',
      email: 'ops@example.com',
      claims: { admin: true, role: 'admin' },
      adminDocExists: false,
      adminDocReadErrorCode: 'permission-denied',
    });
    expect(claimsOnly.authorized).toBe(true);
    if (claimsOnly.authorized) {
      expect(claimsOnly.profile.role).toBe('admin');
    }

    const docOnly = evaluateAdminAuthorization({
      uid: 'doc-only-uid',
      email: 'editor@example.com',
      claims: {},
      adminDocExists: true,
      adminDocData: { role: 'editor', active: true, name: 'Catalog Editor' },
    });
    expect(docOnly.authorized).toBe(true);
    if (docOnly.authorized) {
      expect(docOnly.profile.role).toBe('editor');
    }
  });

  it('fails closed when claims and admins/{uid} disagree on role privilege', () => {
    const escalatedClaim = evaluateAdminAuthorization({
      uid: 'conflict-1',
      email: 'staff@example.com',
      claims: { admin: true, role: 'admin' },
      adminDocExists: true,
      adminDocData: { role: 'support', active: true },
    });
    expect(escalatedClaim.authorized).toBe(false);
    if (!escalatedClaim.authorized) {
      expect(escalatedClaim.reason).toMatch(/conflict/i);
    }

    const downgradedClaim = evaluateAdminAuthorization({
      uid: 'conflict-2',
      email: 'staff@example.com',
      claims: { role: 'support' },
      adminDocExists: true,
      adminDocData: { role: 'super_admin', active: true },
    });
    expect(downgradedClaim.authorized).toBe(false);
  });

  it('fails closed on deactivated accounts, UID/email mismatches, unrecognized roles, unexpected Firestore errors, or non-admin users', () => {
    const deactivated = evaluateAdminAuthorization({
      uid: 'disabled-1',
      email: 'disabled@example.com',
      claims: { superAdmin: true, role: 'super_admin' },
      adminDocExists: true,
      adminDocData: { role: 'super_admin', active: false },
    });
    expect(deactivated.authorized).toBe(false);

    const uidMismatch = evaluateAdminAuthorization({
      uid: 'user-1',
      email: 'admin@example.com',
      claims: {},
      adminDocExists: true,
      adminDocData: { uid: 'different-uid', role: 'admin', active: true },
    });
    expect(uidMismatch.authorized).toBe(false);

    const emailMismatch = evaluateAdminAuthorization({
      uid: 'user-2',
      email: 'actual@example.com',
      claims: {},
      adminDocExists: true,
      adminDocData: { email: 'other@example.com', role: 'admin', active: true },
    });
    expect(emailMismatch.authorized).toBe(false);

    const badDocRole = evaluateAdminAuthorization({
      uid: 'user-3',
      email: 'admin@example.com',
      claims: {},
      adminDocExists: true,
      adminDocData: { role: 'root_user', active: true },
    });
    expect(badDocRole.authorized).toBe(false);

    const networkErr = evaluateAdminAuthorization({
      uid: 'user-4',
      email: 'admin@example.com',
      claims: { admin: true, role: 'admin' },
      adminDocExists: false,
      adminDocReadErrorCode: 'unavailable',
    });
    expect(networkErr.authorized).toBe(false);

    const regularUser = evaluateAdminAuthorization({
      uid: 'regular-user',
      email: 'visitor@example.com',
      claims: {},
      adminDocExists: false,
    });
    expect(regularUser.authorized).toBe(false);
  });
});

describe('Login Enumeration Parity, Redirect Sanitization & RBAC Checks', () => {
  it('returns identical generic messages for unknown user, wrong password, and invalid credential errors', () => {
    expect(mapAuthErrorMessage({ code: 'auth/user-not-found' })).toBe(GENERIC_CREDENTIAL_ERROR);
    expect(mapAuthErrorMessage({ code: 'auth/wrong-password' })).toBe(GENERIC_CREDENTIAL_ERROR);
    expect(mapAuthErrorMessage({ code: 'auth/invalid-credential' })).toBe(GENERIC_CREDENTIAL_ERROR);
  });

  it('normalizes roles and resolves claim roles safely', () => {
    expect(ALLOWED_ADMIN_ROLES).toEqual(['super_admin', 'admin', 'editor', 'support']);
    expect(normalizeAdminRole('Super-Admin')).toBe('super_admin');
    expect(normalizeAdminRole('unknown')).toBeNull();
    expect(resolveClaimRole({ superAdmin: true })).toBe('super_admin');
    expect(resolveClaimRole({ admin: true })).toBe('admin');
    expect(resolveClaimRole({ role: 'editor' })).toBe('editor');
  });

  it('confines post-login redirects strictly to /admin routes', () => {
    expect(sanitizeAdminRedirectPath('/admin/projects?new=1')).toBe('/admin/projects?new=1');
    expect(sanitizeAdminRedirectPath('https://evil.example')).toBe('/admin');
    expect(sanitizeAdminRedirectPath('//evil.example/admin')).toBe('/admin');
    expect(sanitizeAdminRedirectPath('/properties')).toBe('/admin');
  });

  it('enforces project action RBAC across support, editor, admin, and super_admin', () => {
    const lockedProject = {
      editPermissions: {
        accessMode: 'super_admin_only' as const,
        allowedRoles: ['super_admin' as const],
        allowContentEdit: true,
        allowMediaUpload: true,
        allowPublishToggle: true,
        allowDelete: true,
      },
    } as any;

    const openProject = {
      editPermissions: {
        accessMode: 'all_admins' as const,
        allowedRoles: ['super_admin' as const, 'admin' as const, 'editor' as const],
        allowContentEdit: true,
        allowMediaUpload: true,
        allowPublishToggle: true,
        allowDelete: true,
      },
    } as any;

    expect(canAdminRolePerformProjectAction('support', openProject, 'edit')).toBe(false);
    expect(canAdminRolePerformProjectAction('editor', openProject, 'edit')).toBe(true);
    expect(canAdminRolePerformProjectAction('editor', openProject, 'delete')).toBe(false);
    expect(canAdminRolePerformProjectAction('admin', openProject, 'delete')).toBe(true);
    expect(canAdminRolePerformProjectAction('admin', lockedProject, 'edit')).toBe(false);
    expect(canAdminRolePerformProjectAction('super_admin', lockedProject, 'edit')).toBe(true);
  });
});
