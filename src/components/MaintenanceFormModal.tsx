import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Eye, Globe, ImagePlus, Loader2, Plus, Save, Trash2, X } from 'lucide-react';
import {
  DEFAULT_MAINTENANCE_CATEGORIES,
  slugifyMaintenanceTitle,
} from '../services/maintenanceService';
import { uploadMaintenanceImage } from '../services/storageService';
import type {
  MaintenanceRecord,
  MaintenanceRecordType,
  MaintenanceStatus,
} from '../types/realEstate';
import { ConfirmDialog } from './ConfirmDialog';
import { MaintenancePreviewModal } from './MaintenancePreviewModal';
import { ResilientImage } from './ResilientImage';

interface MaintenanceFormModalProps {
  open: boolean;
  initialRecord: MaintenanceRecord | null;
  categories: string[];
  nextDisplayOrder: number;
  onAddCategory: (categoryName: string) => Promise<void>;
  onSave: (
    data: Partial<MaintenanceRecord>,
    previousRecord: MaintenanceRecord | null
  ) => Promise<MaintenanceRecord>;
  onClose: () => void;
}

interface FormState {
  title: string;
  slug: string;
  category: string;
  recordType: MaintenanceRecordType;
  summary: string;
  description: string;
  imageUrl: string;
  imageStoragePath: string;
  displayOrder: string;
  effectiveDate: string;
  contactPhone: string;
  contactEmail: string;
}

function toFormState(
  record: MaintenanceRecord | null,
  categories: string[],
  nextDisplayOrder: number
): FormState {
  return {
    title: record?.title || '',
    slug: record?.slug || '',
    category: record?.category || categories[0] || DEFAULT_MAINTENANCE_CATEGORIES[0],
    recordType: record?.recordType || 'service',
    summary: record?.summary || '',
    description: record?.description || '',
    imageUrl: record?.imageUrl || '',
    imageStoragePath: record?.imageStoragePath || '',
    displayOrder: String(record?.displayOrder ?? nextDisplayOrder),
    effectiveDate: record?.effectiveDate || '',
    contactPhone: record?.contactPhone || '',
    contactEmail: record?.contactEmail || '',
  };
}

export function MaintenanceFormModal({
  open,
  initialRecord,
  categories,
  nextDisplayOrder,
  onAddCategory,
  onSave,
  onClose,
}: MaintenanceFormModalProps) {
  const [form, setForm] = useState<FormState>(() =>
    toFormState(initialRecord, categories, nextDisplayOrder)
  );
  const [slugTouched, setSlugTouched] = useState(Boolean(initialRecord?.slug));
  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [publishConfirmOpen, setPublishConfirmOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(toFormState(initialRecord, categories, nextDisplayOrder));
    setSlugTouched(Boolean(initialRecord?.slug));
    setNewCategoryInput('');
    setUploading(false);
    setUploadProgress(0);
    setSubmitting(false);
    setError('');
    setPreviewOpen(false);
    setPublishConfirmOpen(false);
  }, [open, initialRecord, categories, nextDisplayOrder]);

  if (!open) return null;

  const isEditingPublished = initialRecord?.status === 'published';

  const handleTitleChange = (val: string) => {
    setForm((prev) => ({
      ...prev,
      title: val,
      slug: slugTouched ? prev.slug : slugifyMaintenanceTitle(val),
    }));
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError('');
    setUploading(true);
    setUploadProgress(0);
    try {
      const targetId = initialRecord?.id || slugifyMaintenanceTitle(form.title || 'temp') || 'temp';
      const { downloadUrl, storagePath } = await uploadMaintenanceImage(
        file,
        targetId,
        setUploadProgress
      );
      setForm((prev) => ({
        ...prev,
        imageUrl: downloadUrl,
        imageStoragePath: storagePath,
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload maintenance image.');
    } finally {
      setUploading(false);
    }
  };

  const handleCreateCategory = async () => {
    const clean = newCategoryInput.trim();
    if (!clean) return;
    setAddingCategory(true);
    setError('');
    try {
      await onAddCategory(clean);
      setForm((prev) => ({ ...prev, category: clean }));
      setNewCategoryInput('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add category.');
    } finally {
      setAddingCategory(false);
    }
  };

  const validateBeforeSubmit = (): boolean => {
    if (form.title.trim().length < 2) {
      setError('Please enter a maintenance title (at least 2 characters).');
      return false;
    }
    if (form.category.trim().length < 2) {
      setError('Please choose or add a maintenance category.');
      return false;
    }
    if (form.description.trim().length < 5) {
      setError('Please enter a detailed maintenance description (at least 5 characters).');
      return false;
    }
    const orderNum = Number(form.displayOrder);
    if (!Number.isFinite(orderNum) || orderNum < 0 || orderNum > 10000) {
      setError('Display order must be a number between 0 and 10000.');
      return false;
    }
    return true;
  };

  const buildPayload = (status: MaintenanceStatus): Partial<MaintenanceRecord> => ({
    id: initialRecord?.id,
    title: form.title.trim(),
    slug: slugifyMaintenanceTitle(form.slug || form.title),
    category: form.category.trim(),
    recordType: form.recordType,
    summary: form.summary.trim(),
    description: form.description.trim(),
    imageUrl: form.imageUrl.trim(),
    imageStoragePath: form.imageStoragePath.trim(),
    displayOrder: Math.max(0, Math.floor(Number(form.displayOrder) || 1)),
    effectiveDate: form.effectiveDate.trim(),
    contactPhone: form.contactPhone.trim(),
    contactEmail: form.contactEmail.trim(),
    status,
  });

  const submitWithStatus = async (status: MaintenanceStatus) => {
    if (!validateBeforeSubmit()) return;
    setError('');
    setSubmitting(true);
    try {
      await onSave(buildPayload(status), initialRecord);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save maintenance record.');
    } finally {
      setSubmitting(false);
      setPublishConfirmOpen(false);
    }
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitWithStatus('draft');
  };

  const previewRecord: MaintenanceRecord = {
    id: initialRecord?.id || 'preview',
    title: form.title.trim() || 'Untitled Maintenance Record',
    slug: slugifyMaintenanceTitle(form.slug || form.title || 'preview'),
    category: form.category.trim() || DEFAULT_MAINTENANCE_CATEGORIES[0],
    recordType: form.recordType,
    summary: form.summary.trim(),
    description: form.description.trim() || 'Description preview will appear here.',
    imageUrl: form.imageUrl.trim(),
    imageStoragePath: form.imageStoragePath.trim(),
    status: initialRecord?.status || 'draft',
    published: initialRecord?.status === 'published',
    displayOrder: Math.max(0, Math.floor(Number(form.displayOrder) || 1)),
    effectiveDate: form.effectiveDate.trim(),
    contactPhone: form.contactPhone.trim(),
    contactEmail: form.contactEmail.trim(),
    createdAt: initialRecord?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    publishedAt: initialRecord?.publishedAt || null,
  };

  const categoryChoices = Array.from(
    new Set([
      ...categories,
      ...(form.category && !categories.includes(form.category) ? [form.category] : []),
    ])
  );

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="maintenance-form-modal-title"
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071A40]/60 backdrop-blur-xs"
        onClick={onClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-3xl max-h-[92vh] flex flex-col bg-white border border-[#E7E0D8] rounded-2xl shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="px-6 py-4 border-b border-[#E7E0D8] bg-[#FFF8F1] flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#0F766E]">
                {initialRecord ? 'Edit Maintenance Content' : 'Create Maintenance Content'}
              </p>
              <h2
                id="maintenance-form-modal-title"
                className="font-display text-xl font-medium text-[#0C2D6B]"
              >
                {initialRecord ? initialRecord.title : 'New Maintenance Service / Notice'}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close maintenance editor"
              className="size-9 rounded-lg border border-[#E7E0D8] bg-white text-[#4B5563] hover:text-[#0C2D6B] grid place-items-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body */}
          <form onSubmit={handleFormSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
            {error && (
              <div
                role="alert"
                className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700"
              >
                {error}
              </div>
            )}

            {/* Record Type Segmented Control */}
            <div>
              <span className="block text-xs font-semibold text-[#374151] mb-2">
                Content Type
              </span>
              <div className="inline-flex flex-wrap gap-1.5 p-1 bg-[#FFF8F1] border border-[#E7E0D8] rounded-lg">
                {(
                  [
                    { value: 'service', label: 'Maintenance Service' },
                    { value: 'announcement', label: 'Announcement' },
                    { value: 'notice', label: 'Important Notice / Update' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, recordType: opt.value }))}
                    className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      form.recordType === opt.value
                        ? 'bg-[#0C2D6B] text-white'
                        : 'text-[#4B5563] hover:text-[#0C2D6B]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Title & Slug */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="maint-title"
                  className="block text-xs font-semibold text-[#374151] mb-1.5"
                >
                  Title <span className="text-red-600">*</span>
                </label>
                <input
                  id="maint-title"
                  type="text"
                  value={form.title}
                  maxLength={160}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="e.g., Layout Road & Drainage Upkeep"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D1C9BF] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
                />
              </div>

              <div>
                <label
                  htmlFor="maint-slug"
                  className="block text-xs font-semibold text-[#374151] mb-1.5"
                >
                  URL Slug
                </label>
                <input
                  id="maint-slug"
                  type="text"
                  value={form.slug}
                  maxLength={160}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setForm((prev) => ({ ...prev, slug: e.target.value }));
                  }}
                  placeholder="auto-generated-from-title"
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#D1C9BF] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
                />
              </div>
            </div>

            {/* Category & Quick Add + Display Order */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-5">
                <label
                  htmlFor="maint-category"
                  className="block text-xs font-semibold text-[#374151] mb-1.5"
                >
                  Category <span className="text-red-600">*</span>
                </label>
                <select
                  id="maint-category"
                  value={form.category}
                  onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D1C9BF] rounded-lg bg-white focus:outline-none focus:border-[#0C2D6B]"
                >
                  {categoryChoices.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-5">
                <label
                  htmlFor="maint-new-category"
                  className="block text-xs font-semibold text-[#374151] mb-1.5"
                >
                  Add New Category
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="maint-new-category"
                    type="text"
                    value={newCategoryInput}
                    maxLength={80}
                    onChange={(e) => setNewCategoryInput(e.target.value)}
                    placeholder="e.g., Solar Street Lighting"
                    className="flex-1 min-w-0 px-3 py-2.5 text-sm border border-[#D1C9BF] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
                  />
                  <button
                    type="button"
                    disabled={addingCategory || !newCategoryInput.trim()}
                    onClick={handleCreateCategory}
                    className="inline-flex items-center gap-1 px-3 py-2.5 text-xs font-semibold text-[#0C2D6B] bg-[#EEF3FA] hover:bg-[#E2EAF7] disabled:opacity-50 rounded-lg cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add</span>
                  </button>
                </div>
              </div>

              <div className="md:col-span-2">
                <label
                  htmlFor="maint-order"
                  className="block text-xs font-semibold text-[#374151] mb-1.5"
                >
                  Order
                </label>
                <input
                  id="maint-order"
                  type="number"
                  min={0}
                  max={10000}
                  value={form.displayOrder}
                  onChange={(e) => setForm((prev) => ({ ...prev, displayOrder: e.target.value }))}
                  className="w-full px-3 py-2.5 text-sm tabular-nums border border-[#D1C9BF] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
                />
              </div>
            </div>

            {/* Summary & Effective Date */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-8">
                <label
                  htmlFor="maint-summary"
                  className="block text-xs font-semibold text-[#374151] mb-1.5"
                >
                  Short Summary / Highlight (Optional)
                </label>
                <input
                  id="maint-summary"
                  type="text"
                  value={form.summary}
                  maxLength={300}
                  onChange={(e) => setForm((prev) => ({ ...prev, summary: e.target.value }))}
                  placeholder="Concise one-line overview for cards and banners"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D1C9BF] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
                />
              </div>
              <div className="md:col-span-4">
                <label
                  htmlFor="maint-effective-date"
                  className="block text-xs font-semibold text-[#374151] mb-1.5"
                >
                  Schedule / Effective Date
                </label>
                <input
                  id="maint-effective-date"
                  type="text"
                  value={form.effectiveDate}
                  maxLength={60}
                  onChange={(e) => setForm((prev) => ({ ...prev, effectiveDate: e.target.value }))}
                  placeholder="e.g., Monthly / 05 Jan 2027"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D1C9BF] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
                />
              </div>
            </div>

            {/* Full Description */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="maint-description"
                  className="block text-xs font-semibold text-[#374151]"
                >
                  Description &amp; Service Details <span className="text-red-600">*</span>
                </label>
                <span className="text-[11px] text-[#6B7280] tabular-nums">
                  {form.description.length} / 5000
                </span>
              </div>
              <textarea
                id="maint-description"
                rows={5}
                value={form.description}
                maxLength={5000}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Describe maintenance scope, inspection schedule, notice details, or landowner support procedures..."
                className="w-full px-3.5 py-2.5 text-sm border border-[#D1C9BF] rounded-lg focus:outline-none focus:border-[#0C2D6B] leading-relaxed"
              />
            </div>

            {/* Image Upload & Preview */}
            <div className="p-4 rounded-xl bg-[#FFF8F1] border border-[#E7E0D8] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#0C2D6B]">Maintenance Image</p>
                  <p className="text-[11px] text-[#4B5563]">
                    Upload JPEG, PNG, or WebP (max 5 MB) to Firebase Storage, or provide an image URL.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] rounded-lg cursor-pointer transition-colors">
                    {uploading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{uploading ? `Uploading ${uploadProgress}%` : 'Upload Image'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageUpload}
                      disabled={uploading}
                      className="sr-only"
                    />
                  </label>

                  {form.imageUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, imageUrl: '', imageStoragePath: '' }))
                      }
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>

              {form.imageUrl && (
                <div className="aspect-[16/9] max-h-52 w-full rounded-lg overflow-hidden border border-[#E7E0D8] bg-white">
                  <ResilientImage
                    src={form.imageUrl}
                    alt={form.title || 'Maintenance preview'}
                    fallbackTitle={form.title || 'Maintenance Image'}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="maint-image-url"
                  className="block text-[11px] font-medium text-[#4B5563] mb-1"
                >
                  Image URL (Optional direct path or Firebase URL)
                </label>
                <input
                  id="maint-image-url"
                  type="text"
                  value={form.imageUrl}
                  maxLength={2000}
                  onChange={(e) => setForm((prev) => ({ ...prev, imageUrl: e.target.value }))}
                  placeholder="https://... or /assets/..."
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#D1C9BF] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
                />
              </div>
            </div>

            {/* Optional Record-Specific Contact Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="maint-phone"
                  className="block text-xs font-semibold text-[#374151] mb-1.5"
                >
                  Contact Phone (Optional Override)
                </label>
                <input
                  id="maint-phone"
                  type="tel"
                  value={form.contactPhone}
                  maxLength={40}
                  onChange={(e) => setForm((prev) => ({ ...prev, contactPhone: e.target.value }))}
                  placeholder="Uses official office phone if blank"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D1C9BF] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
                />
              </div>
              <div>
                <label
                  htmlFor="maint-email"
                  className="block text-xs font-semibold text-[#374151] mb-1.5"
                >
                  Contact Email (Optional Override)
                </label>
                <input
                  id="maint-email"
                  type="email"
                  value={form.contactEmail}
                  maxLength={254}
                  onChange={(e) => setForm((prev) => ({ ...prev, contactEmail: e.target.value }))}
                  placeholder="Uses official office email if blank"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D1C9BF] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
                />
              </div>
            </div>

            {/* Footer Action Controls */}
            <div className="pt-4 border-t border-[#E7E0D8] flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#0C2D6B] bg-[#EEF3FA] hover:bg-[#E2EAF7] rounded-lg transition-colors cursor-pointer"
              >
                <Eye className="w-4 h-4" aria-hidden="true" />
                <span>Preview Changes</span>
              </button>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="px-4 py-2.5 text-xs font-semibold text-[#4B5563] bg-[#FFF8F1] hover:bg-[#E7E0D8] rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting || uploading}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#9A3412] bg-[#FEF3E9] border border-[#F47C1C]/40 hover:bg-[#FDE6D2] disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{submitting ? 'Saving...' : 'Save as Draft'}</span>
                </button>

                <button
                  type="button"
                  disabled={submitting || uploading}
                  onClick={() => {
                    if (validateBeforeSubmit()) {
                      setPublishConfirmOpen(true);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D625B] disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                >
                  <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isEditingPublished ? 'Update & Publish Live' : 'Publish Live'}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      <MaintenancePreviewModal
        open={previewOpen}
        record={previewRecord}
        onClose={() => setPreviewOpen(false)}
      />

      <ConfirmDialog
        open={publishConfirmOpen}
        destructive={false}
        title={isEditingPublished ? 'Update Published Maintenance Content?' : 'Publish Maintenance Content Live?'}
        message={`"${form.title.trim() || 'This maintenance record'}" will immediately appear on the public Maintenance page.`}
        confirmLabel={isEditingPublished ? 'Update & Publish' : 'Confirm Publish'}
        onConfirm={() => submitWithStatus('published')}
        onCancel={() => setPublishConfirmOpen(false)}
      />
    </>
  );
}
