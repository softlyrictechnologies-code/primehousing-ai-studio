import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Database,
  Download,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useAdminAuth } from '../../admin/context/AdminAuthContext';
import {
  buildCleanupBackupPayload,
  executeApprovedCleanupItem,
  executeBatchCleanup,
  fetchFullCleanupAudit,
} from '../../admin/services/adminDataCleanupService';
import type {
  DuplicateGroup,
  FullCleanupAuditReport,
  TestCandidateRecord,
} from '../../admin/utils/duplicateDetection';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { formatDateTime } from '../../utils/formatters';

interface AuditState {
  report: FullCleanupAuditReport;
  rawCollections: Record<string, Array<{ id: string; data: Record<string, any> }>>;
  collectionErrors: Record<string, string>;
}

interface PendingConfirm {
  title: string;
  message: string;
  confirmLabel: string;
  items: Array<{ collection: string; id: string }>;
}

export function AdminDataCleanupPage() {
  const { currentUser, role } = useAdminAuth();
  const normalizedRole = String(role || 'admin').toLowerCase().replace('-', '_');
  const isSuperAdmin = normalizedRole === 'super_admin';
  const canDeleteCatalogOrLeads = isSuperAdmin || normalizedRole === 'admin';

  const [audit, setAudit] = useState<AuditState | null>(null);
  const [loading, setLoading] = useState(true);
  const [executing, setExecuting] = useState(false);
  const [backupExported, setBackupExported] = useState(false);
  const [confidenceFilter, setConfidenceFilter] = useState<'all' | 'confirmed' | 'manual_review'>('all');
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [error, setError] = useState('');
  const [statusNotice, setStatusNotice] = useState<{
    succeeded: Array<{ collection: string; id: string; path: string }>;
    failed: Array<{ collection: string; id: string; error: string }>;
  } | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);

  const loadAudit = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchFullCleanupAudit(currentUser?.uid || '');
      setAudit(result);
      // Expand duplicate groups automatically when count is modest
      const initialExpanded: Record<string, boolean> = {};
      result.report.duplicateGroups.slice(0, 10).forEach((g) => {
        initialExpanded[`${g.collection}:${g.groupKey}`] = true;
      });
      setExpandedGroups(initialExpanded);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to audit Firebase collections.');
    } finally {
      setLoading(false);
    }
  }, [currentUser?.uid]);

  useEffect(() => {
    document.title = 'Data Audit & Cleanup — PRIME HOUSING Admin';
    loadAudit();
  }, [loadAudit]);

  const canDeleteCollection = (col: string): boolean => {
    if (col === 'adminLogs' || col === 'websiteContent') return false;
    if (col === 'admins' || col === 'users') return isSuperAdmin;
    return canDeleteCatalogOrLeads;
  };

  const handleExportBackup = () => {
    if (!audit) return;
    const payload = buildCleanupBackupPayload(audit);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    link.href = url;
    link.download = `prime-housing-72330-audit-backup-${stamp}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setBackupExported(true);
  };

  const runConfirmedDeletion = async () => {
    if (!pendingConfirm || !audit) return;
    const items = pendingConfirm.items;
    setPendingConfirm(null);
    setExecuting(true);
    setError('');
    setStatusNotice(null);

    try {
      if (items.length === 1) {
        const res = await executeApprovedCleanupItem({
          collection: items[0].collection,
          id: items[0].id,
          allRawCollections: audit.rawCollections,
          currentAdminUid: currentUser?.uid || '',
        });
        setStatusNotice({
          succeeded: [{ collection: items[0].collection, id: items[0].id, path: res.path }],
          failed: [],
        });
      } else {
        const res = await executeBatchCleanup(items, {
          allRawCollections: audit.rawCollections,
          currentAdminUid: currentUser?.uid || '',
        });
        setStatusNotice({
          succeeded: res.succeeded.map((s) => ({
            collection: s.collection,
            id: s.id,
            path: s.path,
          })),
          failed: res.failed,
        });
      }
      await loadAudit();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cleanup execution failed.');
    } finally {
      setExecuting(false);
    }
  };

  const toggleGroup = (key: string) => {
    setExpandedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const report = audit?.report;
  const visibleGroups: DuplicateGroup[] = (report?.duplicateGroups || []).filter((g) =>
    confidenceFilter === 'all' ? true : g.confidence === confidenceFilter
  );

  // Batch eligible = confirmed duplicates in catalog/lead collections (excludes admins, users, sample-chennai)
  const batchEligibleItems = (report?.duplicateGroups || [])
    .filter(
      (g) =>
        g.confidence === 'confirmed' &&
        g.collection !== 'admins' &&
        g.collection !== 'users' &&
        canDeleteCollection(g.collection)
    )
    .flatMap((g) =>
      g.redundantIds
        .filter((id) => !(g.collection === 'locations' && id === 'sample-chennai'))
        .map((id) => ({ collection: g.collection, id }))
    );

  const testCandidates: TestCandidateRecord[] = report?.testCandidates || [];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#1F2937]">
            Database Audit &amp; Duplicate Cleanup
          </h1>
          <p className="text-xs text-[#4B5563] mt-1">
            Inspect all Firestore collections for duplicate records, test/demo entries, cross-collection references, and shared Storage assets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={loading || executing}
            onClick={loadAudit}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#1F2937] bg-white border border-[#D1C9BF] hover:bg-[#FFF8F1] disabled:opacity-50 rounded-lg transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Re-run Audit</span>
          </button>

          <button
            type="button"
            disabled={!audit || loading}
            onClick={handleExportBackup}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg transition-colors ${
              backupExported
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                : 'bg-[#0C2D6B] text-white hover:bg-[#092252]'
            } disabled:opacity-50`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>{backupExported ? 'Backup Exported (Download Again)' : 'Export JSON Backup'}</span>
          </button>
        </div>
      </div>

      {/* Role & Backup Safety Notice */}
      <div className="bg-white border border-[#E7E0D8] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-start gap-2.5">
          {canDeleteCatalogOrLeads ? (
            <ShieldCheck className="w-4 h-4 text-[#0C2D6B] shrink-0 mt-0.5" />
          ) : (
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          )}
          <div className="space-y-0.5">
            <p className="font-medium text-[#1F2937]">
              Signed-in role: <span className="uppercase">{normalizedRole.replace('_', ' ')}</span>
              {report?.auditedAt ? ` · Last inspected ${formatDateTime(report.auditedAt)}` : ''}
            </p>
            <p className="text-[#4B5563]">
              {!canDeleteCatalogOrLeads
                ? 'Your role has read-only audit access. Only Admin or Super Admin accounts can remove duplicate records.'
                : !backupExported
                  ? 'Export a full JSON backup first to unlock destructive cleanup controls. Shared Storage assets and locations/sample-chennai (while sole Chennai location) are automatically protected.'
                  : isSuperAdmin
                    ? 'Backup verified. Full cleanup enabled across catalog, enquiries, submissions, users, and redundant admin registry docs (your active session and last super_admin remain protected).'
                    : 'Backup verified. Catalog & lead cleanup enabled. Super Admin role is required to remove users or redundant admin registry records.'}
            </p>
          </div>
        </div>

        {batchEligibleItems.length > 0 && canDeleteCatalogOrLeads && (
          <button
            type="button"
            disabled={!backupExported || executing}
            onClick={() =>
              setPendingConfirm({
                title: 'Remove Confirmed Catalog & Lead Duplicates',
                message: `This will permanently remove ${batchEligibleItems.length} confirmed redundant duplicate document(s) while keeping every canonical record, preserving shared Storage files, and skipping admins/users and locations/sample-chennai.`,
                confirmLabel: `Remove ${batchEligibleItems.length} Duplicate(s)`,
                items: batchEligibleItems,
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-700 disabled:opacity-45 disabled:cursor-not-allowed rounded-lg shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clean {batchEligibleItems.length} Confirmed Duplicate(s)</span>
          </button>
        )}
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      {statusNotice && (
        <div className="bg-white border border-[#E7E0D8] rounded-xl p-4 space-y-2 text-xs">
          {statusNotice.succeeded.length > 0 && (
            <div className="flex items-start gap-2 text-emerald-800">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">
                  Confirmed Firebase deletions ({statusNotice.succeeded.length}):
                </p>
                <p className="text-[#374151] mt-0.5 font-mono text-[11px]">
                  {statusNotice.succeeded.map((s) => s.path).join(', ')}
                </p>
              </div>
            </div>
          )}
          {statusNotice.failed.length > 0 && (
            <div className="flex items-start gap-2 text-red-700">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">
                  Blocked / failed deletions ({statusNotice.failed.length}):
                </p>
                <ul className="list-disc pl-4 mt-0.5 space-y-0.5">
                  {statusNotice.failed.map((f) => (
                    <li key={`${f.collection}/${f.id}`}>
                      <span className="font-mono">{f.collection}/{f.id}</span>: {f.error}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 1. Module Audit Summary Table */}
      <section className="bg-white border border-[#E7E0D8] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E7E0D8] flex items-center gap-2">
          <Database className="w-4 h-4 text-[#0F766E]" />
          <h2 className="text-sm font-semibold text-[#1F2937]">
            Collection &amp; Module Audit Summary
          </h2>
        </div>

        {loading && !report ? (
          <div className="p-8 text-center text-xs text-[#4B5563]">Inspecting Firestore collections...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FFF8F1] text-[#4B5563] border-b border-[#E7E0D8]">
                <tr>
                  <th className="px-4 py-3 font-medium">Collection / Module</th>
                  <th className="px-4 py-3 font-medium text-right">Records Inspected</th>
                  <th className="px-4 py-3 font-medium text-right">Duplicates Found</th>
                  <th className="px-4 py-3 font-medium text-right">Test / Demo Candidates</th>
                  <th className="px-4 py-3 font-medium text-right">Preserved</th>
                  <th className="px-4 py-3 font-medium">Access Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E0D8]">
                {(report?.summaries || []).map((row) => (
                  <tr key={row.collection} className="hover:bg-[#FFF8F1]/60">
                    <td className="px-4 py-3 font-medium text-[#1F2937]">{row.label}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{row.inspected}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      <span
                        className={
                          row.redundantCount > 0 ? 'font-semibold text-red-700' : 'text-[#4B5563]'
                        }
                      >
                        {row.redundantCount}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      <span
                        className={
                          row.testCandidatesCount > 0
                            ? 'font-semibold text-amber-700'
                            : 'text-[#4B5563]'
                        }
                      >
                        {row.testCandidatesCount}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-[#374151]">
                      {row.preservedCount}
                    </td>
                    <td className="px-4 py-3">
                      {row.error ? (
                        <span className="inline-block px-2 py-0.5 rounded-md bg-red-50 text-red-700 text-[11px] font-medium">
                          {row.error}
                        </span>
                      ) : (
                        <span className="inline-block px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 text-[11px] font-medium">
                          Verified
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 2. Shared Storage Reference Warnings */}
      {report && report.sharedStorageReferences.length > 0 && (
        <section className="bg-amber-50 border border-amber-200 rounded-xl p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-amber-900">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <h2 className="text-sm font-semibold">
              Shared Firebase Storage Assets Detected ({report.sharedStorageReferences.length})
            </h2>
          </div>
          <p className="text-xs text-amber-800">
            Deleting a duplicate record below will automatically keep these Storage files intact as long as any surviving record still references them.
          </p>
          <div className="space-y-1.5 text-xs">
            {report.sharedStorageReferences.map((item) => (
              <div
                key={item.pathOrUrl}
                className="bg-white/80 border border-amber-200 rounded-lg px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <span className="font-mono text-[11px] text-[#1F2937] truncate">
                  {item.pathOrUrl}
                </span>
                <span className="text-[11px] text-amber-900 font-medium shrink-0">
                  Used by: {item.usedBy.join(', ')}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 3. Duplicate Record Groups */}
      <section className="bg-white border border-[#E7E0D8] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E7E0D8] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#1F2937]">
              Duplicate Record Groups ({visibleGroups.length})
            </h2>
            <p className="text-[11px] text-[#4B5563] mt-0.5">
              Canonical records are prioritized by cross-collection references, published/approved status, populated fields, and earliest creation timestamp.
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {(
              [
                { key: 'all', label: 'All Groups' },
                { key: 'confirmed', label: 'Confirmed Only' },
                { key: 'manual_review', label: 'Needs Manual Review' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setConfidenceFilter(tab.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                  confidenceFilter === tab.key
                    ? 'bg-[#0C2D6B] text-white'
                    : 'bg-[#FFF8F1] text-[#374151] hover:bg-[#E7E0D8]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {visibleGroups.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#4B5563]">
            No duplicate groups detected for the selected filter across accessible collections.
          </div>
        ) : (
          <div className="divide-y divide-[#E7E0D8]">
            {visibleGroups.map((group) => {
              const groupUid = `${group.collection}:${group.groupKey}`;
              const isExpanded = Boolean(expandedGroups[groupUid]);
              const canDeleteThisCol = canDeleteCollection(group.collection);

              return (
                <div key={groupUid} className="p-4 sm:p-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => toggleGroup(groupUid)}
                      className="flex items-start gap-2 text-left"
                    >
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4 text-[#4B5563] shrink-0 mt-0.5" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-[#4B5563] shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 rounded-md bg-[#EBF7F5] text-[#0F766E] text-[11px] font-mono font-medium">
                            {group.collection}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-medium ${
                              group.confidence === 'confirmed'
                                ? 'bg-red-50 text-red-700'
                                : 'bg-amber-50 text-amber-800'
                            }`}
                          >
                            {group.confidence === 'confirmed'
                              ? 'Confirmed Duplicate'
                              : 'Needs Manual Review'}
                          </span>
                          <span className="text-xs font-medium text-[#1F2937]">
                            {group.matchReason}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#4B5563] mt-1">
                          Keep canonical: <span className="font-mono">{group.canonicalId}</span> · Redundant: {group.redundantIds.length}
                        </p>
                      </div>
                    </button>

                    {group.redundantIds.length > 0 && canDeleteThisCol && (
                      <button
                        type="button"
                        disabled={!backupExported || executing}
                        onClick={() =>
                          setPendingConfirm({
                            title: `Clean Duplicate ${group.collection}`,
                            message: `Keep canonical record "${group.canonicalId}" and remove ${group.redundantIds.length} redundant record(s): ${group.redundantIds.join(', ')}?`,
                            confirmLabel: 'Remove Redundant Records',
                            items: group.redundantIds.map((id) => ({
                              collection: group.collection,
                              id,
                            })),
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 disabled:opacity-45 disabled:cursor-not-allowed rounded-lg shrink-0 self-start sm:self-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove Redundant ({group.redundantIds.length})</span>
                      </button>
                    )}
                  </div>

                  {isExpanded && (
                    <div className="pl-6 space-y-2">
                      {group.records.map((rec) => {
                        const isSelfAdmin =
                          group.collection === 'admins' && rec.id === currentUser?.uid;
                        return (
                          <div
                            key={rec.id}
                            className={`p-3 rounded-lg border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                              rec.isCanonical
                                ? 'bg-emerald-50/50 border-emerald-200'
                                : 'bg-[#FFF8F1] border-[#E7E0D8]'
                            }`}
                          >
                            <div className="space-y-0.5 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase ${
                                    rec.isCanonical
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-red-100 text-red-800'
                                  }`}
                                >
                                  {rec.isCanonical ? 'Canonical · Keep' : 'Redundant'}
                                </span>
                                <span className="font-medium text-[#1F2937]">{rec.label}</span>
                                <span className="font-mono text-[11px] text-[#4B5563]">
                                  ID: {rec.id}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-white border border-[#E7E0D8] text-[10px] text-[#374151]">
                                  {rec.status}
                                </span>
                              </div>
                              <p className="text-[11px] text-[#4B5563] truncate">
                                {rec.subtitle}
                                {rec.createdAt ? ` · Created ${formatDateTime(rec.createdAt)}` : ''}
                              </p>
                              {rec.referencedBy.length > 0 && (
                                <p className="text-[11px] text-[#0F766E] font-medium">
                                  Referenced by: {rec.referencedBy.join(', ')}
                                </p>
                              )}
                            </div>

                            {!rec.isCanonical && canDeleteThisCol && !isSelfAdmin && (
                              <button
                                type="button"
                                disabled={!backupExported || executing}
                                onClick={() =>
                                  setPendingConfirm({
                                    title: 'Remove Redundant Record',
                                    message: `Delete redundant record "${group.collection}/${rec.id}" (${rec.label}) while preserving canonical "${group.canonicalId}"?`,
                                    confirmLabel: 'Delete Record',
                                    items: [{ collection: group.collection, id: rec.id }],
                                  })
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-red-700 bg-white border border-red-200 hover:bg-red-50 disabled:opacity-45 disabled:cursor-not-allowed rounded-md shrink-0 self-start sm:self-center"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Delete</span>
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. Test & Demo Candidates */}
      <section className="bg-white border border-[#E7E0D8] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E7E0D8]">
          <h2 className="text-sm font-semibold text-[#1F2937]">
            Test, Demo &amp; Sample Records ({testCandidates.length})
          </h2>
          <p className="text-[11px] text-[#4B5563] mt-0.5">
            Includes seeded demo listings/insights, named lead candidates, and protected baseline locations such as locations/sample-chennai.
          </p>
        </div>

        {testCandidates.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#4B5563]">
            No seeded test or demo records detected in accessible collections.
          </div>
        ) : (
          <div className="divide-y divide-[#E7E0D8]">
            {testCandidates.map((item) => {
              const canDeleteItem =
                canDeleteCollection(item.collection) && item.action !== 'preserve';
              return (
                <div
                  key={`${item.collection}/${item.id}`}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-[#FFF8F1] border border-[#E7E0D8] text-[#1F2937]">
                        {item.collection}/{item.id}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-medium ${
                          item.action === 'preserve'
                            ? 'bg-emerald-50 text-emerald-800'
                            : item.action === 'needs_manual_review'
                              ? 'bg-amber-50 text-amber-800'
                              : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {item.action === 'preserve'
                          ? 'Preserved'
                          : item.action === 'needs_manual_review'
                            ? 'Manual Review Required'
                            : 'Safe Test Candidate'}
                      </span>
                      <span className="font-medium text-[#1F2937]">{item.label}</span>
                    </div>
                    <p className="text-[11px] text-[#4B5563]">{item.reason}</p>
                    {item.referencedBy.length > 0 && (
                      <p className="text-[11px] text-[#0F766E] font-medium">
                        Referenced by: {item.referencedBy.join(', ')}
                      </p>
                    )}
                  </div>

                  {canDeleteItem && (
                    <button
                      type="button"
                      disabled={!backupExported || executing}
                      onClick={() =>
                        setPendingConfirm({
                          title: 'Remove Test / Demo Record',
                          message:
                            item.action === 'needs_manual_review'
                              ? `Record "${item.collection}/${item.id}" is flagged for manual review (${item.label}). Confirm you verified it is non-production test data before deleting.`
                              : `Permanently delete confirmed test/demo record "${item.collection}/${item.id}" (${item.label})?`,
                          confirmLabel: 'Confirm Delete',
                          items: [{ collection: item.collection, id: item.id }],
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 disabled:opacity-45 disabled:cursor-not-allowed rounded-lg shrink-0 self-start sm:self-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(pendingConfirm)}
        title={pendingConfirm?.title || 'Confirm Cleanup'}
        message={pendingConfirm?.message || ''}
        confirmLabel={pendingConfirm?.confirmLabel || 'Delete'}
        onConfirm={runConfirmedDeletion}
        onCancel={() => setPendingConfirm(null)}
      />
    </div>
  );
}
