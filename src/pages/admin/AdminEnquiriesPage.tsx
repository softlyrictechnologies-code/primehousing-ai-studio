import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Eye, Mail, Phone, Trash2, X } from 'lucide-react';
import {
  deleteContactMessageAdmin,
  deleteInquiryAdmin,
  getAllContactMessagesAdmin,
  getAllInquiriesAdmin,
  updateContactMessageAdmin,
  updateInquiryAdmin,
} from '../../admin/services/adminInquiryService';
import type { BuyerEnquiry, EnquiryStatus } from '../../types/realEstate';
import { formatDateTime } from '../../utils/formatters';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { useAdminAuth } from '../../admin/context/AdminAuthContext';
import { sanitizeMailtoHref, sanitizeTelHref } from '../../utils/urlSecurity';
import { validateEnum, validateTextLength } from '../../utils/validation';

const STATUS_OPTIONS: EnquiryStatus[] = ['New', 'Contacted', 'Follow-up Required', 'Closed'];
const PAGE_SIZE = 10;
type EnquirySortKey = 'date_desc' | 'date_asc' | 'name_asc' | 'status_asc';

export function AdminEnquiriesPage() {
  const { role } = useAdminAuth();
  const normalizedRole = String(role || 'admin').toLowerCase().replace('-', '_');
  const canDelete = normalizedRole === 'super_admin' || normalizedRole === 'admin';
  const [enquiries, setEnquiries] = useState<BuyerEnquiry[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | EnquiryStatus>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<EnquirySortKey>('date_desc');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<BuyerEnquiry | null>(null);
  const [editStatus, setEditStatus] = useState<EnquiryStatus>('New');
  const [followUpNotes, setFollowUpNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [modalError, setModalError] = useState('');
  const [notesError, setNotesError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<BuyerEnquiry | null>(null);
  const submitLockRef = useRef(false);
  const notesRef = useRef<HTMLTextAreaElement>(null);

  const load = useCallback(async () => {
    try {
      setError('');
      const [inqs, msgs] = await Promise.all([
        getAllInquiriesAdmin(),
        getAllContactMessagesAdmin().catch(() => []),
      ]);
      const combined = [...inqs, ...msgs].sort(
        (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      );
      setEnquiries(combined);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load enquiries.');
    }
  }, []);

  useEffect(() => {
    document.title = 'Buyer Enquiries — PRIME HOUSING Admin';
    load();
  }, [load]);

  const openEnquiry = (enq: BuyerEnquiry) => {
    setSelected(enq);
    setEditStatus(enq.enquiryStatus);
    setFollowUpNotes(enq.followUpNotes || '');
    setModalError('');
    setNotesError('');
    submitLockRef.current = false;
  };

  const handleSave = async () => {
    if (!selected || saving || submitLockRef.current) return;
    setModalError('');
    setNotesError('');

    const statusCheck = validateEnum(editStatus, STATUS_OPTIONS, 'enquiry status');
    if (!statusCheck.valid) {
      setModalError(statusCheck.error || 'Select a valid enquiry status.');
      return;
    }

    const notesCheck = validateTextLength(followUpNotes, 'Follow-up notes', {
      required: false,
      max: 2000,
    });
    if (!notesCheck.valid) {
      setNotesError(notesCheck.error || 'Follow-up notes cannot exceed 2000 characters.');
      setModalError(notesCheck.error || 'Follow-up notes cannot exceed 2000 characters.');
      notesRef.current?.focus();
      return;
    }

    submitLockRef.current = true;
    setSaving(true);
    setError('');
    try {
      const cleanNotes = notesCheck.normalized ?? '';
      if (selected.isContactMessage) {
        await updateContactMessageAdmin(selected.id, editStatus, cleanNotes);
      } else {
        await updateInquiryAdmin(selected.id, editStatus, cleanNotes);
      }
      setSelected(null);
      await load();
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Unable to update enquiry.');
    } finally {
      submitLockRef.current = false;
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setError('');
    try {
      if (deleteTarget.isContactMessage) {
        await deleteContactMessageAdmin(deleteTarget.id);
      } else {
        await deleteInquiryAdmin(deleteTarget.id);
      }
      if (selected?.id === deleteTarget.id) setSelected(null);
      setDeleteTarget(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete enquiry.');
      setDeleteTarget(null);
    }
  };

  const projectFilterOptions = Array.from(
    new Map(
      enquiries
        .filter((e) => e.projectName || e.projectId || e.enquiryType === 'project')
        .map((e) => [
          e.projectId || e.projectSlug || e.projectName || 'project',
          e.projectName || e.propertyTitle,
        ])
    ).entries()
  );

  useEffect(() => {
    setPage(1);
  }, [statusFilter, sourceFilter, search, sortBy]);

  const filtered = enquiries
    .filter((e) => {
      if (statusFilter !== 'all' && e.enquiryStatus !== statusFilter) return false;
      if (sourceFilter === 'projects_only') {
        if (!(e.projectId || e.projectName || e.enquiryType === 'project')) return false;
      } else if (sourceFilter !== 'all') {
        const key = e.projectId || e.projectSlug || e.projectName || '';
        if (key !== sourceFilter) return false;
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          e.enquiryRef.toLowerCase().includes(q) ||
          e.buyerName.toLowerCase().includes(q) ||
          e.propertyTitle.toLowerCase().includes(q) ||
          (e.projectName || '').toLowerCase().includes(q) ||
          (e.enquiryCategory || '').toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'date_asc') {
        return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
      }
      if (sortBy === 'name_asc') return a.buyerName.localeCompare(b.buyerName);
      if (sortBy === 'status_asc') return a.enquiryStatus.localeCompare(b.enquiryStatus);
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#181826]">
          Buyer &amp; Contact Enquiries
        </h1>
        <p className="text-xs text-[#626078] mt-1">
          Track buyer questions, log follow-up notes, and update enquiry progress.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="bg-white border border-[#E5E3EC] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', ...STATUS_OPTIONS] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                statusFilter === status
                  ? 'bg-[#5B105C] text-white'
                  : 'bg-[#F7F6FA] text-[#3E3D52] hover:bg-[#E5E3EC]'
              }`}
            >
              {status === 'all' ? 'All' : status}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            aria-label="Filter by source or project"
            className="px-3 py-2 text-xs border border-[#D2CEDE] rounded-lg bg-[#F7F6FA] text-[#181826] focus:outline-none focus:border-[#5B105C]"
          >
            <option value="all">All Sources</option>
            <option value="projects_only">All Project Enquiries</option>
            {projectFilterOptions.map(([key, label]) => (
              <option key={key} value={key}>
                Project: {label}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as EnquirySortKey)}
            aria-label="Sort enquiries"
            className="px-3 py-2 text-xs border border-[#D2CEDE] rounded-lg bg-[#F7F6FA] text-[#181826] focus:outline-none focus:border-[#5B105C]"
          >
            <option value="date_desc">Sort: Newest First</option>
            <option value="date_asc">Sort: Oldest First</option>
            <option value="name_asc">Sort: Buyer Name (A–Z)</option>
            <option value="status_asc">Sort: Status</option>
          </select>

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ref, buyer, property or project..."
            className="px-3.5 py-2 text-xs border border-[#D2CEDE] rounded-lg w-full sm:w-64 focus:outline-none focus:border-[#5B105C]"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-[#E5E3EC] rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#626078]">
            No enquiries match your current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F6FA] text-[#626078] border-b border-[#E5E3EC]">
                <tr>
                  <th className="px-4 py-3 font-medium">Enquiry ID</th>
                  <th className="px-4 py-3 font-medium">Buyer</th>
                  <th className="px-4 py-3 font-medium">Phone</th>
                  <th className="px-4 py-3 font-medium">Related Property</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E3EC]">
                {paginated.map((enq) => (
                  <tr key={enq.id} className="hover:bg-[#F7F6FA]/60">
                    <td className="px-4 py-3 font-mono text-[#5B105C]">{enq.enquiryRef}</td>
                    <td className="px-4 py-3 font-medium text-[#181826]">{enq.buyerName}</td>
                    <td className="px-4 py-3 text-[#3E3D52]">{enq.phone}</td>
                    <td className="px-4 py-3 text-[#3E3D52] max-w-[240px]">
                      <p className="truncate font-medium text-[#181826]">
                        {enq.projectName || enq.propertyTitle}
                      </p>
                      {(enq.enquiryCategory || enq.enquiryType === 'project') && (
                        <p className="text-[11px] text-[#5B105C] truncate">
                          {enq.enquiryCategory || 'Project Enquiry'}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[#626078] tabular-nums">
                      {formatDateTime(enq.createdAt)}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#181826]">{enq.enquiryStatus}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEnquiry(enq)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#5B105C] bg-[#F3EDF7] hover:bg-[#E6DCEF] rounded-md"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Manage</span>
                        </button>
                        <button
                          type="button"
                          disabled={!canDelete}
                          onClick={() => setDeleteTarget(enq)}
                          aria-label={`Delete ${enq.enquiryRef}`}
                          className="p-1.5 rounded-md text-[#626078] hover:bg-red-50 hover:text-red-700 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {totalPages > 1 && (
              <div className="px-4 py-3 border-t border-[#E5E3EC] bg-[#F7F6FA] flex items-center justify-between text-xs text-[#626078]">
                <span>
                  Showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length} enquiries
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1 rounded-md border border-[#D2CEDE] bg-white text-[#181826] disabled:opacity-45"
                  >
                    Previous
                  </button>
                  <span className="tabular-nums font-medium text-[#181826]">
                    Page {safePage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="px-3 py-1 rounded-md border border-[#D2CEDE] bg-white text-[#181826] disabled:opacity-45"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Enquiry Detail & Follow-up Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#13264F]/60">
          <div className="w-full max-w-xl bg-white border border-[#E5E3EC] rounded-xl shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E3EC] flex items-center justify-between">
              <div>
                <p className="text-xs font-mono text-[#5B105C]">{selected.enquiryRef}</p>
                <h2 className="font-display text-xl font-medium text-[#181826]">
                  Enquiry from {selected.buyerName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg text-[#626078] hover:bg-[#F7F6FA]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 text-sm">
              <div className="p-4 rounded-xl bg-[#F7F6FA] border border-[#E5E3EC] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-medium text-[#181826]">
                      {selected.projectName || selected.propertyTitle}
                    </span>
                    {selected.enquiryCategory && (
                      <p className="text-xs text-[#5B105C] mt-0.5">{selected.enquiryCategory}</p>
                    )}
                  </div>
                  {selected.projectSlug ? (
                    <Link
                      to={`/projects/${selected.projectSlug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#5B105C] hover:underline"
                    >
                      <span>View Project</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  ) : selected.propertyId ? (
                    <Link
                      to={`/properties/${selected.propertyId}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#5B105C] hover:underline"
                    >
                      <span>View Property</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-4 text-xs">
                  {sanitizeTelHref(selected.phone) ? (
                    <a
                      href={sanitizeTelHref(selected.phone)}
                      className="inline-flex items-center gap-1 text-[#5B105C] hover:underline font-medium"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>{selected.phone}</span>
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[#3E3D52] font-medium">
                      <Phone className="w-3.5 h-3.5" />
                      <span>{selected.phone}</span>
                    </span>
                  )}
                  {selected.email &&
                    (sanitizeMailtoHref(selected.email) ? (
                      <a
                        href={sanitizeMailtoHref(selected.email)}
                        className="inline-flex items-center gap-1 text-[#5B105C] hover:underline font-medium"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>{selected.email}</span>
                      </a>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[#3E3D52] font-medium">
                        <Mail className="w-3.5 h-3.5" />
                        <span>{selected.email}</span>
                      </span>
                    ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-[#626078] mb-1">Buyer Message</p>
                <p className="text-sm text-[#181826] leading-relaxed bg-[#F7F6FA] p-3.5 rounded-lg">
                  {selected.message}
                </p>
              </div>

              {modalError && (
                <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {modalError}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#3E3D52] mb-1">
                  Enquiry Status
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {STATUS_OPTIONS.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        setEditStatus(st);
                        setModalError('');
                      }}
                      className={`px-2.5 py-2 text-xs font-medium rounded-lg border transition-colors ${
                        editStatus === st
                          ? 'bg-[#5B105C] text-white border-[#5B105C]'
                          : 'bg-white text-[#3E3D52] border-[#D2CEDE] hover:bg-[#F7F6FA]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="admin-followup-notes" className="block text-xs font-medium text-[#3E3D52] mb-1">
                  Follow-up Notes
                </label>
                <textarea
                  ref={notesRef}
                  id="admin-followup-notes"
                  rows={3}
                  maxLength={2000}
                  value={followUpNotes}
                  onChange={(e) => {
                    setFollowUpNotes(e.target.value);
                    if (notesError) setNotesError('');
                    if (modalError) setModalError('');
                  }}
                  onBlur={() => {
                    const check = validateTextLength(followUpNotes, 'Follow-up notes', {
                      required: false,
                      max: 2000,
                    });
                    setNotesError(check.valid ? '' : check.error || '');
                  }}
                  aria-invalid={Boolean(notesError)}
                  aria-describedby={notesError ? 'admin-followup-notes-error' : undefined}
                  placeholder="Record call outcomes, scheduled site visits, or document requests..."
                  className={`w-full px-3.5 py-2 text-sm border rounded-lg focus:outline-none ${
                    notesError
                      ? 'border-red-500 focus:border-red-600'
                      : 'border-[#D2CEDE] focus:border-[#5B105C]'
                  }`}
                />
                {notesError && (
                  <p id="admin-followup-notes-error" className="mt-1 text-xs text-red-600">
                    {notesError}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="px-4 py-2 text-xs font-medium text-[#3E3D52] hover:bg-[#F7F6FA] rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSave}
                  className="px-5 py-2 text-xs font-medium text-white bg-[#5B105C] hover:bg-[#460B47] disabled:opacity-50 rounded-lg"
                >
                  {saving ? 'Saving...' : 'Update Enquiry'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Enquiry"
        message={`Permanently delete enquiry ${deleteTarget?.enquiryRef} from ${deleteTarget?.buyerName}?`}
        confirmLabel="Delete"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
