import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Eye, HelpCircle, Phone, Mail, Trash2, X, XCircle } from 'lucide-react';
import {
  approveSubmissionAndCreatePropertyAdmin,
  deleteSubmissionAdmin,
  getAllSubmissionsAdmin,
  updateSubmissionReviewAdmin,
} from '../../admin/services/adminSubmissionService';
import type { LandownerSubmission, SubmissionReviewStatus } from '../../types/realEstate';
import { formatArea, formatCurrency, formatDate, generateReference } from '../../utils/formatters';
import { PropertyFormModal, type PropertyDraftInput } from '../../components/PropertyFormModal';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { ResilientImage } from '../../components/ResilientImage';
import { useAdminAuth } from '../../admin/context/AdminAuthContext';
import { sanitizeMailtoHref, sanitizeTelHref } from '../../utils/urlSecurity';
import { validateTextLength } from '../../utils/validation';

const PAGE_SIZE = 10;
type SubmissionSortKey = 'date_desc' | 'date_asc' | 'price_desc' | 'owner_asc';

export function AdminSubmissionsPage() {
  const { role } = useAdminAuth();
  const normalizedRole = String(role || 'admin').toLowerCase().replace('-', '_');
  const canConvertToProperty = normalizedRole !== 'support';
  const canDelete = normalizedRole === 'super_admin' || normalizedRole === 'admin';
  const [submissions, setSubmissions] = useState<LandownerSubmission[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | SubmissionReviewStatus>('all');
  const [sortBy, setSortBy] = useState<SubmissionSortKey>('date_desc');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<LandownerSubmission | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [actionError, setActionError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [approvalModalOpen, setApprovalModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<LandownerSubmission | null>(null);
  const submitLockRef = useRef(false);
  const notesRef = useRef<HTMLTextAreaElement>(null);

  const load = useCallback(async () => {
    try {
      setLoadError('');
      const data = await getAllSubmissionsAdmin();
      setSubmissions(data);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to load landowner submissions.'
      );
    }
  }, []);

  useEffect(() => {
    document.title = 'Landowner Submissions — PRIME HOUSING Admin';
    load();
  }, [load]);

  const openDetails = (sub: LandownerSubmission) => {
    setSelected(sub);
    setAdminNotes(sub.adminNotes || '');
    setActionError('');
    submitLockRef.current = false;
  };

  useEffect(() => {
    setPage(1);
  }, [statusFilter, search, sortBy]);

  const filtered = submissions
    .filter((s) => {
      if (statusFilter !== 'all' && s.reviewStatus !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          s.submissionRef.toLowerCase().includes(q) ||
          s.ownerName.toLowerCase().includes(q) ||
          s.location.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'date_asc') {
        return new Date(a.submittedAt || 0).getTime() - new Date(b.submittedAt || 0).getTime();
      }
      if (sortBy === 'price_desc') return Number(b.expectedPrice || 0) - Number(a.expectedPrice || 0);
      if (sortBy === 'owner_asc') return a.ownerName.localeCompare(b.ownerName);
      return new Date(b.submittedAt || 0).getTime() - new Date(a.submittedAt || 0).getTime();
    });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setLoadError('');
    try {
      await deleteSubmissionAdmin(deleteTarget.id);
      if (selected?.id === deleteTarget.id) setSelected(null);
      setDeleteTarget(null);
      await load();
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to delete submission.');
      setDeleteTarget(null);
    }
  };

  const handleRequestClarification = async () => {
    if (!selected || submitting || submitLockRef.current) return;
    const notesCheck = validateTextLength(adminNotes, 'Internal review notes', {
      required: true,
      min: 3,
      max: 2000,
    });
    if (!notesCheck.valid) {
      setActionError(
        adminNotes.trim()
          ? notesCheck.error || 'Internal review notes are invalid.'
          : 'Please enter internal notes describing what clarification is needed.'
      );
      notesRef.current?.focus();
      return;
    }
    submitLockRef.current = true;
    setSubmitting(true);
    try {
      const cleanNotes = notesCheck.normalized!;
      await updateSubmissionReviewAdmin(selected.id, 'clarification_requested', cleanNotes);
      setSelected((prev) =>
        prev ? { ...prev, reviewStatus: 'clarification_requested', adminNotes: cleanNotes } : null
      );
      setActionError('');
      await load();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update submission.');
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (!selected || submitting || submitLockRef.current) return;
    const notesCheck = validateTextLength(adminNotes, 'Rejection reason', {
      required: true,
      min: 3,
      max: 2000,
    });
    if (!notesCheck.valid) {
      setActionError(
        adminNotes.trim()
          ? notesCheck.error || 'Rejection reason is invalid.'
          : 'Please record an internal rejection reason in the notes field.'
      );
      notesRef.current?.focus();
      return;
    }
    submitLockRef.current = true;
    setSubmitting(true);
    try {
      const cleanNotes = notesCheck.normalized!;
      await updateSubmissionReviewAdmin(selected.id, 'rejected', cleanNotes);
      setSelected((prev) =>
        prev ? { ...prev, reviewStatus: 'rejected', adminNotes: cleanNotes } : null
      );
      setActionError('');
      await load();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to reject submission.');
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  const handleSaveNotesOnly = async () => {
    if (!selected || submitting || submitLockRef.current) return;
    const notesCheck = validateTextLength(adminNotes, 'Internal review notes', {
      required: false,
      max: 2000,
    });
    if (!notesCheck.valid) {
      setActionError(notesCheck.error || 'Internal review notes cannot exceed 2000 characters.');
      notesRef.current?.focus();
      return;
    }
    submitLockRef.current = true;
    setSubmitting(true);
    try {
      await updateSubmissionReviewAdmin(
        selected.id,
        selected.reviewStatus,
        notesCheck.normalized ?? ''
      );
      setActionError('');
      await load();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to save notes.');
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  const handleCreatePropertyFromApproval = async (
    propertyData: PropertyDraftInput,
    imageFiles: File[]
  ) => {
    if (!selected) return;
    await approveSubmissionAndCreatePropertyAdmin(
      selected.id,
      adminNotes.trim(),
      propertyData,
      imageFiles
    );
    setApprovalModalOpen(false);
    setSelected(null);
    await load();
  };

  const initialPropertyFromSubmission: Partial<PropertyDraftInput> | undefined = selected
    ? {
        title: `${selected.propertyType} in ${selected.location}`,
        propertyRef: generateReference('VLE'),
        propertyType: selected.propertyType,
        description: selected.description,
        location: selected.location,
        district: selected.districtTownVillage,
        town: selected.location,
        village: '',
        fullAddress: `${selected.districtTownVillage}, ${selected.location}`,
        area: selected.area,
        areaUnit: selected.areaUnit,
        price: selected.expectedPrice,
        roadAccess: selected.roadAccess,
        approvalDetails: selected.approvalDetails,
        features: [
          selected.roadAccess ? `Road Access: ${selected.roadAccess}` : '',
          selected.approvalDetails ? `Documentation: ${selected.approvalDetails}` : '',
        ].filter(Boolean),
        images: selected.images,
        isFeatured: false,
        status: 'draft',
      }
    : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#181826]">
            Landowner Submissions
          </h1>
          <p className="text-xs text-[#626078] mt-1">
            Review private landowner intake records, verify documentation, and convert approved parcels into listings.
          </p>
        </div>
      </div>

      {loadError && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {loadError}
        </div>
      )}

      {/* Filters */}
      <div className="bg-white border border-[#E5E3EC] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: 'all', label: 'All' },
              { key: 'pending', label: 'Pending' },
              { key: 'clarification_requested', label: 'Clarification' },
              { key: 'approved', label: 'Approved' },
              { key: 'rejected', label: 'Rejected' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                statusFilter === tab.key
                  ? 'bg-[#5B105C] text-white'
                  : 'bg-[#F7F6FA] text-[#3E3D52] hover:bg-[#E5E3EC]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SubmissionSortKey)}
            aria-label="Sort submissions"
            className="px-3 py-2 text-xs border border-[#D2CEDE] rounded-lg bg-[#F7F6FA] text-[#181826] focus:outline-none focus:border-[#5B105C]"
          >
            <option value="date_desc">Sort: Newest First</option>
            <option value="date_asc">Sort: Oldest First</option>
            <option value="price_desc">Sort: Expected Price</option>
            <option value="owner_asc">Sort: Landowner (A–Z)</option>
          </select>

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ref, owner, location..."
            className="px-3.5 py-2 text-xs border border-[#D2CEDE] rounded-lg w-full sm:w-64 focus:outline-none focus:border-[#5B105C]"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-[#E5E3EC] rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#626078]">
            No landowner submissions match your selected filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F6FA] text-[#626078] border-b border-[#E5E3EC]">
                <tr>
                  <th className="px-4 py-3 font-medium">Submission ID</th>
                  <th className="px-4 py-3 font-medium">Landowner</th>
                  <th className="px-4 py-3 font-medium">Phone</th>
                  <th className="px-4 py-3 font-medium">Location</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium text-right">Area</th>
                  <th className="px-4 py-3 font-medium text-right">Expected Price</th>
                  <th className="px-4 py-3 font-medium">Submitted</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E3EC]">
                {paginated.map((sub) => (
                  <tr key={sub.id} className="hover:bg-[#F7F6FA]/60">
                    <td className="px-4 py-3 font-mono text-[#5B105C]">{sub.submissionRef}</td>
                    <td className="px-4 py-3 font-medium text-[#181826]">{sub.ownerName}</td>
                    <td className="px-4 py-3 text-[#3E3D52]">{sub.phone}</td>
                    <td className="px-4 py-3 text-[#3E3D52]">{sub.location}</td>
                    <td className="px-4 py-3 text-[#626078]">{sub.propertyType}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatArea(sub.area, sub.areaUnit)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums font-medium">
                      {formatCurrency(sub.expectedPrice)}
                    </td>
                    <td className="px-4 py-3 text-[#626078] tabular-nums">
                      {formatDate(sub.submittedAt)}
                    </td>
                    <td className="px-4 py-3 capitalize font-medium text-[#3E3D52]">
                      {sub.reviewStatus.replace('_', ' ')}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openDetails(sub)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#5B105C] bg-[#F3EDF7] hover:bg-[#E6DCEF] rounded-md"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Review</span>
                        </button>
                        <button
                          type="button"
                          disabled={!canDelete}
                          onClick={() => setDeleteTarget(sub)}
                          aria-label={`Delete ${sub.submissionRef}`}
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
                  Showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length} submissions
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

      {/* Submission Review Modal */}
      {selected && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#13264F]/60 overflow-y-auto">
          <div className="w-full max-w-3xl bg-white border border-[#E5E3EC] rounded-xl shadow-2xl overflow-hidden my-8">
            <div className="px-6 py-4 border-b border-[#E5E3EC] flex items-center justify-between">
              <div>
                <p className="text-xs font-mono text-[#5B105C]">{selected.submissionRef}</p>
                <h2 className="font-display text-xl font-medium text-[#181826]">
                  Submission from {selected.ownerName}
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

            <div className="p-6 max-h-[78vh] overflow-y-auto space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-[#F7F6FA] border border-[#E5E3EC] text-xs">
                <div>
                  <p className="text-[#626078]">Landowner Contact</p>
                  <p className="text-sm font-semibold text-[#181826] mt-0.5">
                    {selected.ownerName}
                  </p>
                  <div className="flex flex-wrap gap-3 mt-1.5">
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
                  <p className="text-[#626078]">Parcel Summary</p>
                  <p className="text-sm font-medium text-[#181826] mt-0.5">
                    {selected.propertyType} · {formatArea(selected.area, selected.areaUnit)}
                  </p>
                  <p className="text-sm font-semibold text-[#5B105C] tabular-nums mt-0.5">
                    Expected: {formatCurrency(selected.expectedPrice)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="font-medium text-[#626078] mb-1">Location &amp; District</p>
                  <p className="text-sm text-[#181826]">
                    {selected.location} ({selected.districtTownVillage})
                  </p>
                </div>
                <div>
                  <p className="font-medium text-[#626078] mb-1">Road Access</p>
                  <p className="text-sm text-[#181826]">{selected.roadAccess || 'Not provided'}</p>
                </div>
                <div className="sm:col-span-2">
                  <p className="font-medium text-[#626078] mb-1">Approval &amp; Title Details</p>
                  <p className="text-sm text-[#181826]">
                    {selected.approvalDetails || 'Not provided'}
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <p className="font-medium text-[#626078] mb-1">Description</p>
                  <p className="text-sm text-[#3E3D52] leading-relaxed">{selected.description}</p>
                </div>
                {selected.additionalNotes && (
                  <div className="sm:col-span-2">
                    <p className="font-medium text-[#626078] mb-1">Landowner Notes</p>
                    <p className="text-sm text-[#3E3D52]">{selected.additionalNotes}</p>
                  </div>
                )}
              </div>

              {selected.images.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-[#626078] mb-2">Submitted Photos</p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {selected.images.map((img, i) => (
                      <div
                        key={i}
                        className="aspect-[4/3] rounded-lg overflow-hidden border border-[#E5E3EC]"
                      >
                        <ResilientImage
                          src={img}
                          alt={`Submitted photo ${i + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Internal Admin Notes */}
              <div className="pt-4 border-t border-[#E5E3EC] space-y-2">
                <label htmlFor="sub-admin-notes" className="block text-xs font-medium text-[#3E3D52]">
                  Internal Review Notes / Rejection Reason
                </label>
                <textarea
                  ref={notesRef}
                  id="sub-admin-notes"
                  rows={3}
                  maxLength={2000}
                  value={adminNotes}
                  onChange={(e) => {
                    setAdminNotes(e.target.value);
                    if (actionError) setActionError('');
                  }}
                  aria-invalid={Boolean(actionError)}
                  aria-describedby={actionError ? 'sub-admin-notes-error' : undefined}
                  placeholder="Record verification status, missing documents, or rejection reason..."
                  className={`w-full px-3.5 py-2 text-sm border rounded-lg focus:outline-none ${
                    actionError
                      ? 'border-red-500 focus:border-red-600'
                      : 'border-[#D2CEDE] focus:border-[#5B105C]'
                  }`}
                />
                {actionError && (
                  <p id="sub-admin-notes-error" role="alert" className="text-xs text-red-600">
                    {actionError}
                  </p>
                )}
              </div>

              {/* Decision Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleSaveNotesOnly}
                    className="px-3.5 py-2 text-xs font-medium text-[#3E3D52] bg-[#F7F6FA] hover:bg-[#E5E3EC] disabled:opacity-50 rounded-lg"
                  >
                    {submitting ? 'Saving...' : 'Save Notes'}
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleRequestClarification}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#9A6B2F] bg-amber-50 hover:bg-amber-100 disabled:opacity-50 rounded-lg"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>Request Clarification</span>
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleReject}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 disabled:opacity-50 rounded-lg"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!canConvertToProperty || submitting}
                  onClick={() => setApprovalModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#5B105C] hover:bg-[#460B47] disabled:opacity-45 disabled:cursor-not-allowed rounded-lg"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Approve &amp; Create Property Listing</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Property Creation Review Modal triggered on Approval */}
      <PropertyFormModal
        open={approvalModalOpen}
        heading="Review & Create Listing from Approved Submission"
        initialData={initialPropertyFromSubmission}
        submitLabel="Confirm & Save Property"
        onSave={handleCreatePropertyFromApproval}
        onClose={() => setApprovalModalOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Seller Submission"
        message={`Permanently delete submission ${deleteTarget?.submissionRef} from ${deleteTarget?.ownerName}?${
          deleteTarget?.convertedPropertyId
            ? ` Linked property (${deleteTarget.convertedPropertyId}) and its images will remain intact.`
            : ''
        }`}
        confirmLabel="Delete Submission"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
