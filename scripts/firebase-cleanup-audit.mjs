#!/usr/bin/env node
/**
 * Safe inspection, multi-collection duplicate detection, cross-reference check,
 * backup export, and approved cleanup script for Firebase project `prime-housing-72330`.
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

const NAMED_TEST_CANDIDATES = {
  'properties/demo-ecr-azure': 'Named demo property candidate (demo-ecr-azure)',
  'properties/sample-property-1': 'Named sample property candidate (sample-property-1)',
  'insights/sample-insight-1': 'Named sample insight candidate (sample-insight-1)',
  'inquiries/YnfvOZUz38kDPu8fWwf6': 'Previously flagged candidate enquiry (YnfvOZUz38kDPu8fWwf6)',
  'contactMessages/fnJvaedCip4X8ySYWhoW': 'Previously flagged candidate contact message (fnJvaedCip4X8ySYWhoW)',
  'sellerSubmissions/zRF7dKBRSRyXtCWVGSbF': 'Previously flagged candidate seller submission (zRF7dKBRSRyXtCWVGSbF)',
};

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

function normalizeText(v) {
  return String(v ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function normalizeSlug(v) {
  return String(v ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function normalizePhone(v) {
  const digits = String(v ?? '').replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

function toMs(val) {
  if (!val) return 0;
  const ms = Date.parse(String(val));
  return Number.isFinite(ms) ? ms : 0;
}

function groupByKey(items, keyFn) {
  const map = new Map();
  for (const item of items) {
    const key = keyFn(item);
    if (!key) continue;
    const list = map.get(key) || [];
    list.push(item);
    map.set(key, list);
  }
  return map;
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

function extractAssets(col, data) {
  const out = new Set();
  const push = (v) => {
    if (typeof v === 'string' && v.trim()) out.add(v.trim());
    else if (v && typeof v === 'object') {
      if (v.storagePath) out.add(String(v.storagePath).trim());
      else if (v.url) out.add(String(v.url).trim());
    }
  };
  if (col === 'properties' || col === 'sellerSubmissions') {
    (data.storagePaths || []).forEach(push);
    (data.images || []).forEach(push);
    (data.imageUrls || []).forEach(push);
    push(data.image);
  } else if (col === 'projects') {
    const p = data.projectData || data;
    push(p.images?.heroImage);
    push(p.images?.entranceImage);
    push(p.images?.siteImage1);
    push(p.images?.siteImage2);
    (p.images?.gallery || []).forEach(push);
    push(p.routeMap?.image);
    push(p.routeMap?.qrCode);
    push(p.documents?.layoutPlan);
    push(p.documents?.keyPlan);
    push(p.documents?.brochure);
    (p.documents?.approvalDocuments || []).forEach(push);
    (p.documents?.additionalPdfs || []).forEach(push);
  } else if (col === 'insights') {
    push(data.image);
  }
  return Array.from(out).filter((x) => !x.startsWith('/assets/'));
}

export function findAuditCandidates(snapshot) {
  const authUsers = snapshot.authUsers || [];
  const cols = snapshot.collections || {};
  const admins = cols.admins || [];
  const users = cols.users || [];
  const logs = cols.adminLogs || [];
  const rawProps = (cols.properties || []).filter((p) => p.data?.entityType !== 'project');
  const projectDocs = [
    ...(cols.projects || []),
    ...(cols.properties || []).filter((p) => p.data?.entityType === 'project'),
  ];
  const inquiries = cols.inquiries || [];
  const contactMessages = cols.contactMessages || [];
  const sellerSubmissions = cols.sellerSubmissions || [];
  const locations = cols.locations || [];
  const insights = cols.insights || [];
  const websiteContent = cols.websiteContent || [];
  const mainContent = websiteContent.find((w) => w.id === 'main');
  const categories = Array.isArray(mainContent?.data?.propertyCategories)
    ? mainContent.data.propertyCategories.map((c, idx) => ({ id: c.id || `cat-${idx}`, data: c }))
    : [];

  const referencedUidsInLogs = new Set(
    logs.flatMap((l) => [l.data?.adminUid, l.data?.userId].filter(Boolean))
  );

  const duplicateGroups = [];
  const addDup = (collection, reason, confidence, grp) => {
    const sorted = [...grp].sort((a, b) => (toMs(a.data?.createdAt) || 0) - (toMs(b.data?.createdAt) || 0));
    duplicateGroups.push({
      collection,
      reason,
      confidence,
      canonicalId: sorted[0].id,
      redundantIds: sorted.slice(1).map((x) => x.id),
    });
  };

  for (const [k, grp] of groupByKey(rawProps, (r) => normalizeText(r.data?.propertyRef)).entries()) {
    if (k && grp.length > 1) addDup('properties', `Matching propertyRef (${k})`, 'confirmed', grp);
  }
  for (const [k, grp] of groupByKey(rawProps, (r) => {
    const t = normalizeText(r.data?.title);
    const l = normalizeText(r.data?.location);
    const pt = normalizeText(r.data?.propertyType);
    const area = Number(r.data?.areaSqFt || r.data?.areaValue || 0);
    const price = Number(r.data?.price || 0);
    return t && l && area > 0 && price > 0 ? `${t}|${l}|${pt}|${area}|${price}` : '';
  }).entries()) {
    if (k && grp.length > 1) addDup('properties', 'Matching title, location, type, area, price', 'confirmed', grp);
  }

  for (const [k, grp] of groupByKey(projectDocs, (r) => {
    const pd = r.data?.projectData || r.data || {};
    return normalizeSlug(pd.slug || r.data?.slug || '');
  }).entries()) {
    if (k && grp.length > 1) addDup('projects', `Matching slug (${k})`, 'confirmed', grp);
  }
  for (const [k, grp] of groupByKey(projectDocs, (r) => {
    const pd = r.data?.projectData || r.data || {};
    const name = normalizeText(pd.name || r.data?.title);
    const loc = normalizeText(pd.location);
    return name && loc ? `${name}|${loc}` : '';
  }).entries()) {
    if (k && grp.length > 1) addDup('projects', 'Matching project name + location', 'confirmed', grp);
  }

  for (const [k, grp] of groupByKey(inquiries, (r) => {
    const c = normalizePhone(r.data?.phone) || normalizeText(r.data?.email);
    const t = normalizeText(r.data?.projectId || r.data?.propertyId || r.data?.projectName || r.data?.propertyTitle);
    const m = normalizeText(r.data?.message);
    return c && m ? `${c}|${t}|${m}` : '';
  }).entries()) {
    if (k && grp.length > 1) addDup('inquiries', 'Matching contact, target, and message', 'manual_review', grp);
  }

  for (const [k, grp] of groupByKey(contactMessages, (r) => {
    const c = normalizePhone(r.data?.phone) || normalizeText(r.data?.email);
    const s = normalizeText(r.data?.subject);
    const m = normalizeText(r.data?.message);
    return c && m ? `${c}|${s}|${m}` : '';
  }).entries()) {
    if (k && grp.length > 1) addDup('contactMessages', 'Matching contact, subject, and message', 'manual_review', grp);
  }

  for (const [k, grp] of groupByKey(sellerSubmissions, (r) => {
    const p = normalizePhone(r.data?.sellerPhone || r.data?.phone);
    const l = normalizeText(r.data?.location);
    const pt = normalizeText(r.data?.propertyType);
    const a = Number(r.data?.areaSqFt || r.data?.areaValue || 0);
    const ep = Number(r.data?.expectedPrice || 0);
    return p && l && a > 0 && ep > 0 ? `${p}|${l}|${pt}|${a}|${ep}` : '';
  }).entries()) {
    if (k && grp.length > 1) addDup('sellerSubmissions', 'Matching phone, location, type, area, price', 'confirmed', grp);
  }

  for (const [k, grp] of groupByKey(locations, (r) => {
    const n = normalizeText(r.data?.name);
    const d = normalizeText(r.data?.district || r.data?.name);
    const t = normalizeText(r.data?.type || 'District');
    return n ? `${n}|${d}|${t}` : '';
  }).entries()) {
    if (k && grp.length > 1) addDup('locations', 'Matching name, district, and type', 'confirmed', grp);
  }

  for (const [k, grp] of groupByKey(categories, (r) => normalizeText(r.data?.name)).entries()) {
    if (k && grp.length > 1) addDup('categories', `Duplicate category "${grp[0].data?.name}"`, 'confirmed', grp);
  }

  for (const [k, grp] of groupByKey(insights, (r) => normalizeSlug(r.data?.slug || r.data?.title)).entries()) {
    if (k && grp.length > 1) addDup('insights', `Matching insight slug/title (${k})`, 'confirmed', grp);
  }

  const duplicateAdminCandidates = [];
  for (const [email, group] of groupByKey(admins, (a) => normalizeText(a.data?.email)).entries()) {
    if (email && group.length > 1) {
      duplicateAdminCandidates.push({
        email,
        entries: group.map((g) => ({
          docId: g.id,
          uid: g.data?.uid || g.id,
          role: g.data?.role || 'admin',
          active: g.data?.active !== false,
          hasAuthUser: authUsers.some((u) => u.uid === g.id),
          referencedInAdminLogs: referencedUidsInLogs.has(g.id),
        })),
      });
    }
  }

  for (const [email, grp] of groupByKey(users, (u) => normalizeText(u.data?.email)).entries()) {
    if (email && grp.length > 1) addDup('users', `Duplicate user email (${email})`, 'manual_review', grp);
  }

  const hasCanonicalChennai = locations.some(
    (loc) => loc.id !== 'sample-chennai' && normalizeText(loc.data?.name) === 'chennai' && loc.data?.active !== false
  );

  const testRecordCandidates = [];
  for (const [col, docs] of Object.entries(cols)) {
    for (const doc of docs) {
      const fullPath = `${col}/${doc.id}`;
      if (fullPath === 'locations/sample-chennai') {
        testRecordCandidates.push({
          collection: col,
          docId: doc.id,
          action: hasCanonicalChennai ? 'safe_to_remove' : 'preserve',
          reason: hasCanonicalChennai
            ? 'Canonical Chennai location exists'
            : 'PRESERVED: Sole active Chennai location in live project',
        });
        continue;
      }

      const candidateStrings = [
        doc.id,
        doc.data?.title,
        doc.data?.name,
        doc.data?.sellerName,
        doc.data?.message,
        doc.data?.email,
        doc.data?.sellerEmail,
      ];
      if (NAMED_TEST_CANDIDATES[fullPath] || candidateStrings.some(isConfirmedTestString)) {
        testRecordCandidates.push({
          collection: col,
          docId: doc.id,
          uid: doc.data?.uid || doc.data?.sellerId || doc.data?.adminUid || '',
          reason: NAMED_TEST_CANDIDATES[fullPath] || `Matched test/sample pattern (${doc.data?.title || doc.data?.name || doc.id})`,
          referencedInAdminLogs: col === 'admins' ? referencedUidsInLogs.has(doc.id) : false,
        });
      }
    }
  }

  const assetMap = new Map();
  for (const [col, docs] of Object.entries(cols)) {
    for (const doc of docs) {
      for (const a of extractAssets(col, doc.data || {})) {
        const list = assetMap.get(a) || [];
        list.push(`${col}/${doc.id}`);
        assetMap.set(a, list);
      }
    }
  }
  const sharedStorageReferences = Array.from(assetMap.entries())
    .filter(([, usedBy]) => usedBy.length > 1)
    .map(([asset, usedBy]) => ({ asset, usedBy }));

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

  return {
    duplicateGroups,
    duplicateAdminCandidates,
    testRecordCandidates,
    testAuthCandidates,
    sharedStorageReferences,
  };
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

  // Never allow deleting locations/sample-chennai unless a canonical active Chennai location exists
  const hasCanonicalChennai = (collections.locations || []).some(
    (loc) => loc.id !== 'sample-chennai' && normalizeText(loc.data?.name) === 'chennai' && loc.data?.active !== false
  );
  const deletingSampleChennai = (approved.firestoreDeletes || []).some(
    (d) => d.collection === 'locations' && d.docId === 'sample-chennai'
  );
  if (deletingSampleChennai && !hasCanonicalChennai) {
    throw new Error('Safety abort: refusing to delete locations/sample-chennai until a canonical Chennai location exists.');
  }

  for (const item of approved.firestoreDeletes || []) {
    if (item.collection === 'adminLogs') {
      throw new Error('Safety abort: adminLogs are immutable and cannot be deleted.');
    }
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

const invokedDirectly = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (invokedDirectly) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
