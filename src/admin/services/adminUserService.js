import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { auth, db } from '../../firebase';
import { formatFirebaseError, toIsoString } from '../../services/firebaseUtils';
import { validateEmail, validateFirebaseUid } from '../../utils/validation';
import { logAdminAction } from './adminLogService';

const USERS_COLLECTION = 'users';
const ADMINS_COLLECTION = 'admins';

export const ADMIN_ROLE_PERMISSIONS = [
  {
    role: 'super_admin',
    label: 'Super Admin',
    badgeTone: 'bg-[#5B105C] text-white',
    description:
      'Full system owner access across all projects, locked layouts, properties, website content, and administrator account registry.',
    permissions: [
      'View & Preview All Projects',
      'Create, Edit & Delete Any Project (including locked)',
      'Publish / Unpublish Projects',
      'Edit Per-Project Permission Locks',
      'Manage Properties, Submissions, Enquiries & Website Content',
      'Add, Update & Remove Admin Registry Access',
    ],
  },
  {
    role: 'admin',
    label: 'Admin',
    badgeTone: 'bg-[#F3EDF7] text-[#5B105C]',
    description:
      'Operational administrator access to manage projects, property listings, enquiries, seller submissions, locations, and site content.',
    permissions: [
      'View & Preview All Projects',
      'Create, Edit, Publish & Delete Unlocked Projects',
      'Configure Project Edit Permissions (non-locked projects)',
      'Upload Project Images, Layout Plans & Brochure PDFs',
      'Manage Properties, Submissions, Enquiries & Locations',
    ],
  },
  {
    role: 'editor',
    label: 'Editor',
    badgeTone: 'bg-[#F7F6FA] text-[#3E3D52] border border-[#D2CEDE]',
    description:
      'Content & marketing manager access for editing project copy, uploading media/documents, and updating listings where enabled.',
    permissions: [
      'View & Preview All Projects',
      'Edit Project Details & Upload Media (when permitted on project)',
      'Publish / Unpublish (only if enabled on project permissions)',
      'Cannot modify Admin Registry or locked Super Admin projects',
    ],
  },
  {
    role: 'support',
    label: 'Support Staff',
    badgeTone: 'bg-amber-50 text-amber-800 border border-amber-200',
    description:
      'Lead-handling & inquiry review access for following up with buyer enquiries and landowner submissions.',
    permissions: [
      'View Project Management List & Enquiries (Read-Only)',
      'Update Buyer Enquiry & Contact Message Follow-up Status',
      'Review Landowner Submissions',
      'Cannot Create, Edit, Publish, or Delete Projects or Properties',
    ],
  },
];

export async function getAllUsersAdmin() {
  try {
    const q = query(collection(db, USERS_COLLECTION), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const data = docSnap.data() || {};
      return {
        uid: docSnap.id,
        email: data.email || '',
        name: data.name || '',
        phone: data.phone || '',
        role: data.role || 'user',
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });
  } catch (error) {
    throw formatFirebaseError(error, 'getAllUsersAdmin', USERS_COLLECTION);
  }
}

export function normalizeAdminEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function normalizeAdminRoleKey(rawRole) {
  const roleRaw = String(rawRole || 'admin').trim().toLowerCase().replace('-', '_');
  return roleRaw === 'super_admin' || roleRaw === 'editor' || roleRaw === 'support'
    ? roleRaw
    : 'admin';
}

export function findDuplicateAdminConflict(existingAdmins, uid, normalizedEmail, mode = 'upsert') {
  const targetUid = String(uid || '').trim();
  const targetEmail = normalizeAdminEmail(normalizedEmail);
  const existingByUid = existingAdmins.find((item) => item.uid === targetUid) || null;

  if (mode === 'create' && existingByUid) {
    return {
      type: 'duplicate_uid',
      conflictingMember: existingByUid,
      message: `An administrator registry record for UID "${targetUid}" already exists (${existingByUid.email || existingByUid.role}). Edit the existing record instead.`,
    };
  }

  const duplicateEmailMember =
    existingAdmins.find(
      (item) => item.uid !== targetUid && normalizeAdminEmail(item.email) === targetEmail && targetEmail !== ''
    ) || null;

  if (duplicateEmailMember) {
    return {
      type: 'duplicate_email',
      conflictingMember: duplicateEmailMember,
      message: `Duplicate administrator email detected: "${targetEmail}" is already registered under UID "${duplicateEmailMember.uid}". Remove or update the existing record instead.`,
    };
  }

  return null;
}

/** @returns {Promise<import('../../types/realEstate').AdminRegistryMember[]>} */
export async function getAllAdminsList() {
  try {
    const snap = await getDocs(collection(db, ADMINS_COLLECTION));
    return snap.docs
      .map((docSnap) => {
        const data = docSnap.data() || {};
        /** @type {import('../../types/realEstate').AdminRoleKey} */
        const role = normalizeAdminRoleKey(data.role);
        return {
          uid: docSnap.id,
          email: data.email || '',
          name: data.name || (data.email ? data.email.split('@')[0] : 'Admin User'),
          role,
          active: data.active !== false,
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  } catch (error) {
    if (error?.code === 'permission-denied') {
      return [];
    }
    throw formatFirebaseError(error, 'getAllAdminsList', ADMINS_COLLECTION);
  }
}

const ALLOWED_ADMIN_ROLES = new Set(['super_admin', 'admin', 'editor', 'support']);

export async function upsertAdminRegistryMember(input) {
  const uidCheck = validateFirebaseUid(input?.uid);
  if (!uidCheck.valid || !uidCheck.normalized) {
    throw new Error('A valid Firebase Auth User UID is required to register an admin.');
  }
  const emailCheck = validateEmail(input?.email, { required: true, label: 'administrator email address' });
  if (!emailCheck.valid || !emailCheck.normalized) {
    throw new Error('A valid administrator email address is required.');
  }
  const uid = uidCheck.normalized;
  const email = normalizeAdminEmail(emailCheck.normalized);
  const name = String(input.name || '').trim().slice(0, 120);
  const role = String(input.role || 'admin').trim().toLowerCase().replace('-', '_');
  const active = input.active !== false;
  const mode = input?.mode === 'create' || input?.mode === 'update' ? input.mode : 'upsert';

  if (!ALLOWED_ADMIN_ROLES.has(role)) {
    throw new Error('Invalid administrator role specified.');
  }

  try {
    const snap = await getDocs(collection(db, ADMINS_COLLECTION));
    const existingAdmins = snap.docs.map((docSnap) => {
      const data = docSnap.data() || {};
      return {
        uid: docSnap.id,
        email: data.email || '',
        name: data.name || '',
        role: normalizeAdminRoleKey(data.role),
        active: data.active !== false,
      };
    });

    const conflict = findDuplicateAdminConflict(existingAdmins, uid, email, mode);
    if (conflict) {
      throw new Error(conflict.message);
    }

    const existingDoc = existingAdmins.find((item) => item.uid === uid) || null;
    if (existingDoc && existingDoc.role === 'super_admin' && existingDoc.active) {
      const wouldLoseSuperAdmin = role !== 'super_admin' || !active;
      const otherActiveSuperAdmins = existingAdmins.filter(
        (item) => item.uid !== uid && item.role === 'super_admin' && item.active
      );
      if (wouldLoseSuperAdmin && otherActiveSuperAdmins.length === 0) {
        throw new Error('Cannot demote or deactivate the only remaining active Super Admin account.');
      }
    }

    const payload = {
      uid,
      email,
      name: name || email.split('@')[0],
      role,
      active,
      updatedAt: serverTimestamp(),
    };
    if (!existingDoc) {
      payload.createdAt = serverTimestamp();
    }

    await setDoc(doc(db, ADMINS_COLLECTION, uid), payload, { merge: true });

    await logAdminAction({
      action: 'UPSERT_ADMIN_REGISTRY',
      target: ADMINS_COLLECTION,
      targetId: uid,
      details: { summary: `${email} (${role})` },
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('already exists') ||
        error.message.includes('Duplicate administrator email') ||
        error.message.includes('only remaining active Super Admin'))
    ) {
      throw error;
    }
    throw formatFirebaseError(error, 'upsertAdminRegistryMember', ADMINS_COLLECTION);
  }
}

export async function removeAdminRegistryMember(uid, email = '') {
  const uidCheck = validateFirebaseUid(uid);
  if (!uidCheck.valid || !uidCheck.normalized) {
    throw new Error('A valid administrator UID is required.');
  }
  const cleanUid = uidCheck.normalized;

  if (auth.currentUser?.uid && auth.currentUser.uid === cleanUid) {
    throw new Error('You cannot remove your own currently signed-in administrator account.');
  }

  try {
    const snap = await getDocs(collection(db, ADMINS_COLLECTION));
    const existingAdmins = snap.docs.map((docSnap) => {
      const data = docSnap.data() || {};
      return {
        uid: docSnap.id,
        role: normalizeAdminRoleKey(data.role),
        active: data.active !== false,
      };
    });
    const targetDoc = existingAdmins.find((item) => item.uid === cleanUid);
    if (targetDoc && targetDoc.role === 'super_admin' && targetDoc.active) {
      const otherActiveSuperAdmins = existingAdmins.filter(
        (item) => item.uid !== cleanUid && item.role === 'super_admin' && item.active
      );
      if (otherActiveSuperAdmins.length === 0) {
        throw new Error('Cannot remove the only remaining active Super Admin account.');
      }
    }

    await deleteDoc(doc(db, ADMINS_COLLECTION, cleanUid));
    await logAdminAction({
      action: 'REMOVE_ADMIN_REGISTRY',
      target: ADMINS_COLLECTION,
      targetId: cleanUid,
      details: { summary: `Removed ${email || cleanUid} from admins registry` },
    });
    return { deleted: true, uid: cleanUid };
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('only remaining active Super Admin') ||
        error.message.includes('currently signed-in administrator'))
    ) {
      throw error;
    }
    throw formatFirebaseError(error, 'removeAdminRegistryMember', ADMINS_COLLECTION);
  }
}
