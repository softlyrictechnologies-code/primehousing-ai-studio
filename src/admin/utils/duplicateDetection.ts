export interface RawDocRecord {
  id: string;
  collection: string;
  data: Record<string, any>;
}

export interface DuplicateGroup {
  groupKey: string;
  collection: string;
  matchReason: string;
  confidence: 'confirmed' | 'manual_review';
  canonicalId: string;
  redundantIds: string[];
  records: Array<{
    id: string;
    label: string;
    subtitle: string;
    createdAt: string;
    status: string;
    referencedBy: string[];
    isCanonical: boolean;
  }>;
}

export interface TestCandidateRecord {
  collection: string;
  id: string;
  label: string;
  reason: string;
  action: 'safe_to_remove' | 'preserve' | 'needs_manual_review';
  referencedBy: string[];
}

export interface CollectionAuditSummary {
  collection: string;
  label: string;
  inspected: number;
  duplicateGroups: number;
  redundantCount: number;
  testCandidatesCount: number;
  preservedCount: number;
  error?: string;
}

export interface FullCleanupAuditReport {
  auditedAt: string;
  summaries: CollectionAuditSummary[];
  duplicateGroups: DuplicateGroup[];
  testCandidates: TestCandidateRecord[];
  sharedStorageReferences: Array<{
    pathOrUrl: string;
    usedBy: string[];
  }>;
}

export const NAMED_TEST_CANDIDATES: Record<string, string> = {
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

export function normalizeAuditText(val: unknown): string {
  return String(val ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function normalizeAuditSlug(val: unknown): string {
  return String(val ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function normalizeAuditPhone(val: unknown): string {
  const digits = String(val ?? '').replace(/\D/g, '');
  if (digits.length >= 10) return digits.slice(-10);
  return digits;
}

function toMs(val: unknown): number {
  if (!val) return 0;
  if (typeof val === 'string') {
    const t = Date.parse(val);
    return Number.isFinite(t) ? t : 0;
  }
  if (typeof val === 'object' && val !== null) {
    const anyVal = val as { toDate?: () => Date; seconds?: number };
    if (typeof anyVal.toDate === 'function') {
      return anyVal.toDate().getTime();
    }
    if (typeof anyVal.seconds === 'number') {
      return anyVal.seconds * 1000;
    }
  }
  return 0;
}

function toIso(val: unknown): string {
  const ms = toMs(val);
  return ms > 0 ? new Date(ms).toISOString() : '';
}

function countPopulatedFields(data: Record<string, any>): number {
  let count = 0;
  for (const val of Object.values(data || {})) {
    if (val === null || val === undefined || val === '') continue;
    if (Array.isArray(val) && val.length === 0) continue;
    count += 1;
  }
  return count;
}

export function isExplicitTestText(val: unknown): boolean {
  const raw = String(val ?? '').trim();
  if (!raw) return false;
  return TEST_TEXT_PATTERNS.some((rx) => rx.test(raw));
}

export function extractStorageAssetsFromRecord(
  collection: string,
  docId: string,
  data: Record<string, any>
): string[] {
  const out = new Set<string>();
  const push = (v: unknown) => {
    if (typeof v === 'string' && v.trim()) {
      out.add(v.trim());
    } else if (v && typeof v === 'object') {
      const obj = v as { storagePath?: unknown; url?: unknown };
      if (typeof obj.storagePath === 'string' && obj.storagePath.trim()) {
        out.add(obj.storagePath.trim());
      } else if (typeof obj.url === 'string' && obj.url.trim()) {
        out.add(obj.url.trim());
      }
    }
  };

  if (collection === 'properties' || collection === 'sellerSubmissions') {
    if (data.entityType === 'hero_banner') {
      const banner = data.bannerData && typeof data.bannerData === 'object' ? data.bannerData : data;
      push(banner.desktopStoragePath);
      push(banner.desktopImageUrl);
      push(banner.mobileStoragePath);
      push(banner.mobileImageUrl);
    } else {
      (Array.isArray(data.storagePaths) ? data.storagePaths : []).forEach(push);
      (Array.isArray(data.images) ? data.images : []).forEach(push);
      (Array.isArray(data.imageUrls) ? data.imageUrls : []).forEach(push);
      push(data.image);
    }
  } else if (collection === 'heroBanners') {
    push(data.desktopStoragePath);
    push(data.desktopImageUrl);
    push(data.mobileStoragePath);
    push(data.mobileImageUrl);
  } else if (collection === 'projects') {
    const proj = data.projectData && typeof data.projectData === 'object' ? data.projectData : data;
    push(proj.images?.heroImage);
    push(proj.images?.entranceImage);
    push(proj.images?.siteImage1);
    push(proj.images?.siteImage2);
    (Array.isArray(proj.images?.gallery) ? proj.images.gallery : []).forEach(push);
    push(proj.routeMap?.image);
    push(proj.routeMap?.qrCode);
    push(proj.documents?.layoutPlan);
    push(proj.documents?.keyPlan);
    push(proj.documents?.brochure);
    (Array.isArray(proj.documents?.approvalDocuments) ? proj.documents.approvalDocuments : []).forEach(push);
    (Array.isArray(proj.documents?.additionalPdfs) ? proj.documents.additionalPdfs : []).forEach(push);
    (Array.isArray(proj.amenities) ? proj.amenities : []).forEach((am: any) => {
      if (am?.storagePath) push(am.storagePath);
      else if (typeof am?.imageUrl === 'string' && am.imageUrl.includes('firebasestorage')) {
        push(am.imageUrl);
      }
    });
  } else if (collection === 'insights') {
    push(data.image);
  }

  return Array.from(out).filter((item) => !item.startsWith('/assets/') && Boolean(docId));
}

function buildReferenceIndex(collections: Record<string, RawDocRecord[]>): Map<string, string[]> {
  const refs = new Map<string, string[]>();
  const addRef = (targetKey: string, sourceDesc: string) => {
    if (!targetKey) return;
    const list = refs.get(targetKey) || [];
    if (!list.includes(sourceDesc)) {
      list.push(sourceDesc);
      refs.set(targetKey, list);
    }
  };

  for (const sub of collections.sellerSubmissions || []) {
    const propId = String(sub.data.convertedPropertyId || '').trim();
    if (propId) addRef(`properties/${propId}`, `sellerSubmissions/${sub.id}`);
  }
  for (const prop of collections.properties || []) {
    const subId = String(prop.data.sourceSubmissionId || '').trim();
    if (subId) addRef(`sellerSubmissions/${subId}`, `properties/${prop.id}`);
  }
  for (const wc of collections.websiteContent || []) {
    const featured = Array.isArray(wc.data.featuredPropertyIds) ? wc.data.featuredPropertyIds : [];
    featured.forEach((pid: unknown) => {
      if (typeof pid === 'string' && pid.trim()) {
        addRef(`properties/${pid.trim()}`, `websiteContent/${wc.id}`);
      }
    });
  }
  for (const inq of collections.inquiries || []) {
    const propId = String(inq.data.propertyId || '').trim();
    const projId = String(inq.data.projectId || '').trim();
    if (propId) addRef(`properties/${propId}`, `inquiries/${inq.id}`);
    if (projId) addRef(`projects/${projId}`, `inquiries/${inq.id}`);
  }
  for (const log of collections.adminLogs || []) {
    const adminUid = String(log.data.adminUid || log.data.userId || '').trim();
    if (adminUid) addRef(`admins/${adminUid}`, `adminLogs/${log.id}`);
  }

  return refs;
}

function scoreCanonicalRecord(rec: RawDocRecord, refs: Map<string, string[]>): number {
  const d = rec.data || {};
  let score = 0;
  const refCount = (refs.get(`${rec.collection}/${rec.id}`) || []).length;
  score += refCount * 1000;

  if (d.published === true || d.status === 'published' || d.active === true) score += 200;
  if (d.status === 'approved' || d.reviewStatus === 'approved') score += 180;
  if (d.verified === true) score += 100;
  if (d.convertedPropertyId) score += 150;
  if (rec.collection === 'admins' && d.role === 'super_admin' && d.active !== false) score += 500;
  if (!rec.id.startsWith('project_')) score += 50;

  score += countPopulatedFields(d);
  return score;
}

function chooseCanonical(records: RawDocRecord[], refs: Map<string, string[]>): RawDocRecord {
  return [...records].sort((a, b) => {
    const scoreDiff = scoreCanonicalRecord(b, refs) - scoreCanonicalRecord(a, refs);
    if (scoreDiff !== 0) return scoreDiff;
    const aMs = toMs(a.data.createdAt) || Number.MAX_SAFE_INTEGER;
    const bMs = toMs(b.data.createdAt) || Number.MAX_SAFE_INTEGER;
    if (aMs !== bMs) return aMs - bMs;
    return a.id.localeCompare(b.id);
  })[0];
}

function groupByKey<T extends RawDocRecord>(
  items: T[],
  keyFn: (rec: T) => string
): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const key = keyFn(item);
    if (!key) continue;
    const list = map.get(key) || [];
    list.push(item);
    map.set(key, list);
  }
  return map;
}

function toDuplicateGroup(
  collection: string,
  groupKey: string,
  matchReason: string,
  confidence: 'confirmed' | 'manual_review',
  group: RawDocRecord[],
  refs: Map<string, string[]>,
  labelFn: (r: RawDocRecord) => { label: string; subtitle: string; status: string }
): DuplicateGroup {
  const canonical = chooseCanonical(group, refs);
  const redundantIds = group.filter((g) => g.id !== canonical.id).map((g) => g.id);

  return {
    groupKey,
    collection,
    matchReason,
    confidence,
    canonicalId: canonical.id,
    redundantIds,
    records: group.map((r) => {
      const meta = labelFn(r);
      return {
        id: r.id,
        label: meta.label,
        subtitle: meta.subtitle,
        createdAt: toIso(r.data.createdAt),
        status: meta.status,
        referencedBy: refs.get(`${collection}/${r.id}`) || [],
        isCanonical: r.id === canonical.id,
      };
    }),
  };
}

export function analyzeCollectionsForCleanup(
  rawCollections: Record<string, Array<{ id: string; data: Record<string, any> }>>,
  options: { currentAdminUid?: string; collectionErrors?: Record<string, string> } = {}
): FullCleanupAuditReport {
  const collections: Record<string, RawDocRecord[]> = {};
  for (const [col, list] of Object.entries(rawCollections)) {
    collections[col] = (list || []).map((item) => ({
      id: item.id,
      collection: col,
      data: item.data || {},
    }));
  }

  const refs = buildReferenceIndex(collections);
  const duplicateGroups: DuplicateGroup[] = [];
  const seenPairs = new Set<string>();

  const pushGroup = (group: DuplicateGroup) => {
    const sig = `${group.collection}:${[...group.records].map((r) => r.id).sort().join(',')}`;
    if (seenPairs.has(sig)) return;
    seenPairs.add(sig);
    duplicateGroups.push(group);
  };

  // 1. Properties (excluding entityType === 'project' and 'hero_banner' wrappers)
  const rawProperties = (collections.properties || []).filter(
    (p) => p.data.entityType !== 'project' && p.data.entityType !== 'hero_banner'
  );
  const propLabel = (r: RawDocRecord) => ({
    label: r.data.title || r.id,
    subtitle: `${r.data.location || '—'} · ₹${Number(r.data.price || 0).toLocaleString('en-IN')} · ${r.data.areaSqFt || r.data.areaValue || 0} sq.ft`,
    status: r.data.published ? 'published' : r.data.status || 'draft',
  });
  for (const [refKey, grp] of groupByKey(rawProperties, (r) => normalizeAuditText(r.data.propertyRef)).entries()) {
    if (refKey && grp.length > 1) {
      pushGroup(toDuplicateGroup('properties', `ref:${refKey}`, `Matching Property Reference ID (${refKey.toUpperCase()})`, 'confirmed', grp, refs, propLabel));
    }
  }
  for (const [key, grp] of groupByKey(rawProperties, (r) => {
    const t = normalizeAuditText(r.data.title);
    const l = normalizeAuditText(r.data.location);
    const pt = normalizeAuditText(r.data.propertyType);
    const area = Number(r.data.areaSqFt || r.data.areaValue || 0);
    const price = Number(r.data.price || 0);
    return t && l && area > 0 && price > 0 ? `${t}|${l}|${pt}|${area}|${price}` : '';
  }).entries()) {
    if (grp.length > 1) {
      pushGroup(toDuplicateGroup('properties', `fields:${key}`, 'Matching title, location, type, area, and price', 'confirmed', grp, refs, propLabel));
    }
  }

  // 2. Projects (including properties with entityType === 'project')
  const projectDocs = [
    ...(collections.projects || []),
    ...(collections.properties || []).filter((p) => p.data.entityType === 'project'),
  ];
  const projLabel = (r: RawDocRecord) => {
    const pd = r.data.projectData || r.data;
    return {
      label: pd.name || r.data.title || r.id,
      subtitle: `${pd.location || '—'} · /projects/${pd.slug || r.data.slug || r.id}`,
      status: pd.status || (pd.published ? 'published' : 'draft'),
    };
  };
  for (const [slug, grp] of groupByKey(projectDocs, (r) => {
    const pd = r.data.projectData || r.data;
    return normalizeAuditSlug(pd.slug || r.data.slug || pd.seo?.slug || '');
  }).entries()) {
    if (slug && grp.length > 1) {
      pushGroup(toDuplicateGroup('projects', `slug:${slug}`, `Matching project slug (${slug})`, 'confirmed', grp, refs, projLabel));
    }
  }
  for (const [key, grp] of groupByKey(projectDocs, (r) => {
    const pd = r.data.projectData || r.data;
    const name = normalizeAuditText(pd.name || r.data.title);
    const loc = normalizeAuditText(pd.location);
    return name && loc ? `${name}|${loc}` : '';
  }).entries()) {
    if (grp.length > 1) {
      pushGroup(toDuplicateGroup('projects', `name:${key}`, 'Matching project name and location', 'confirmed', grp, refs, projLabel));
    }
  }

  // 3. Enquiries (requires phone/email + target + message; timing determines confirmed vs manual review)
  const inqDocs = collections.inquiries || [];
  const inqLabel = (r: RawDocRecord) => ({
    label: `${r.data.name || 'Visitor'} (${r.data.phone || r.data.email || 'no contact'})`,
    subtitle: `${r.data.projectName || r.data.propertyTitle || 'Enquiry'} — "${String(r.data.message || '').slice(0, 70)}"`,
    status: r.data.status || 'new',
  });
  for (const [key, grp] of groupByKey(inqDocs, (r) => {
    const contact = normalizeAuditPhone(r.data.phone) || normalizeAuditText(r.data.email);
    const target = normalizeAuditText(r.data.projectId || r.data.projectSlug || r.data.propertyId || r.data.projectName || r.data.propertyTitle);
    const msg = normalizeAuditText(r.data.message);
    return contact && msg ? `${contact}|${target}|${msg}` : '';
  }).entries()) {
    if (grp.length > 1) {
      const times = grp.map((g) => toMs(g.data.createdAt)).filter(Boolean).sort((a, b) => a - b);
      const within15Min = times.length >= 2 && times[times.length - 1] - times[0] <= 15 * 60 * 1000;
      pushGroup(
        toDuplicateGroup(
          'inquiries',
          key,
          within15Min
            ? 'Repeated identical enquiry submitted within 15 minutes'
            : 'Identical contact, target, and message (submitted >15 min apart)',
          within15Min ? 'confirmed' : 'manual_review',
          grp,
          refs,
          inqLabel
        )
      );
    }
  }

  // 4. Contact Messages
  const msgDocs = collections.contactMessages || [];
  const msgLabel = (r: RawDocRecord) => ({
    label: `${r.data.name || 'Visitor'} (${r.data.phone || r.data.email || 'no contact'})`,
    subtitle: `${r.data.subject || 'General'} — "${String(r.data.message || '').slice(0, 70)}"`,
    status: r.data.status || 'new',
  });
  for (const [key, grp] of groupByKey(msgDocs, (r) => {
    const contact = normalizeAuditPhone(r.data.phone) || normalizeAuditText(r.data.email);
    const subj = normalizeAuditText(r.data.subject);
    const msg = normalizeAuditText(r.data.message);
    return contact && msg ? `${contact}|${subj}|${msg}` : '';
  }).entries()) {
    if (grp.length > 1) {
      const times = grp.map((g) => toMs(g.data.createdAt)).filter(Boolean).sort((a, b) => a - b);
      const within15Min = times.length >= 2 && times[times.length - 1] - times[0] <= 15 * 60 * 1000;
      pushGroup(
        toDuplicateGroup(
          'contactMessages',
          key,
          within15Min
            ? 'Repeated identical contact message within 15 minutes'
            : 'Identical contact, subject, and message (submitted >15 min apart)',
          within15Min ? 'confirmed' : 'manual_review',
          grp,
          refs,
          msgLabel
        )
      );
    }
  }

  // 5. Seller Submissions
  const subDocs = collections.sellerSubmissions || [];
  const subLabel = (r: RawDocRecord) => ({
    label: `${r.data.sellerName || r.data.ownerName || 'Landowner'} (${r.data.sellerPhone || r.data.phone || '—'})`,
    subtitle: `${r.data.location || '—'} · ${r.data.propertyType || 'Land'} · ₹${Number(r.data.expectedPrice || 0).toLocaleString('en-IN')}`,
    status: r.data.reviewStatus || r.data.status || 'pending',
  });
  for (const [key, grp] of groupByKey(subDocs, (r) => {
    const phone = normalizeAuditPhone(r.data.sellerPhone || r.data.phone);
    const loc = normalizeAuditText(r.data.location);
    const pt = normalizeAuditText(r.data.propertyType);
    const area = Number(r.data.areaSqFt || r.data.areaValue || 0);
    const price = Number(r.data.expectedPrice || 0);
    return phone && loc && area > 0 && price > 0 ? `${phone}|${loc}|${pt}|${area}|${price}` : '';
  }).entries()) {
    if (grp.length > 1) {
      const anyConverted = grp.some((g) => Boolean(g.data.convertedPropertyId));
      pushGroup(
        toDuplicateGroup(
          'sellerSubmissions',
          key,
          'Matching landowner phone, location, property type, area, and expected price',
          anyConverted ? 'manual_review' : 'confirmed',
          grp,
          refs,
          subLabel
        )
      );
    }
  }

  // 6. Locations
  const locDocs = collections.locations || [];
  const locLabel = (r: RawDocRecord) => ({
    label: r.data.name || r.id,
    subtitle: `${r.data.type || 'District'} · ${r.data.district || r.data.name || '—'}`,
    status: r.data.active ? 'active' : 'inactive',
  });
  for (const [key, grp] of groupByKey(locDocs, (r) => {
    const name = normalizeAuditText(r.data.name);
    const dist = normalizeAuditText(r.data.district || r.data.name);
    const type = normalizeAuditText(r.data.type || 'District');
    return name ? `${name}|${dist}|${type}` : '';
  }).entries()) {
    if (grp.length > 1) {
      pushGroup(toDuplicateGroup('locations', key, 'Matching normalized location name, district, and type', 'confirmed', grp, refs, locLabel));
    }
  }

  // 7. Categories (nested in websiteContent/main.propertyCategories)
  const mainContentDoc = (collections.websiteContent || []).find((w) => w.id === 'main');
  const rawCategories: Array<Record<string, any>> = Array.isArray(mainContentDoc?.data?.propertyCategories)
    ? mainContentDoc.data.propertyCategories
    : [];
  const catRecords: RawDocRecord[] = rawCategories.map((c, idx) => ({
    id: String(c.id || `cat-${idx}`),
    collection: 'categories',
    data: c,
  }));
  for (const [catName, grp] of groupByKey(catRecords, (r) => normalizeAuditText(r.data.name)).entries()) {
    if (catName && grp.length > 1) {
      pushGroup(
        toDuplicateGroup(
          'categories',
          catName,
          `Duplicate property category name "${grp[0].data.name}"`,
          'confirmed',
          grp,
          refs,
          (r) => ({
            label: r.data.name || r.id,
            subtitle: r.data.description || 'Property category',
            status: r.data.active !== false ? 'active' : 'inactive',
          })
        )
      );
    }
  }

  // 8. Admin Accounts (admins)
  const adminDocs = collections.admins || [];
  const adminLabel = (r: RawDocRecord) => ({
    label: r.data.email || r.data.name || r.id,
    subtitle: `UID: ${r.id} · Role: ${r.data.role || 'admin'}`,
    status: r.data.active !== false ? 'active' : 'inactive',
  });
  for (const [email, grp] of groupByKey(adminDocs, (r) => normalizeAuditText(r.data.email)).entries()) {
    if (email && grp.length > 1) {
      pushGroup(
        toDuplicateGroup(
          'admins',
          `email:${email}`,
          `Duplicate normalized admin email (${email}) across multiple UIDs`,
          'confirmed',
          grp,
          refs,
          adminLabel
        )
      );
    }
  }

  // 9. Users
  const userDocs = collections.users || [];
  const userLabel = (r: RawDocRecord) => ({
    label: r.data.email || r.data.name || r.id,
    subtitle: `UID: ${r.id} · Phone: ${r.data.phone || '—'}`,
    status: r.data.role || 'user',
  });
  for (const [email, grp] of groupByKey(userDocs, (r) => normalizeAuditText(r.data.email)).entries()) {
    if (email && grp.length > 1) {
      pushGroup(
        toDuplicateGroup(
          'users',
          `email:${email}`,
          `Duplicate user profile email (${email})`,
          'manual_review',
          grp,
          refs,
          userLabel
        )
      );
    }
  }

  // 10. Insights
  const insightDocs = collections.insights || [];
  const insightLabel = (r: RawDocRecord) => ({
    label: r.data.title || r.id,
    subtitle: r.data.slug || r.data.category || 'Insight',
    status: r.data.published ? 'published' : 'draft',
  });
  for (const [slug, grp] of groupByKey(insightDocs, (r) => normalizeAuditSlug(r.data.slug || r.data.title)).entries()) {
    if (slug && grp.length > 1) {
      pushGroup(toDuplicateGroup('insights', slug, `Matching insight slug/title (${slug})`, 'confirmed', grp, refs, insightLabel));
    }
  }

  // Test & Demo Candidates detection
  const testCandidates: TestCandidateRecord[] = [];
  const hasCanonicalChennaiLocation = locDocs.some(
    (loc) =>
      loc.id !== 'sample-chennai' &&
      normalizeAuditText(loc.data.name) === 'chennai' &&
      loc.data.active !== false
  );

  for (const [col, docs] of Object.entries(collections)) {
    for (const doc of docs) {
      const fullPath = `${col}/${doc.id}`;
      const docRefs = refs.get(fullPath) || [];

      if (fullPath === 'locations/sample-chennai') {
        testCandidates.push({
          collection: col,
          id: doc.id,
          label: doc.data.name || doc.id,
          reason: hasCanonicalChennaiLocation
            ? 'Sample Chennai location superseded by a canonical Chennai location'
            : 'Preserved because no replacement canonical Chennai location exists yet',
          action: hasCanonicalChennaiLocation ? 'safe_to_remove' : 'preserve',
          referencedBy: docRefs,
        });
        continue;
      }

      if (NAMED_TEST_CANDIDATES[fullPath]) {
        const isInquiryOrMsgOrSub =
          col === 'inquiries' || col === 'contactMessages' || col === 'sellerSubmissions';
        const looksExplicitlyTest = [
          doc.id,
          doc.data.name,
          doc.data.sellerName,
          doc.data.title,
          doc.data.message,
          doc.data.email,
          doc.data.sellerEmail,
          doc.data.description,
        ].some(isExplicitTestText);

        let action: TestCandidateRecord['action'] = 'safe_to_remove';
        if (isInquiryOrMsgOrSub && !looksExplicitlyTest) {
          action = 'needs_manual_review';
        } else if (col === 'sellerSubmissions' && doc.data.convertedPropertyId) {
          action = 'needs_manual_review';
        }

        testCandidates.push({
          collection: col,
          id: doc.id,
          label:
            doc.data.title ||
            doc.data.name ||
            doc.data.sellerName ||
            doc.id,
          reason:
            action === 'needs_manual_review'
              ? `${NAMED_TEST_CANDIDATES[fullPath]} — verify contents are non-production before removing`
              : NAMED_TEST_CANDIDATES[fullPath],
          action,
          referencedBy: docRefs,
        });
        continue;
      }

      const candidateFields = [
        doc.id,
        doc.data.title,
        doc.data.name,
        doc.data.sellerName,
        doc.data.message,
        doc.data.email,
        doc.data.sellerEmail,
      ];
      if (candidateFields.some(isExplicitTestText)) {
        const isSelfOrLastSuper =
          col === 'admins' &&
          (doc.id === options.currentAdminUid ||
            (doc.data.role === 'super_admin' && doc.data.active !== false));
        testCandidates.push({
          collection: col,
          id: doc.id,
          label: doc.data.title || doc.data.name || doc.data.email || doc.id,
          reason: `Matched explicit test/sample naming pattern (${doc.id})`,
          action: isSelfOrLastSuper ? 'preserve' : 'safe_to_remove',
          referencedBy: docRefs,
        });
      }
    }
  }

  // Shared Storage path tracking so deleting a duplicate never deletes an asset used elsewhere
  const normalizeAssetKey = (pathOrUrl: string): string => {
    const raw = String(pathOrUrl || '').trim();
    if (!raw) return '';
    if (raw.startsWith('http://') || raw.startsWith('https://')) {
      try {
        const u = new URL(raw);
        const match = u.pathname.match(/\/o\/(.+)$/);
        if (match) return decodeURIComponent(match[1]).replace(/^\/+/, '');
      } catch {
        return raw;
      }
    }
    return raw.replace(/^\/+/, '');
  };

  const assetToDocs = new Map<string, string[]>();
  for (const [col, docs] of Object.entries(collections)) {
    for (const doc of docs) {
      const assets = extractStorageAssetsFromRecord(col, doc.id, doc.data);
      const seenForDoc = new Set<string>();
      for (const asset of assets) {
        const normAsset = normalizeAssetKey(asset);
        if (!normAsset || seenForDoc.has(normAsset)) continue;
        seenForDoc.add(normAsset);
        const list = assetToDocs.get(normAsset) || [];
        list.push(`${col}/${doc.id}`);
        assetToDocs.set(normAsset, list);
      }
    }
  }
  const sharedStorageReferences = Array.from(assetToDocs.entries())
    .filter(([, usedBy]) => usedBy.length > 1)
    .map(([pathOrUrl, usedBy]) => ({ pathOrUrl, usedBy }));

  // Build summary table matching prompt modules
  const moduleSpecs: Array<{ collection: string; label: string; count: number }> = [
    { collection: 'properties', label: 'Properties', count: rawProperties.length },
    { collection: 'projects', label: 'Projects', count: projectDocs.length },
    { collection: 'inquiries', label: 'Enquiries', count: inqDocs.length },
    { collection: 'sellerSubmissions', label: 'Seller submissions', count: subDocs.length },
    { collection: 'contactMessages', label: 'Contact messages', count: msgDocs.length },
    { collection: 'locations', label: 'Locations', count: locDocs.length },
    { collection: 'categories', label: 'Categories', count: catRecords.length },
    { collection: 'admins', label: 'Admin accounts', count: adminDocs.length },
    { collection: 'users', label: 'Users', count: userDocs.length },
    {
      collection: 'other',
      label: 'Other collections (websiteContent, insights, adminLogs)',
      count:
        (collections.websiteContent || []).length +
        (collections.insights || []).length +
        (collections.adminLogs || []).length,
    },
  ];

  const summaries: CollectionAuditSummary[] = moduleSpecs.map((spec) => {
    const colMatches = (c: string) =>
      spec.collection === 'other'
        ? c === 'websiteContent' || c === 'insights' || c === 'adminLogs'
        : c === spec.collection;
    const groups = duplicateGroups.filter((g) => colMatches(g.collection));
    const redundantIds = new Set(groups.flatMap((g) => g.redundantIds));
    const tests = testCandidates.filter((t) => colMatches(t.collection) && t.action !== 'preserve');
    return {
      collection: spec.collection,
      label: spec.label,
      inspected: spec.count,
      duplicateGroups: groups.length,
      redundantCount: redundantIds.size,
      testCandidatesCount: tests.length,
      preservedCount: Math.max(0, spec.count - redundantIds.size),
      error: options.collectionErrors?.[spec.collection],
    };
  });

  return {
    auditedAt: new Date().toISOString(),
    summaries,
    duplicateGroups,
    testCandidates,
    sharedStorageReferences,
  };
}
