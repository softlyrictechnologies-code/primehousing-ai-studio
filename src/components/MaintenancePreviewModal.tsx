import { BellRing, Calendar, CheckCircle2, Edit2, Eye, Globe, GlobeLock, Mail, Megaphone, Phone, Wrench, X } from 'lucide-react';
import type { MaintenanceRecord } from '../types/realEstate';
import { ResilientImage } from './ResilientImage';

interface MaintenancePreviewModalProps {
  open: boolean;
  record: MaintenanceRecord | null;
  canPublish?: boolean;
  onClose: () => void;
  onEdit?: (record: MaintenanceRecord) => void;
  onRequestPublish?: (record: MaintenanceRecord) => void;
  onRequestUnpublish?: (record: MaintenanceRecord) => void;
}

export function MaintenancePreviewModal({
  open,
  record,
  canPublish = false,
  onClose,
  onEdit,
  onRequestPublish,
  onRequestUnpublish,
}: MaintenancePreviewModalProps) {
  if (!open || !record) return null;

  const isPublished = record.status === 'published';
  const isUnpublished = record.status === 'unpublished';
  const typeLabel =
    record.recordType === 'announcement'
      ? 'Maintenance Announcement'
      : record.recordType === 'notice'
        ? 'Important Notice & Update'
        : 'Maintenance Service';

  const TypeIcon =
    record.recordType === 'announcement'
      ? Megaphone
      : record.recordType === 'notice'
        ? BellRing
        : Wrench;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="maintenance-preview-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071A40]/65 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[90vh] flex flex-col bg-white border border-[#E7E0D8] rounded-2xl shadow-2xl overflow-hidden"
      >
        {/* Top Modal Header */}
        <div className="px-6 py-4 border-b border-[#E7E0D8] bg-[#FFF8F1] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-9 rounded-lg bg-[#0C2D6B] text-white grid place-items-center shrink-0">
              <Eye className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#0F766E]">Public Page Preview</p>
              <h2
                id="maintenance-preview-title"
                className="font-display text-lg font-medium text-[#0C2D6B] truncate"
              >
                {record.title || 'Untitled Maintenance Record'}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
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
              ) : (
                <GlobeLock className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>
                {isPublished ? 'Published Live' : isUnpublished ? 'Unpublished' : 'Draft Preview'}
              </span>
            </span>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="size-9 rounded-lg border border-[#E7E0D8] bg-white text-[#4B5563] hover:text-[#0C2D6B] grid place-items-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Preview Canvas */}
        <div className="flex-1 overflow-y-auto p-6 bg-[#FFF8F1]">
          <div className="max-w-2xl mx-auto bg-white border border-[#E7E0D8] rounded-xl overflow-hidden shadow-xs">
            {record.imageUrl && (
              <div className="aspect-[16/9] bg-[#EEF3FA] overflow-hidden">
                <ResilientImage
                  src={record.imageUrl}
                  alt={record.title}
                  fallbackTitle={record.title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="p-6 space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#0F766E]">
                <span className="inline-flex items-center gap-1.5">
                  <TypeIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{typeLabel}</span>
                </span>
                <span aria-hidden="true" className="text-[#D1C9BF]">
                  ·
                </span>
                <span>{record.category}</span>
                {record.effectiveDate && (
                  <>
                    <span aria-hidden="true" className="text-[#D1C9BF]">
                      ·
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#4B5563]">
                      <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{record.effectiveDate}</span>
                    </span>
                  </>
                )}
              </div>

              <h3 className="font-display text-2xl font-medium text-[#0C2D6B] leading-snug">
                {record.title}
              </h3>

              {record.summary && (
                <p className="text-sm font-medium text-[#1F2937] leading-relaxed">
                  {record.summary}
                </p>
              )}

              <div className="text-sm text-[#4B5563] leading-relaxed whitespace-pre-line">
                {record.description}
              </div>

              {(record.contactPhone || record.contactEmail) && (
                <div className="pt-4 border-t border-[#E7E0D8] flex flex-wrap items-center gap-4 text-xs text-[#374151]">
                  {record.contactPhone && (
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <Phone className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
                      <span>{record.contactPhone}</span>
                    </span>
                  )}
                  {record.contactEmail && (
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
                      <span>{record.contactEmail}</span>
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Controls */}
        <div className="px-6 py-4 border-t border-[#E7E0D8] bg-white flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-[#4B5563] tabular-nums">
            Display Order #{record.displayOrder} · Slug: {record.slug || 'auto'}
          </span>

          <div className="flex flex-wrap items-center gap-2.5">
            {onEdit && record.id && (
              <button
                type="button"
                onClick={() => onEdit(record)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0C2D6B] bg-[#EEF3FA] hover:bg-[#E2EAF7] rounded-lg transition-colors cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Edit</span>
              </button>
            )}

            {canPublish && !isPublished && onRequestPublish && record.id && (
              <button
                type="button"
                onClick={() => onRequestPublish(record)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D625B] rounded-lg transition-colors cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Publish Live</span>
              </button>
            )}

            {canPublish && isPublished && onRequestUnpublish && record.id && (
              <button
                type="button"
                onClick={() => onRequestUnpublish(record)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#9A3412] bg-[#FEF3E9] hover:bg-[#FDE6D2] rounded-lg transition-colors cursor-pointer"
              >
                <GlobeLock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Unpublish</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[#374151] bg-[#FFF8F1] hover:bg-[#E7E0D8] rounded-lg transition-colors cursor-pointer"
            >
              Close Preview
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
