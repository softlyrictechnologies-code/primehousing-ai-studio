import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Edit2,
  ExternalLink,
  Eye,
  FileEdit,
  FolderPlus,
  Globe,
  GlobeLock,
  Plus,
  Search,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import { useAdminAuth } from '../../admin/context/AdminAuthContext';
import {
  deleteMaintenanceAdmin,
  getAllMaintenanceAdmin,
  saveMaintenanceAdmin,
  saveMaintenanceCategoriesAdmin,
  updateMaintenanceOrderAdmin,
  updateMaintenanceStatusAdmin,
} from '../../admin/services/adminMaintenanceService';
import { getMaintenanceCategories } from '../../services/maintenanceService';
import { EMPTY_WEBSITE_CONTENT, getPublicSiteContent } from '../../services/publicSiteContent';
import type {
  MaintenanceRecord,
  MaintenanceRecordType,
  MaintenanceStatus,
  SiteMaintenanceConfig,
  WebsiteContent,
} from '../../types/realEstate';
import { formatDateTime } from '../../utils/formatters';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { MaintenanceFormModal } from '../../components/MaintenanceFormModal';
import { MaintenancePreviewModal } from '../../components/MaintenancePreviewModal';
import { ResilientImage } from '../../components/ResilientImage';
import { SiteDisplayModeControl } from '../../components/SiteDisplayModeControl';

export function AdminMaintenancePage() {
  const { role } = useAdminAuth();
  const normalizedRole = String(role || 'admin').toLowerCase().replace('-', '_');
  const canEdit = normalizedRole !== 'support';
  const canDelete = normalizedRole === 'super_admin' || normalizedRole === 'admin';

  const [records, setRecords] = useState<MaintenanceRecord[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [siteContent, setSiteContent] = useState<WebsiteContent>(EMPTY_WEBSITE_CONTENT);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | MaintenanceStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'all' | MaintenanceRecordType>('all');

  const [categoriesPanelOpen, setCategoriesPanelOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [savingCategories, setSavingCategories] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<MaintenanceRecord | null>(null);
  const [previewRecord, setPreviewRecord] = useState<MaintenanceRecord | null>(null);
  const [publishConfirmTarget, setPublishConfirmTarget] = useState<{
    record: MaintenanceRecord;
    nextStatus: MaintenanceStatus;
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MaintenanceRecord | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setActionError('');
    try {
      const [list, cats, publicContent] = await Promise.all([
        getAllMaintenanceAdmin(),
        getMaintenanceCategories(),
        getPublicSiteContent().catch(() => EMPTY_WEBSITE_CONTENT),
      ]);
      setRecords(list);
      setCategories(cats);
      setSiteContent(publicContent);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to load maintenance records.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Maintenance Management — PRIME HOUSING Admin';
    load();
  }, [load]);

  const counts = useMemo(
    () => ({
      total: records.length,
      published: records.filter((r) => r.status === 'published').length,
      draft: records.filter((r) => r.status === 'draft').length,
      unpublished: records.filter((r) => r.status === 'unpublished').length,
    }),
    [records]
  );

  const allCategoryChoices = useMemo(() => {
    const set = new Set<string>(categories);
    records.forEach((r) => {
      if (r.category) set.add(r.category);
    });
    return Array.from(set);
  }, [categories, records]);

  const filteredRecords = useMemo(
    () =>
      records.filter((r) => {
        if (statusFilter !== 'all' && r.status !== statusFilter) return false;
        if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
        if (typeFilter !== 'all' && r.recordType !== typeFilter) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          return (
            r.title.toLowerCase().includes(q) ||
            r.category.toLowerCase().includes(q) ||
            r.description.toLowerCase().includes(q) ||
            r.summary.toLowerCase().includes(q)
          );
        }
        return true;
      }),
    [records, statusFilter, categoryFilter, typeFilter, search]
  );

  const nextDisplayOrder = useMemo(() => {
    if (records.length === 0) return 1;
    return Math.max(...records.map((r) => r.displayOrder || 0)) + 1;
  }, [records]);

  const handleSaveRecord = async (
    payload: Partial<MaintenanceRecord>,
    previousRecord: MaintenanceRecord | null
  ) => {
    setActionError('');
    setNotice('');
    const saved = await saveMaintenanceAdmin(payload, previousRecord);
    if (saved.category && !categories.includes(saved.category)) {
      const updatedCats = await saveMaintenanceCategoriesAdmin([...categories, saved.category]);
      setCategories(updatedCats);
    }
    setNotice(
      `Maintenance record "${saved.title}" saved (${
        saved.status === 'published' ? 'Published Live' : 'Saved as Draft'
      }).`
    );
    await load();
    return saved;
  };

  const handleAddCategory = async (name: string) => {
    const clean = name.trim();
    if (!clean) return;
    if (categories.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      return;
    }
    setSavingCategories(true);
    try {
      const updated = await saveMaintenanceCategoriesAdmin([...categories, clean]);
      setCategories(updated);
      setNotice(`Category "${clean}" added.`);
    } finally {
      setSavingCategories(false);
    }
  };

  const handleRemoveCategory = async (target: string) => {
    if (categories.length <= 1) {
      setActionError('At least one maintenance category must remain configured.');
      return;
    }
    setSavingCategories(true);
    setActionError('');
    try {
      const updated = await saveMaintenanceCategoriesAdmin(
        categories.filter((c) => c !== target)
      );
      setCategories(updated);
      setNotice(`Category "${target}" removed.`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update categories.');
    } finally {
      setSavingCategories(false);
    }
  };

  const handleConfirmStatusChange = async () => {
    if (!publishConfirmTarget) return;
    const { record, nextStatus } = publishConfirmTarget;
    setActionError('');
    setNotice('');
    try {
      await updateMaintenanceStatusAdmin(record, nextStatus);
      setNotice(
        `"${record.title}" is now ${nextStatus === 'published' ? 'Published Live' : 'Unpublished'}.`
      );
      setPublishConfirmTarget(null);
      setPreviewRecord(null);
      await load();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to update publication status.'
      );
      setPublishConfirmTarget(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setActionError('');
    setNotice('');
    try {
      await deleteMaintenanceAdmin(deleteTarget);
      setNotice(`Maintenance record "${deleteTarget.title}" deleted.`);
      setDeleteTarget(null);
      await load();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to delete maintenance record.'
      );
      setDeleteTarget(null);
    }
  };

  const handleMoveOrder = async (record: MaintenanceRecord, direction: -1 | 1) => {
    const idx = records.findIndex((r) => r.id === record.id);
    const swapIdx = idx + direction;
    if (idx < 0 || swapIdx < 0 || swapIdx >= records.length) return;

    const reordered = [...records];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(swapIdx, 0, moved);

    const normalizedUpdates = reordered.map((item, position) => ({
      id: item.id,
      displayOrder: position + 1,
    }));

    setRecords(
      reordered.map((item, position) => ({
        ...item,
        displayOrder: position + 1,
      }))
    );

    try {
      await updateMaintenanceOrderAdmin(normalizedUpdates);
      setNotice(`Display order updated for "${record.title}".`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update display order.');
      await load();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#1F2937]">
            Maintenance Management
          </h1>
          <p className="text-xs sm:text-sm text-[#4B5563] mt-1">
            Create, preview, reorder, and publish maintenance services, announcements, and notices.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/maintenance"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F766E] bg-white border border-[#E7E0D8] hover:bg-[#EBF7F5] rounded-lg transition-colors whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            <span>View Public Page</span>
          </Link>

          {canEdit && (
            <>
              <button
                type="button"
                onClick={() => setCategoriesPanelOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0C2D6B] bg-white border border-[#E7E0D8] hover:bg-[#EEF3FA] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Manage Categories</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setEditingRecord(null);
                  setFormOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add Maintenance</span>
              </button>
            </>
          )}
        </div>
      </div>

      {!canEdit && (
        <div className="p-3.5 rounded-xl bg-[#FEF3E9] border border-[#F47C1C]/40 text-xs text-[#9A3412]">
          Signed in with Support access (read-only). Editor, Admin, or Super Admin access is required to create, modify, or publish maintenance content.
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700"
        >
          {actionError}
        </div>
      )}

      {notice && (
        <div className="p-4 rounded-xl bg-[#EBF7F5] border border-[#0F766E]/30 text-xs sm:text-sm text-[#0F766E] flex items-center justify-between gap-3">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice('')}
            aria-label="Dismiss notification"
            className="text-[#0F766E] hover:opacity-75 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Summary Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {[
          { label: 'Total Records', value: counts.total, tone: 'text-[#1F2937]' },
          { label: 'Published Live', value: counts.published, tone: 'text-[#0F766E]' },
          { label: 'Saved Drafts', value: counts.draft, tone: 'text-[#9A3412]' },
          { label: 'Unpublished', value: counts.unpublished, tone: 'text-[#4B5563]' },
          { label: 'Categories', value: allCategoryChoices.length, tone: 'text-[#0C2D6B]' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="p-4 bg-white border border-[#E7E0D8] rounded-xl"
          >
            <p className="text-xs text-[#4B5563]">{kpi.label}</p>
            <p className={`mt-1 text-2xl font-semibold tabular-nums ${kpi.tone}`}>{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Public Website Control (Main Website vs Maintenance Page) */}
      <SiteDisplayModeControl
        siteContent={siteContent}
        canEdit={canEdit}
        onUpdated={(nextConfig: SiteMaintenanceConfig) =>
          setSiteContent((prev) => ({ ...prev, siteMaintenance: nextConfig }))
        }
        onNotice={(msg) => setNotice(msg)}
        onError={(err) => setActionError(err)}
      />

      {/* Collapsible Categories Manager */}
      {categoriesPanelOpen && canEdit && (
        <div className="p-5 bg-white border border-[#E7E0D8] rounded-xl space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[#0C2D6B]">Maintenance Categories</h2>
              <p className="text-xs text-[#4B5563]">
                Add or organize categories available when creating maintenance services and notices.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCategoriesPanelOpen(false)}
              className="text-xs font-medium text-[#4B5563] hover:text-[#0C2D6B] cursor-pointer"
            >
              Hide
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={newCategoryName}
              maxLength={80}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="New category name (e.g., Drainage & Storm Water)"
              className="flex-1 min-w-[220px] px-3.5 py-2 text-sm border border-[#D1C9BF] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
            />
            <button
              type="button"
              disabled={savingCategories || !newCategoryName.trim()}
              onClick={async () => {
                await handleAddCategory(newCategoryName);
                setNewCategoryName('');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] disabled:opacity-50 rounded-lg cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add Category</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <div
                key={cat}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#FFF8F1] border border-[#E7E0D8] text-xs font-medium text-[#1F2937]"
              >
                <span>{cat}</span>
                {categories.length > 1 && (
                  <button
                    type="button"
                    disabled={savingCategories}
                    onClick={() => handleRemoveCategory(cat)}
                    aria-label={`Remove category ${cat}`}
                    className="text-[#6B7280] hover:text-red-700 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search & Filters */}
      <div className="p-4 bg-white border border-[#E7E0D8] rounded-xl flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#FFF8F1] border border-[#E7E0D8] rounded-lg">
          {(
            [
              { value: 'all', label: `All (${counts.total})` },
              { value: 'published', label: `Published (${counts.published})` },
              { value: 'draft', label: `Draft (${counts.draft})` },
              { value: 'unpublished', label: `Unpublished (${counts.unpublished})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === tab.value
                  ? 'bg-[#0C2D6B] text-white'
                  : 'text-[#4B5563] hover:text-[#0C2D6B]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[200px] flex-1 sm:flex-initial">
            <Search
              className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search maintenance..."
              aria-label="Search maintenance records"
              className="w-full pl-9 pr-3 py-2 text-xs border border-[#D1C9BF] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
            />
          </div>

          <select
            aria-label="Filter by maintenance type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | MaintenanceRecordType)}
            className="px-3 py-2 text-xs border border-[#D1C9BF] rounded-lg bg-white focus:outline-none focus:border-[#0C2D6B]"
          >
            <option value="all">All Types</option>
            <option value="service">Services</option>
            <option value="announcement">Announcements</option>
            <option value="notice">Important Notices</option>
          </select>

          <select
            aria-label="Filter by maintenance category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-[#D1C9BF] rounded-lg bg-white focus:outline-none focus:border-[#0C2D6B]"
          >
            <option value="all">All Categories</option>
            {allCategoryChoices.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Maintenance Records Table */}
      <div className="bg-white border border-[#E7E0D8] rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-14 rounded-lg bg-[#FFF8F1] animate-pulse" />
            ))}
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="size-12 rounded-xl bg-[#EEF3FA] text-[#0C2D6B] grid place-items-center mx-auto">
              <Wrench className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="font-display text-xl font-medium text-[#0C2D6B]">
              {records.length === 0
                ? 'No Maintenance Content Created Yet'
                : 'No Matching Maintenance Records'}
            </h2>
            <p className="text-xs sm:text-sm text-[#4B5563] max-w-md mx-auto">
              {records.length === 0
                ? 'Create maintenance services, announcements, or notices, preview them privately as drafts, and publish approved records when ready.'
                : 'Try adjusting your search query or status filters.'}
            </p>
            {records.length === 0 && canEdit && (
              <button
                type="button"
                onClick={() => {
                  setEditingRecord(null);
                  setFormOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] rounded-lg transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Create First Maintenance Record</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FFF8F1] border-b border-[#E7E0D8] text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">
                  <th className="py-3 px-4">Order</th>
                  <th className="py-3 px-4">Maintenance Information</th>
                  <th className="py-3 px-4">Category &amp; Type</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Updated</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E0D8] text-sm">
                {filteredRecords.map((record) => {
                  const fullIndex = records.findIndex((r) => r.id === record.id);
                  const isPublished = record.status === 'published';
                  const isUnpublished = record.status === 'unpublished';
                  const typeLabel =
                    record.recordType === 'announcement'
                      ? 'Announcement'
                      : record.recordType === 'notice'
                        ? 'Notice & Update'
                        : 'Service';

                  return (
                    <tr key={record.id} className="hover:bg-[#FFF8F1]/60 transition-colors">
                      {/* Order Controls */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-semibold text-[#0C2D6B] tabular-nums w-7">
                            #{record.displayOrder}
                          </span>
                          {canEdit && search.trim() === '' && statusFilter === 'all' && categoryFilter === 'all' && typeFilter === 'all' && (
                            <div className="flex flex-col gap-0.5">
                              <button
                                type="button"
                                disabled={fullIndex <= 0}
                                onClick={() => handleMoveOrder(record, -1)}
                                aria-label={`Move ${record.title} up`}
                                className="p-0.5 rounded text-[#4B5563] hover:text-[#0C2D6B] hover:bg-[#EEF3FA] disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={fullIndex >= records.length - 1}
                                onClick={() => handleMoveOrder(record, 1)}
                                aria-label={`Move ${record.title} down`}
                                className="p-0.5 rounded text-[#4B5563] hover:text-[#0C2D6B] hover:bg-[#EEF3FA] disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Thumbnail & Title */}
                      <td className="py-3.5 px-4 min-w-[260px]">
                        <div className="flex items-center gap-3">
                          <div className="w-14 h-10 rounded-lg overflow-hidden bg-[#EEF3FA] border border-[#E7E0D8] shrink-0">
                            {record.imageUrl ? (
                              <ResilientImage
                                src={record.imageUrl}
                                alt={record.title}
                                fallbackTitle={record.title}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full grid place-items-center text-[#0C2D6B]/50">
                                <Wrench className="w-4 h-4" aria-hidden="true" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-[#0C2D6B] truncate max-w-[280px]">
                              {record.title}
                            </p>
                            <p className="text-xs text-[#4B5563] truncate max-w-[280px]">
                              {record.summary || record.description}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Category & Type */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <p className="text-xs font-medium text-[#1F2937]">{record.category}</p>
                        <p className="text-[11px] text-[#0F766E]">{typeLabel}</p>
                      </td>

                      {/* Status Indicator */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold ${
                            isPublished
                              ? 'bg-[#EBF7F5] text-[#0F766E]'
                              : isUnpublished
                                ? 'bg-slate-100 text-[#4B5563]'
                                : 'bg-[#FEF3E9] text-[#9A3412]'
                          }`}
                        >
                          {isPublished ? (
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : isUnpublished ? (
                            <GlobeLock className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <FileEdit className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span>
                            {isPublished ? 'Published' : isUnpublished ? 'Unpublished' : 'Draft'}
                          </span>
                        </span>
                      </td>

                      {/* Timestamp */}
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs text-[#4B5563] tabular-nums">
                        {formatDateTime(record.updatedAt || record.createdAt)}
                      </td>

                      {/* Row Actions */}
                      <td className="py-3.5 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewRecord(record)}
                            title="Preview content"
                            aria-label={`Preview ${record.title}`}
                            className="p-2 rounded-lg text-[#0C2D6B] hover:bg-[#EEF3FA] transition-colors cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {canEdit && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingRecord(record);
                                  setFormOpen(true);
                                }}
                                title="Edit maintenance record"
                                aria-label={`Edit ${record.title}`}
                                className="p-2 rounded-lg text-[#0C2D6B] hover:bg-[#EEF3FA] transition-colors cursor-pointer"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>

                              {isPublished ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPublishConfirmTarget({
                                      record,
                                      nextStatus: 'unpublished',
                                    })
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#9A3412] bg-[#FEF3E9] hover:bg-[#FDE6D2] transition-colors cursor-pointer"
                                >
                                  <GlobeLock className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Unpublish</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPublishConfirmTarget({
                                      record,
                                      nextStatus: 'published',
                                    })
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D625B] transition-colors cursor-pointer"
                                >
                                  <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Publish</span>
                                </button>
                              )}
                            </>
                          )}

                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(record)}
                              title="Delete maintenance record"
                              aria-label={`Delete ${record.title}`}
                              className="p-2 rounded-lg text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      <MaintenanceFormModal
        open={formOpen}
        initialRecord={editingRecord}
        categories={allCategoryChoices}
        nextDisplayOrder={nextDisplayOrder}
        onAddCategory={handleAddCategory}
        onSave={handleSaveRecord}
        onClose={() => setFormOpen(false)}
      />

      {/* Preview Modal */}
      <MaintenancePreviewModal
        open={Boolean(previewRecord)}
        record={previewRecord}
        canPublish={canEdit}
        onClose={() => setPreviewRecord(null)}
        onEdit={(rec) => {
          setPreviewRecord(null);
          setEditingRecord(rec);
          setFormOpen(true);
        }}
        onRequestPublish={(rec) =>
          setPublishConfirmTarget({ record: rec, nextStatus: 'published' })
        }
        onRequestUnpublish={(rec) =>
          setPublishConfirmTarget({ record: rec, nextStatus: 'unpublished' })
        }
      />

      {/* Publish / Unpublish Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(publishConfirmTarget)}
        destructive={false}
        title={
          publishConfirmTarget?.nextStatus === 'published'
            ? 'Publish Maintenance Content?'
            : 'Unpublish Maintenance Content?'
        }
        message={
          publishConfirmTarget?.nextStatus === 'published'
            ? `"${publishConfirmTarget.record.title}" will immediately become visible on the public Maintenance page.`
            : `"${publishConfirmTarget?.record.title}" will be hidden from the public website while remaining saved in your admin records.`
        }
        confirmLabel={
          publishConfirmTarget?.nextStatus === 'published'
            ? 'Confirm Publish'
            : 'Confirm Unpublish'
        }
        onConfirm={handleConfirmStatusChange}
        onCancel={() => setPublishConfirmTarget(null)}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        destructive
        title="Delete Maintenance Record?"
        message={`This will permanently delete "${deleteTarget?.title}" and its uploaded image from storage. This action cannot be undone.`}
        confirmLabel="Delete Permanently"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
