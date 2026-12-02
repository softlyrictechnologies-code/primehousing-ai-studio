import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Check, Lock, Pencil, Plus, ShieldCheck, Trash2, UserCheck, Users, X } from 'lucide-react';
import { auth } from '../firebase';
import type { AdminRegistryMember, AdminRoleKey, Project } from '../types/realEstate';
import {
  ADMIN_ROLE_PERMISSIONS,
  findDuplicateAdminConflict,
  getAllAdminsList,
  normalizeAdminEmail,
  removeAdminRegistryMember,
  upsertAdminRegistryMember,
} from '../admin/services/adminUserService';
import { normalizeProjectEditPermissions } from '../services/projectService';
import { ALLOWED_ADMIN_ROLES } from '../admin/utils/adminAuthVerification';
import {
  focusFirstInvalidField,
  validateEmail,
  validateEnum,
  validateFirebaseUid,
  validateTextLength,
} from '../utils/validation';

interface AdminPermissionsOverviewModalProps {
  open: boolean;
  projects: Project[];
  currentAdminEmail: string;
  currentAdminName: string;
  currentAdminRole: string | null;
  onEditProjectPermission: (project: Project) => void;
  onClose: () => void;
}

type OverviewTab = 'roles' | 'projects' | 'admins';

export function AdminPermissionsOverviewModal({
  open,
  projects,
  currentAdminEmail,
  currentAdminName,
  currentAdminRole,
  onEditProjectPermission,
  onClose,
}: AdminPermissionsOverviewModalProps) {
  const [tab, setTab] = useState<OverviewTab>('roles');
  const [admins, setAdmins] = useState<AdminRegistryMember[]>([]);
  const [loadingAdmins, setLoadingAdmins] = useState(false);
  const [registryError, setRegistryError] = useState('');
  const [registryNotice, setRegistryNotice] = useState('');

  const [newUid, setNewUid] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<AdminRoleKey>('admin');
  const [editingUid, setEditingUid] = useState<string | null>(null);
  const [confirmRemoveMember, setConfirmRemoveMember] = useState<AdminRegistryMember | null>(null);
  const [removingUid, setRemovingUid] = useState<string | null>(null);
  const [savingMember, setSavingMember] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<'uid' | 'email' | 'name' | 'role', string>>
  >({});

  const submitLockRef = useRef(false);
  const uidRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const roleRef = useRef<HTMLSelectElement>(null);

  const isSuperAdmin =
    String(currentAdminRole || '').toLowerCase().replace('-', '_') === 'super_admin';
  const currentAdminUid = auth.currentUser?.uid || '';
  const activeSuperAdminCount = admins.filter(
    (m) => m.role === 'super_admin' && m.active
  ).length;

  const loadAdmins = useCallback(async () => {
    setLoadingAdmins(true);
    setRegistryError('');
    try {
      const list = await getAllAdminsList();
      setAdmins(list);
    } catch (err) {
      setRegistryError(
        err instanceof Error ? err.message : 'Unable to load admin registry from Firestore.'
      );
    } finally {
      setLoadingAdmins(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      loadAdmins();
      setRegistryNotice('');
      setRegistryError('');
      setFieldErrors({});
      setEditingUid(null);
      setConfirmRemoveMember(null);
      submitLockRef.current = false;
    }
  }, [open, loadAdmins]);

  if (!open) return null;

  const resetMemberForm = () => {
    setEditingUid(null);
    setNewUid('');
    setNewEmail('');
    setNewName('');
    setNewRole('admin');
    setFieldErrors({});
  };

  const handleStartEditMember = (member: AdminRegistryMember) => {
    setRegistryError('');
    setRegistryNotice('');
    setFieldErrors({});
    setConfirmRemoveMember(null);
    setEditingUid(member.uid);
    setNewUid(member.uid);
    setNewEmail(member.email);
    setNewName(member.name);
    setNewRole(member.role);
  };

  const validateMemberField = (field: 'uid' | 'email' | 'name' | 'role'): string | undefined => {
    if (field === 'uid') {
      const res = validateFirebaseUid(newUid);
      if (!res.valid) return res.error;
      if (!editingUid && res.normalized) {
        const dupUid = admins.find((m) => m.uid === res.normalized);
        if (dupUid) {
          return `UID "${res.normalized}" is already registered. Use Edit on that row instead.`;
        }
      }
      return undefined;
    }
    if (field === 'email') {
      const res = validateEmail(newEmail, { required: true, label: 'staff email' });
      if (!res.valid) return res.error;
      const targetUid = editingUid || newUid.trim();
      const normEmail = normalizeAdminEmail(res.normalized);
      const dupEmail = admins.find(
        (m) => m.uid !== targetUid && normalizeAdminEmail(m.email) === normEmail
      );
      if (dupEmail) {
        return `Email "${normEmail}" is already registered under UID "${dupEmail.uid}".`;
      }
      return undefined;
    }
    if (field === 'name') {
      const res = validateTextLength(newName, 'Full name', { required: false, min: 2, max: 120 });
      return res.valid ? undefined : res.error;
    }
    const res = validateEnum(newRole, ALLOWED_ADMIN_ROLES, 'role');
    return res.valid ? undefined : res.error;
  };

  const handleFieldBlur = (field: 'uid' | 'email' | 'name' | 'role') => {
    const err = validateMemberField(field);
    setFieldErrors((prev) => ({ ...prev, [field]: err }));
  };

  const clearFieldError = (field: 'uid' | 'email' | 'name' | 'role') => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSaveAdminMember = async (e: FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin || savingMember || submitLockRef.current) return;
    setRegistryError('');
    setRegistryNotice('');

    const nextErrors: Partial<Record<'uid' | 'email' | 'name' | 'role', string>> = {};
    (['uid', 'email', 'name', 'role'] as const).forEach((field) => {
      const err = validateMemberField(field);
      if (err) nextErrors[field] = err;
    });

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setRegistryError('Please fix the highlighted administrator registry fields.');
      focusFirstInvalidField(['uid', 'email', 'name', 'role'], nextErrors, {
        uid: uidRef.current,
        email: emailRef.current,
        name: nameRef.current,
        role: roleRef.current,
      });
      return;
    }

    const mode = editingUid ? 'update' : 'create';
    const conflict = findDuplicateAdminConflict(
      admins,
      newUid.trim(),
      normalizeAdminEmail(newEmail),
      mode
    );
    if (conflict) {
      setRegistryError(conflict.message);
      return;
    }

    submitLockRef.current = true;
    setSavingMember(true);
    try {
      const normalizedEmail = normalizeAdminEmail(newEmail);
      await upsertAdminRegistryMember({
        uid: newUid.trim(),
        email: normalizedEmail,
        name: newName.trim(),
        role: newRole,
        active: true,
        mode,
      });
      setRegistryNotice(
        `${editingUid ? 'Updated' : 'Added'} administrator access for ${normalizedEmail} (${newRole}).`
      );
      resetMemberForm();
      await loadAdmins();
    } catch (err) {
      setRegistryError(err instanceof Error ? err.message : 'Unable to save admin entry.');
    } finally {
      submitLockRef.current = false;
      setSavingMember(false);
    }
  };

  const handleConfirmRemoveAdmin = async () => {
    if (!isSuperAdmin || !confirmRemoveMember || removingUid) return;
    setRegistryError('');
    setRegistryNotice('');
    setRemovingUid(confirmRemoveMember.uid);
    try {
      await removeAdminRegistryMember(confirmRemoveMember.uid, confirmRemoveMember.email);
      setRegistryNotice(
        `Removed ${confirmRemoveMember.email || confirmRemoveMember.uid} from admins registry.`
      );
      if (editingUid === confirmRemoveMember.uid) {
        resetMemberForm();
      }
      setConfirmRemoveMember(null);
      await loadAdmins();
    } catch (err) {
      setRegistryError(err instanceof Error ? err.message : 'Unable to remove admin entry.');
    } finally {
      setRemovingUid(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-[#071A40]/60" onClick={onClose} />
      <div className="relative bg-white border border-[#E7E0D8] rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl z-10">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E7E0D8] flex items-center justify-between gap-4 sticky top-0 bg-white z-10">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-[#EBF7F5] text-[#0F766E]">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#1F2937]">
                Admin Access &amp; Project Edit Permissions List
              </h2>
              <p className="text-xs text-[#4B5563]">
                Signed in as <strong className="text-[#1F2937]">{currentAdminName}</strong> (
                {currentAdminEmail}) · Role:{' '}
                <span className="font-semibold text-[#0C2D6B] uppercase">
                  {String(currentAdminRole || 'admin').replace('_', ' ')}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close permissions list"
            className="p-1.5 rounded-lg text-[#4B5563] hover:bg-[#FFF8F1]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-Navigation Tabs */}
        <div className="px-6 pt-3 border-b border-[#E7E0D8] flex flex-wrap gap-2 bg-[#FFF8F1]">
          {(
            [
              { key: 'roles', label: '1. Admin Roles & Permissions Matrix' },
              { key: 'projects', label: `2. Project Edit Permissions (${projects.length})` },
              { key: 'admins', label: `3. Registered Admins (${admins.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`px-3.5 py-2 text-xs font-medium rounded-t-lg border-b-2 transition-colors ${
                tab === item.key
                  ? 'border-[#0C2D6B] text-[#0C2D6B] bg-white'
                  : 'border-transparent text-[#4B5563] hover:text-[#1F2937]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="p-6 space-y-5">
          {tab === 'roles' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#FFF8F1] border border-[#E7E0D8] text-xs text-[#374151] leading-relaxed">
                <p className="font-semibold text-[#1F2937] mb-1">
                  How Admin Login &amp; Roles Work (Firebase Authentication)
                </p>
                <p>
                  Administrator accounts are managed in Firebase Authentication (Project:{' '}
                  <span className="font-mono text-[#0F766E]">prime-housing-72330</span>) and verified
                  via custom token claims or the Firestore <span className="font-mono">admins/{'{uid}'}</span>{' '}
                  collection. No passwords are stored in website source code.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {ADMIN_ROLE_PERMISSIONS.map((roleItem) => {
                  const isCurrent =
                    String(currentAdminRole || '').toLowerCase().replace('-', '_') === roleItem.role;
                  return (
                    <div
                      key={roleItem.role}
                      className={`p-4 rounded-xl border ${
                        isCurrent
                          ? 'border-[#0C2D6B] bg-[#EEF3FA]/50'
                          : 'border-[#E7E0D8] bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold ${roleItem.badgeTone}`}
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>{roleItem.label}</span>
                        </span>
                        {isCurrent && (
                          <span className="text-[11px] font-semibold text-[#0C2D6B]">
                            Your Current Role
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#4B5563] mb-3 leading-relaxed">
                        {roleItem.description}
                      </p>
                      <ul className="space-y-1.5">
                        {roleItem.permissions.map((perm) => (
                          <li key={perm} className="flex items-start gap-2 text-xs text-[#1F2937]">
                            <Check className="w-3.5 h-3.5 text-[#0F766E] shrink-0 mt-0.5" />
                            <span>{perm}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'projects' && (
            <div className="space-y-4">
              <p className="text-xs text-[#4B5563]">
                Review and edit per-project permission policies across your Project Management list.
              </p>

              <div className="border border-[#E7E0D8] rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FFF8F1] text-[#4B5563] border-b border-[#E7E0D8]">
                      <tr>
                        <th className="px-4 py-3 font-medium">Project</th>
                        <th className="px-4 py-3 font-medium">Access Policy</th>
                        <th className="px-4 py-3 font-medium">Allowed Roles</th>
                        <th className="px-4 py-3 font-medium">Edit Options</th>
                        <th className="px-4 py-3 font-medium text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7E0D8]">
                      {projects.map((proj) => {
                        const perms = normalizeProjectEditPermissions(proj.editPermissions);
                        const modeLabel =
                          perms.accessMode === 'super_admin_only'
                            ? 'Super Admin Only (Locked)'
                            : perms.accessMode === 'custom_roles'
                              ? 'Custom Roles'
                              : 'All Admins & Editors';
                        return (
                          <tr key={proj.id} className="hover:bg-[#FFF8F1]/60">
                            <td className="px-4 py-3">
                              <p className="font-semibold text-[#1F2937]">{proj.name}</p>
                              <p className="text-[11px] font-mono text-[#4B5563]">
                                /projects/{proj.slug}
                              </p>
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium ${
                                  perms.accessMode === 'super_admin_only'
                                    ? 'bg-amber-50 text-amber-800'
                                    : 'bg-[#EBF7F5] text-[#0F766E]'
                                }`}
                              >
                                {perms.accessMode === 'super_admin_only' && (
                                  <Lock className="w-3 h-3" />
                                )}
                                <span>{modeLabel}</span>
                              </span>
                            </td>
                            <td className="px-4 py-3 text-[#374151]">
                              {perms.allowedRoles
                                .map((r) => r.replace('_', ' ').toUpperCase())
                                .join(', ')}
                            </td>
                            <td className="px-4 py-3 text-[11px] text-[#4B5563]">
                              {[
                                perms.allowContentEdit && 'Edit',
                                perms.allowMediaUpload && 'Media',
                                perms.allowPublishToggle && 'Publish',
                                perms.allowDelete && 'Delete',
                              ]
                                .filter(Boolean)
                                .join(' · ') || 'Super Admin Only'}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onEditProjectPermission(proj);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#0C2D6B] bg-[#EEF3FA] hover:bg-[#DCE6F5] rounded-md"
                              >
                                <ShieldCheck className="w-3.5 h-3.5" />
                                <span>Edit Permission</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'admins' && (
            <div className="space-y-4">
              {registryError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {registryError}
                </div>
              )}
              {registryNotice && (
                <div className="p-3 rounded-lg bg-[#EBF7F5] border border-[#0F766E]/25 text-xs text-[#0F766E]">
                  {registryNotice}
                </div>
              )}

              <div className="border border-[#E7E0D8] rounded-xl overflow-hidden">
                <div className="px-4 py-3 bg-[#FFF8F1] border-b border-[#E7E0D8] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#0F766E]" />
                    <span className="text-xs font-semibold text-[#1F2937]">
                      Firestore Admin Registry (`admins` collection)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={loadAdmins}
                    className="text-xs font-medium text-[#0F766E] hover:underline"
                  >
                    Refresh List
                  </button>
                </div>

                {loadingAdmins ? (
                  <div className="p-6 text-center text-xs text-[#4B5563]">
                    Loading registered admin accounts...
                  </div>
                ) : admins.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#4B5563]">
                    No entries returned from `admins` collection (accounts authenticated via Firebase Auth Custom Claims will still have admin access).
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#FFF8F1] text-[#4B5563] border-b border-[#E7E0D8]">
                        <tr>
                          <th className="px-4 py-2.5 font-medium">Name / Email</th>
                          <th className="px-4 py-2.5 font-medium">Firebase UID</th>
                          <th className="px-4 py-2.5 font-medium">Role</th>
                          <th className="px-4 py-2.5 font-medium">Status</th>
                          {isSuperAdmin && (
                            <th className="px-4 py-2.5 font-medium text-right">Actions</th>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E7E0D8]">
                        {admins.map((member) => {
                          const isSelf = Boolean(currentAdminUid && member.uid === currentAdminUid);
                          const isOnlyActiveSuperAdmin =
                            member.role === 'super_admin' &&
                            member.active &&
                            activeSuperAdminCount <= 1;
                          return (
                            <tr key={member.uid}>
                              <td className="px-4 py-2.5">
                                <p className="font-medium text-[#1F2937]">{member.name}</p>
                                <p className="text-[11px] text-[#4B5563]">{member.email || '—'}</p>
                              </td>
                              <td className="px-4 py-2.5 font-mono text-[11px] text-[#4B5563]">
                                {member.uid}
                              </td>
                              <td className="px-4 py-2.5 uppercase font-semibold text-[#0C2D6B]">
                                {member.role.replace('_', ' ')}
                              </td>
                              <td className="px-4 py-2.5 text-[#374151]">
                                {member.active ? 'Active' : 'Inactive'}
                              </td>
                              {isSuperAdmin && (
                                <td className="px-4 py-2.5 text-right whitespace-nowrap space-x-1">
                                  <button
                                    type="button"
                                    onClick={() => handleStartEditMember(member)}
                                    aria-label={`Edit ${member.email || member.uid}`}
                                    className="p-1.5 text-[#4B5563] hover:text-[#0C2D6B] hover:bg-[#EEF3FA] rounded"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isSelf || isOnlyActiveSuperAdmin}
                                    onClick={() => setConfirmRemoveMember(member)}
                                    aria-label={`Remove ${member.email || member.uid}`}
                                    title={
                                      isSelf
                                        ? 'You cannot remove your own signed-in account'
                                        : isOnlyActiveSuperAdmin
                                          ? 'Cannot remove the only active Super Admin'
                                          : 'Remove from admins registry'
                                    }
                                    className="p-1.5 text-[#4B5563] hover:text-red-700 hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed rounded"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              )}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {confirmRemoveMember && isSuperAdmin && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  <div className="text-xs text-red-900">
                    <p className="font-semibold">
                      Confirm removal from Firestore `admins` registry?
                    </p>
                    <p className="text-[11px] text-red-700 mt-0.5">
                      Target: <strong>{confirmRemoveMember.email || confirmRemoveMember.name}</strong> (UID:{' '}
                      <span className="font-mono">{confirmRemoveMember.uid}</span>). Note: remove any matching Firebase Auth account in Firebase Console as well.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setConfirmRemoveMember(null)}
                      disabled={Boolean(removingUid)}
                      className="px-3 py-1.5 text-xs font-medium text-[#374151] bg-white border border-[#D1C9BF] rounded-lg hover:bg-[#FFF8F1]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmRemoveAdmin}
                      disabled={Boolean(removingUid)}
                      className="px-3 py-1.5 text-xs font-medium text-white bg-red-600 hover:bg-red-700 disabled:opacity-60 rounded-lg"
                    >
                      {removingUid ? 'Removing...' : 'Confirm Remove'}
                    </button>
                  </div>
                </div>
              )}

              {/* Add / Update Admin Registry Member (Super Admin Only per firestore.rules) */}
              <div className="p-4 rounded-xl border border-[#E7E0D8] bg-[#FFF8F1] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-[#1F2937]">
                    {editingUid
                      ? `Edit Admin Registry Role (${editingUid})`
                      : 'Add Staff Admin Registry Member'}
                  </h3>
                  <div className="flex items-center gap-3">
                    {editingUid && (
                      <button
                        type="button"
                        onClick={resetMemberForm}
                        className="text-[11px] font-medium text-[#0F766E] hover:underline"
                      >
                        Cancel Edit
                      </button>
                    )}
                    {!isSuperAdmin && (
                      <span className="text-[11px] font-medium text-amber-700">
                        Super Admin permission required to modify registry
                      </span>
                    )}
                  </div>
                </div>

                <form
                  onSubmit={handleSaveAdminMember}
                  noValidate
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-start"
                >
                  <div>
                    <input
                      ref={uidRef}
                      type="text"
                      maxLength={128}
                      value={newUid}
                      disabled={!isSuperAdmin || Boolean(editingUid)}
                      onChange={(e) => {
                        setNewUid(e.target.value);
                        clearFieldError('uid');
                      }}
                      onBlur={() => handleFieldBlur('uid')}
                      placeholder="Firebase Auth UID"
                      aria-label="Firebase Auth UID"
                      aria-invalid={Boolean(fieldErrors.uid)}
                      aria-describedby={fieldErrors.uid ? 'admin-reg-uid-error' : undefined}
                      className={`w-full px-3 py-2 text-xs bg-white border rounded-lg focus:outline-none disabled:opacity-60 ${
                        fieldErrors.uid
                          ? 'border-red-500 focus:border-red-600'
                          : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                      }`}
                    />
                    {fieldErrors.uid && (
                      <p id="admin-reg-uid-error" className="mt-1 text-[11px] text-red-600">
                        {fieldErrors.uid}
                      </p>
                    )}
                  </div>
                  <div>
                    <input
                      ref={emailRef}
                      type="email"
                      inputMode="email"
                      maxLength={254}
                      value={newEmail}
                      disabled={!isSuperAdmin}
                      onChange={(e) => {
                        setNewEmail(e.target.value);
                        clearFieldError('email');
                      }}
                      onBlur={() => handleFieldBlur('email')}
                      placeholder="Staff Email"
                      aria-label="Staff Email"
                      aria-invalid={Boolean(fieldErrors.email)}
                      aria-describedby={fieldErrors.email ? 'admin-reg-email-error' : undefined}
                      className={`w-full px-3 py-2 text-xs bg-white border rounded-lg focus:outline-none disabled:opacity-60 ${
                        fieldErrors.email
                          ? 'border-red-500 focus:border-red-600'
                          : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                      }`}
                    />
                    {fieldErrors.email && (
                      <p id="admin-reg-email-error" className="mt-1 text-[11px] text-red-600">
                        {fieldErrors.email}
                      </p>
                    )}
                  </div>
                  <div>
                    <input
                      ref={nameRef}
                      type="text"
                      maxLength={120}
                      value={newName}
                      disabled={!isSuperAdmin}
                      onChange={(e) => {
                        setNewName(e.target.value);
                        clearFieldError('name');
                      }}
                      onBlur={() => handleFieldBlur('name')}
                      placeholder="Full Name"
                      aria-label="Full Name"
                      aria-invalid={Boolean(fieldErrors.name)}
                      aria-describedby={fieldErrors.name ? 'admin-reg-name-error' : undefined}
                      className={`w-full px-3 py-2 text-xs bg-white border rounded-lg focus:outline-none disabled:opacity-60 ${
                        fieldErrors.name
                          ? 'border-red-500 focus:border-red-600'
                          : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                      }`}
                    />
                    {fieldErrors.name && (
                      <p id="admin-reg-name-error" className="mt-1 text-[11px] text-red-600">
                        {fieldErrors.name}
                      </p>
                    )}
                  </div>
                  <div>
                    <div className="flex gap-2">
                      <select
                        ref={roleRef}
                        value={newRole}
                        disabled={!isSuperAdmin}
                        onChange={(e) => {
                          setNewRole(e.target.value as AdminRoleKey);
                          clearFieldError('role');
                        }}
                        aria-label="Administrator Role"
                        aria-invalid={Boolean(fieldErrors.role)}
                        className="flex-1 px-3 py-2 text-xs bg-white border border-[#D1C9BF] rounded-lg focus:outline-none focus:border-[#0C2D6B] disabled:opacity-60"
                      >
                        <option value="admin">Admin</option>
                        <option value="editor">Editor</option>
                        <option value="support">Support</option>
                        <option value="super_admin">Super Admin</option>
                      </select>
                      <button
                        type="submit"
                        disabled={!isSuperAdmin || savingMember}
                        className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-white bg-[#0C2D6B] hover:bg-[#092252] disabled:opacity-50 rounded-lg shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{savingMember ? 'Saving...' : 'Save'}</span>
                      </button>
                    </div>
                    {fieldErrors.role && (
                      <p className="mt-1 text-[11px] text-red-600">{fieldErrors.role}</p>
                    )}
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
