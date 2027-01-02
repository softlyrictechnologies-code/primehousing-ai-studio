import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');

const state = vi.hoisted(() => {
  const adminDocs = new Map<string, Record<string, unknown>>();
  const mockAuth: { currentUser: { uid: string; email?: string } | null } = {
    currentUser: { uid: 'super-uid-1', email: 'lead@primehousing.co.in' },
  };
  return {
    adminDocs,
    mockAuth,
    setDocSpy: vi.fn(),
    deleteDocSpy: vi.fn(),
    logSpy: vi.fn(async () => undefined),
  };
});

vi.mock('../src/firebase', () => ({
  app: {},
  db: { __mock: true },
  auth: state.mockAuth,
  storage: {},
}));

vi.mock('firebase/firestore', () => ({
  getFirestore: vi.fn(() => ({ __mock: true })),
  collection: vi.fn((_db: unknown, name: string) => ({ name })),
  doc: vi.fn((_db: unknown, col: string, id: string) => ({ col, id })),
  orderBy: vi.fn(),
  query: vi.fn(),
  serverTimestamp: vi.fn(() => 'SERVER_TIMESTAMP'),
  getDocs: vi.fn(async () => ({
    docs: Array.from(state.adminDocs.entries()).map(([id, data]) => ({
      id,
      data: () => ({ ...data }),
    })),
  })),
  setDoc: vi.fn(async (ref: { id: string }, data: Record<string, unknown>) => {
    state.setDocSpy(ref.id, data);
    state.adminDocs.set(ref.id, { ...data });
  }),
  deleteDoc: vi.fn(async (ref: { id: string }) => {
    state.deleteDocSpy(ref.id);
    state.adminDocs.delete(ref.id);
  }),
}));

vi.mock('../src/admin/services/adminLogService', () => ({
  logAdminAction: state.logSpy,
}));

import {
  findDuplicateAdminConflict,
  normalizeAdminEmail,
  removeAdminRegistryMember,
  upsertAdminRegistryMember,
} from '../src/admin/services/adminUserService.js';

describe('Admin Registry Duplicate Prevention & Last Super Admin Safeguards', () => {
  beforeEach(() => {
    state.adminDocs.clear();
    state.mockAuth.currentUser = { uid: 'super-uid-1', email: 'lead@primehousing.co.in' };
    state.setDocSpy.mockClear();
    state.deleteDocSpy.mockClear();
    state.logSpy.mockClear();

    state.adminDocs.set('super-uid-1', {
      uid: 'super-uid-1',
      email: 'lead@primehousing.co.in',
      name: 'Lead Super Admin',
      role: 'super_admin',
      active: true,
    });
    state.adminDocs.set('ops-uid-2', {
      uid: 'ops-uid-2',
      email: 'ops@primehousing.co.in',
      name: 'Operations Admin',
      role: 'admin',
      active: true,
    });
  });

  it('normalizes admin emails consistently and detects UID/email conflicts accurately', () => {
    expect(normalizeAdminEmail('  Lead@PrimeHousing.CO.IN  ')).toBe('lead@primehousing.co.in');

    const members = [
      { uid: 'u1', email: 'lead@primehousing.co.in', role: 'super_admin', active: true },
      { uid: 'u2', email: 'ops@primehousing.co.in', role: 'admin', active: true },
    ];

    expect(findDuplicateAdminConflict(members, 'u1', 'lead@primehousing.co.in', 'create')?.type).toBe(
      'duplicate_uid'
    );
    expect(findDuplicateAdminConflict(members, 'u3', '  OPS@PrimeHousing.co.in ', 'create')?.type).toBe(
      'duplicate_email'
    );
    expect(findDuplicateAdminConflict(members, 'u2', 'ops@primehousing.co.in', 'update')).toBeNull();
    expect(findDuplicateAdminConflict(members, 'u3', 'editor@primehousing.co.in', 'create')).toBeNull();
  });

  it('rejects duplicate UID on explicit create and rejects duplicate normalized email across different UIDs', async () => {
    await expect(
      upsertAdminRegistryMember({
        uid: 'ops-uid-2',
        email: 'new-ops@primehousing.co.in',
        role: 'admin',
        mode: 'create',
      })
    ).rejects.toThrow(/already exists/i);

    await expect(
      upsertAdminRegistryMember({
        uid: 'new-uid-3',
        email: '  LEAD@PrimeHousing.co.in ',
        role: 'editor',
        mode: 'create',
      })
    ).rejects.toThrow(/Duplicate administrator email/i);

    expect(state.setDocSpy).not.toHaveBeenCalled();

    await upsertAdminRegistryMember({
      uid: 'new-uid-3',
      email: '  Editor@PrimeHousing.co.in ',
      name: 'Catalog Editor',
      role: 'editor',
      active: true,
      mode: 'create',
    });

    expect(state.setDocSpy).toHaveBeenCalledTimes(1);
    expect(state.adminDocs.get('new-uid-3')?.email).toBe('editor@primehousing.co.in');
  });

  it('prevents demoting, deactivating, or removing the only active super_admin or self-deleting', async () => {
    await expect(
      upsertAdminRegistryMember({
        uid: 'super-uid-1',
        email: 'lead@primehousing.co.in',
        role: 'admin',
        active: true,
        mode: 'update',
      })
    ).rejects.toThrow(/only remaining active Super Admin/i);

    await expect(
      upsertAdminRegistryMember({
        uid: 'super-uid-1',
        email: 'lead@primehousing.co.in',
        role: 'super_admin',
        active: false,
        mode: 'update',
      })
    ).rejects.toThrow(/only remaining active Super Admin/i);

    await expect(removeAdminRegistryMember('super-uid-1', 'lead@primehousing.co.in')).rejects.toThrow(
      /currently signed-in administrator/i
    );

    // Sign in as another admin and still guard against removing the only super_admin
    state.mockAuth.currentUser = { uid: 'other-actor' };
    await expect(removeAdminRegistryMember('super-uid-1', 'lead@primehousing.co.in')).rejects.toThrow(
      /only remaining active Super Admin/i
    );

    // Removing a non-super_admin succeeds cleanly
    const removed = await removeAdminRegistryMember('ops-uid-2', 'ops@primehousing.co.in');
    expect(removed).toEqual({ deleted: true, uid: 'ops-uid-2' });
    expect(state.adminDocs.has('ops-uid-2')).toBe(false);
  });

  it('ensures automated rules tests strictly target emulator project demo-prime-housing-test rather than production', () => {
    const fsRulesTest = fs.readFileSync(path.join(ROOT_DIR, 'tests/firestore.rules.test.ts'), 'utf8');
    const stRulesTest = fs.readFileSync(path.join(ROOT_DIR, 'tests/storage.rules.test.ts'), 'utf8');
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8'));

    expect(fsRulesTest).toContain("const PROJECT_ID = 'demo-prime-housing-test'");
    expect(stRulesTest).toContain("const PROJECT_ID = 'demo-prime-housing-test'");
    expect(fsRulesTest).not.toContain('prime-housing-72330');
    expect(stRulesTest).not.toContain('prime-housing-72330');
    expect(pkg.scripts['test:rules']).toContain('--project demo-prime-housing-test');
  });
});
