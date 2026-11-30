#!/usr/bin/env node
/**
 * Safe inspection, reference check, backup export, and approved cleanup script
 * for Firebase project `prime-housing-72330`.
 *
 * Defaults to strict READ-ONLY `--dry-run`.
 * Requires authorized credentials via either:
 *   - GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json
 *   - Or an active `gcloud auth application-default print-access-token` session
 *
 * Usage:
 *   node scripts/firebase-cleanup-audit.mjs --dry-run
 *   node scripts/firebase-cleanup-audit.mjs --execute --approved-file=backups/approved-deletions.json
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';

const PROJECT_ID = 'prime-housing-72330';
const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;
const IDENTITY_TOOLKIT_BASE = `https://identitytoolkit.googleapis.com/v1/projects/${PROJECT_ID}`;

const COLLECTIONS = [
  'admins',
  'users',
  'adminLogs',
  'properties',
  'projects',
  'locations',
  'insights',
  'inquiries',
  'contactMessages',
  'sellerSubmissions',
  'websiteContent',
  'siteSettings',
];

const TEST_TEXT_PATTERNS = [
  /^\[TEST\]/i,
  /\b(dummy|qa[-_\s]?test|temp[-_\s]?admin|smoke[-_\s]?test)\b/i,
  /^sample-(property|insight|project)/i,
  /^demo-/i,
];

function decodeFirestoreValue(val) {
  if (!val || typeof val !== 'object') return null;
  if ('stringValue' in val) return val.stringValue;
  if ('booleanValue' in val) return val.booleanValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('timestampValue' in val) return val.timestampValue;
  if ('nullValue' in val) return null;
  if ('arrayValue' in val) return (val.arrayValue.values || []).map(decodeFirestoreValue);
  if ('mapValue' in val) {
    const out = {};
    for (const [k, v] of Object.entries(val.mapValue.fields || {})) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  return null;
}

function decodeDoc(doc) {
  const fields = doc.fields || {};
  const data = {};
  for (const [k, v] of Object.entries(fields)) {
    data[k] = decodeFirestoreValue(v);
  }
  return {
    id: doc.name.split('/').pop(),
    path: doc.name.split('/documents/')[1],
    data,
  };
}

function base64Url(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

async function getAccessToken() {
  const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (keyPath && fs.existsSync(keyPath)) {
    const key = JSON.parse(fs.readFileSync(keyPath, 'utf8'));
    const now = Math.floor(Date.now() / 1000);
    const header = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
    const payload = base64Url(
      JSON.stringify({
        iss: key.client_email,
        scope: 'https://www.googleapis.com/auth/cloud-platform https://www.googleapis.com/auth/firebase',
        aud: 'https://oauth2.googleapis.com/token',
        iat: now,
        exp: now + 3600,
      })
    );
    const signer = crypto.createSign('RSA-SHA256');
    signer.update(`${header}.${payload}`);
    const sig = signer.sign(key.private_key, 'base64url');
    const jwt = `${header}.${payload}.${sig}`;
    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion: jwt,
      }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(`OAuth token exchange failed: ${JSON.stringify(json)}`);
    return json.access_token;
  }

  try {
    const token = execSync('gcloud auth application-default print-access-token', {
      stdio: ['ignore', 'pipe', 'pipe'],
      encoding: 'utf8',
    }).trim();
    if (token) return token;
  } catch {
    // Fall through
  }

  throw new Error(
    'No authorized admin credentials found. Set GOOGLE_APPLICATION_CREDENTIALS or run `gcloud auth application-default login` with roles/datastore.user + roles/firebaseauth.admin on prime-housing-72330.'
  );
}

async function listCollectionDocs(collectionId, token) {
  const docs = [];
  let pageToken = '';
  do {
    const url = `${FIRESTORE_BASE}/${collectionId}?pageSize=300${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(`Firestore list "${collectionId}" failed (${res.status}): ${json.error?.message || res.statusText}`);
    }
    for (const raw of json.documents || []) {
      docs.push(decodeDoc(raw));
    }
    pageToken = json.nextPageToken || '';
  } while (pageToken);
  return docs;
}

async function listAuthUsers(token) {
  const users = [];
  let nextPageToken = '';
  do {
    const res = await fetch(`${IDENTITY_TOOLKIT_BASE}/accounts:batchGet?maxResults=500${nextPageToken ? `&nextPageToken=${encodeURIComponent(nextPageToken)}` : ''}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(`Firebase Auth user list failed (${res.status}): ${json.error?.message || res.statusText}`);
    }
    for (const u of json.users || []) {
      users.push({
        uid: u.localId,
        email: u.email || '',
        displayName: u.displayName || '',
        disabled: Boolean(u.disabled),
        customAttributes: u.customAttributes ? JSON.parse(u.customAttributes) : {},
        lastLoginAt: u.lastLoginAt || '',
        createdAt: u.createdAt || '',
      });
    }
    nextPageToken = json.nextPageToken || '';
  } while (nextPageToken);
  return users;
}

function isConfirmedTestString(value) {
  const str = String(value || '').trim();
  return TEST_TEXT_PATTERNS.some((rx) => rx.test(str));
}

function findAuditCandidates(snapshot) {
  const authUsers = snapshot.authUsers;
  const admins = snapshot.collections.admins || [];
  const logs = snapshot.collections.adminLogs || [];

  const referencedUidsInLogs = new Set(
    logs.flatMap((l) => [l.data.adminUid, l.data.userId].filter(Boolean))
  );

  // Duplicate normalized emails across admins/{uid}
  const adminsByEmail = new Map();
  for (const a of admins) {
    const norm = String(a.data.email || '').trim().toLowerCase();
    if (!norm) continue;
    const list = adminsByEmail.get(norm) || [];
    list.push(a);
    adminsByEmail.set(norm, list);
  }

  const duplicateAdminCandidates = [];
  for (const [email, group] of adminsByEmail.entries()) {
    if (group.length > 1) {
      duplicateAdminCandidates.push({
        email,
        entries: group.map((g) => ({
          docId: g.id,
          uid: g.data.uid || g.id,
          role: g.data.role || 'admin',
          active: g.data.active !== false,
          hasAuthUser: authUsers.some((u) => u.uid === g.id),
          referencedInAdminLogs: referencedUidsInLogs.has(g.id),
        })),
      });
    }
  }

  const testRecordCandidates = [];
  for (const [col, docs] of Object.entries(snapshot.collections)) {
    for (const doc of docs) {
      const candidateStrings = [
        doc.id,
        doc.data.title,
        doc.data.name,
        doc.data.sellerName,
        doc.data.message,
        doc.data.email,
        doc.data.sellerEmail,
      ];
      if (candidateStrings.some(isConfirmedTestString)) {
        testRecordCandidates.push({
          collection: col,
          docId: doc.id,
          uid: doc.data.uid || doc.data.sellerId || doc.data.adminUid || '',
          reason: `Matched explicit test/sample naming pattern (${doc.data.title || doc.data.name || doc.data.sellerName || doc.id})`,
          referencedInAdminLogs: col === 'admins' ? referencedUidsInLogs.has(doc.id) : false,
        });
      }
    }
  }

  const testAuthCandidates = authUsers
    .filter((u) => isConfirmedTestString(u.email) || isConfirmedTestString(u.displayName))
    .map((u) => ({
      uid: u.uid,
      email: u.email,
      displayName: u.displayName,
      customAttributes: u.customAttributes,
      hasAdminDoc: admins.some((a) => a.id === u.uid),
      referencedInAdminLogs: referencedUidsInLogs.has(u.uid),
    }));

  return { duplicateAdminCandidates, testRecordCandidates, testAuthCandidates };
}

async function main() {
  const args = process.argv.slice(2);
  const executeMode = args.includes('--execute');
  const approvedFlag = args.find((a) => a.startsWith('--approved-file='));
  const token = await getAccessToken();

  const authUsers = await listAuthUsers(token);
  const collections = {};
  for (const col of COLLECTIONS) {
    collections[col] = await listCollectionDocs(col, token);
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupDir = path.resolve(process.cwd(), 'backups');
  fs.mkdirSync(backupDir, { recursive: true });
  const backupPath = path.join(backupDir, `prime-housing-72330-backup-${timestamp}.json`);
  const snapshot = { exportedAt: new Date().toISOString(), projectId: PROJECT_ID, authUsers, collections };
  fs.writeFileSync(backupPath, JSON.stringify(snapshot, null, 2));

  const findings = findAuditCandidates(snapshot);
  console.log(`Backup written to: ${backupPath}`);
  console.log(`Total Auth users: ${authUsers.length}`);
  console.log(`Total admins docs: ${collections.admins.length}`);
  console.log('Findings:', JSON.stringify(findings, null, 2));

  if (!executeMode) {
    console.log('Dry-run complete. No records were modified or deleted.');
    return;
  }

  if (!approvedFlag) {
    throw new Error('Refusing --execute without --approved-file=<path-to-approved-json>.');
  }

  const approvedPath = path.resolve(process.cwd(), approvedFlag.split('=')[1]);
  const approved = JSON.parse(fs.readFileSync(approvedPath, 'utf8'));

  // Never allow deleting the last active super_admin
  const activeSuperAdmins = collections.admins.filter(
    (a) => String(a.data.role || '').toLowerCase() === 'super_admin' && a.data.active !== false
  );
  const approvedAdminDeletes = new Set(
    (approved.firestoreDeletes || [])
      .filter((d) => d.collection === 'admins')
      .map((d) => d.docId)
  );
  const remainingSuperAdmins = activeSuperAdmins.filter((a) => !approvedAdminDeletes.has(a.id));
  if (activeSuperAdmins.length > 0 && remainingSuperAdmins.length === 0) {
    throw new Error('Safety abort: approved list would delete every active super_admin account.');
  }

  for (const item of approved.firestoreDeletes || []) {
    const res = await fetch(`${FIRESTORE_BASE}/${item.collection}/${item.docId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      throw new Error(`Failed deleting ${item.collection}/${item.docId}: ${res.status} ${await res.text()}`);
    }
    console.log(`Deleted Firestore doc: ${item.collection}/${item.docId}`);
  }

  for (const uid of approved.authDeletes || []) {
    const res = await fetch(`${IDENTITY_TOOLKIT_BASE}/accounts:delete`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ localId: uid }),
    });
    if (!res.ok) {
      throw new Error(`Failed deleting Auth user ${uid}: ${res.status} ${await res.text()}`);
    }
    console.log(`Deleted Auth user: ${uid}`);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
