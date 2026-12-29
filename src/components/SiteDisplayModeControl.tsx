import { useEffect, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Eye,
  FileEdit,
  Globe,
  GlobeLock,
  ImagePlus,
  Loader2,
  Save,
  Trash2,
} from 'lucide-react';
import {
  publishSiteDisplayModeAdmin,
  saveSiteMaintenanceDraftAdmin,
} from '../admin/services/adminMaintenanceService';
import { DEFAULT_SITE_MAINTENANCE_CONFIG } from '../services/maintenanceService';
import { EMPTY_WEBSITE_CONTENT } from '../services/publicSiteContent';
import { uploadMaintenanceImage } from '../services/storageService';
import type { PublicSiteMode, SiteMaintenanceConfig, WebsiteContent } from '../types/realEstate';
import { ConfirmDialog } from './ConfirmDialog';
import { Modal } from './Modal';
import { ResilientImage } from './ResilientImage';
import { SiteMaintenanceScreen } from './SiteMaintenanceScreen';

interface SiteDisplayModeControlProps {
  siteContent: WebsiteContent;
  canEdit: boolean;
  onUpdated: (nextConfig: SiteMaintenanceConfig) => void;
  onNotice: (message: string) => void;
  onError: (message: string) => void;
}

export function SiteDisplayModeControl({
  siteContent,
  canEdit,
  onUpdated,
  onNotice,
  onError,
}: SiteDisplayModeControlProps) {
  const config = siteContent.siteMaintenance || DEFAULT_SITE_MAINTENANCE_CONFIG;
  const [editorOpen, setEditorOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [confirmMode, setConfirmMode] = useState<PublicSiteMode | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [draftHeadline, setDraftHeadline] = useState(config.draftHeadline);
  const [draftMessage, setDraftMessage] = useState(config.draftMessage);
  const [draftExpectedResume, setDraftExpectedResume] = useState(config.draftExpectedResume);
  const [draftImageUrl, setDraftImageUrl] = useState(config.draftImageUrl);
  const [draftImageStoragePath, setDraftImageStoragePath] = useState(config.draftImageStoragePath);
  const [draftShowEnquiry, setDraftShowEnquiry] = useState(config.draftShowEnquiry);

  useEffect(() => {
    setDraftHeadline(config.draftHeadline);
    setDraftMessage(config.draftMessage);
    setDraftExpectedResume(config.draftExpectedResume);
    setDraftImageUrl(config.draftImageUrl);
    setDraftImageStoragePath(config.draftImageStoragePath);
    setDraftShowEnquiry(config.draftShowEnquiry);
  }, [
    config.draftHeadline,
    config.draftMessage,
    config.draftExpectedResume,
    config.draftImageUrl,
    config.draftImageStoragePath,
    config.draftShowEnquiry,
  ]);

  const draftPayload = {
    draftHeadline,
    draftMessage,
    draftExpectedResume,
    draftImageUrl,
    draftImageStoragePath,
    draftShowEnquiry,
  };

  const isMaintenanceLive = config.activeMode === 'maintenance';

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setUploadProgress(0);
    onError('');
    try {
      const { downloadUrl, storagePath } = await uploadMaintenanceImage(
        file,
        'site_maintenance_banner',
        setUploadProgress
      );
      setDraftImageUrl(downloadUrl);
      setDraftImageStoragePath(storagePath);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to upload maintenance screen image.');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveDraft = async () => {
    setSaving(true);
    onError('');
    try {
      const updated = await saveSiteMaintenanceDraftAdmin(draftPayload, config);
      onUpdated(updated);
      onNotice(
        `Site Maintenance screen saved as Draft. Public website remains in ${
          updated.activeMode === 'maintenance' ? 'Maintenance Mode' : 'Main Website Live'
        }.`
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to save draft.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmPublishMode = async () => {
    if (!confirmMode) return;
    setSaving(true);
    onError('');
    try {
      const updated = await publishSiteDisplayModeAdmin(confirmMode, draftPayload, config);
      onUpdated(updated);
      onNotice(
        confirmMode === 'maintenance'
          ? 'Maintenance Page is now published live to the public website.'
          : 'Main Website is now published live to public visitors.'
      );
      setConfirmMode(null);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to switch public display mode.');
      setConfirmMode(null);
    } finally {
      setSaving(false);
    }
  };

  const previewContent: WebsiteContent = {
    ...(siteContent || EMPTY_WEBSITE_CONTENT),
    siteMaintenance: {
      ...config,
      ...draftPayload,
    },
  };

  return (
    <>
      <section className="bg-white border border-[#E7E0D8] rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-display text-lg sm:text-xl font-medium text-[#0C2D6B]">
                Public Website Control (Main Page vs. Maintenance Page)
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold ${
                  isMaintenanceLive
                    ? 'bg-[#FEF3E9] text-[#9A3412] border border-[#F47C1C]/35'
                    : 'bg-[#EBF7F5] text-[#0F766E] border border-[#0F766E]/25'
                }`}
              >
                {isMaintenanceLive ? (
                  <GlobeLock className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>
                  {isMaintenanceLive ? 'Maintenance Page Live' : 'Main Website Live'}
                </span>
              </span>
              {config.hasUnpublishedChanges && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#EEF3FA] text-[#0C2D6B] text-[11px] font-medium">
                  Draft updates waiting
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-[#4B5563]">
              Only administrators can switch the public website between the normal Main Website and
              a full-site Maintenance Page, or edit content before publishing.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              to="/admin/content"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E7E0D8] text-xs font-semibold text-[#0C2D6B] hover:bg-[#EEF3FA] transition-colors"
            >
              <FileEdit className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Edit Main Page Content</span>
            </Link>

            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E7E0D8] text-xs font-semibold text-[#0C2D6B] hover:bg-[#FFF8F1] transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Preview Maintenance Page</span>
            </button>

            {canEdit && (
              <>
                <button
                  type="button"
                  onClick={() => setEditorOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E7E0D8] text-xs font-semibold text-[#1F2937] hover:bg-[#FFF8F1] transition-colors cursor-pointer"
                >
                  <span>{editorOpen ? 'Hide Maintenance Editor' : 'Edit Maintenance Screen'}</span>
                </button>

                {isMaintenanceLive ? (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setConfirmMode('main')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D625B] disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Publish Main Website Live</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setConfirmMode('maintenance')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-[#1F2937] bg-[#F47C1C] hover:bg-[#DF6B0E] disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <GlobeLock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Publish Maintenance Page</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {editorOpen && canEdit && (
          <div className="pt-4 border-t border-[#E7E0D8] space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 space-y-3">
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Maintenance Page Headline <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={draftHeadline}
                    maxLength={160}
                    onChange={(e) => setDraftHeadline(e.target.value)}
                    placeholder="Website Under Scheduled Maintenance"
                    className="w-full px-3.5 py-2 text-sm border border-[#D1C9BF] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Public Notice Message <span className="text-red-600">*</span>
                  </label>
                  <textarea
                    rows={3}
                    value={draftMessage}
                    maxLength={2500}
                    onChange={(e) => setDraftMessage(e.target.value)}
                    placeholder="Explain what is being updated and how clients can contact your team..."
                    className="w-full px-3.5 py-2 text-sm border border-[#D1C9BF] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#374151] mb-1">
                      Expected Availability / Resume Time
                    </label>
                    <input
                      type="text"
                      value={draftExpectedResume}
                      maxLength={120}
                      onChange={(e) => setDraftExpectedResume(e.target.value)}
                      placeholder="e.g., Today at 6:00 PM IST"
                      className="w-full px-3.5 py-2 text-sm border border-[#D1C9BF] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
                    />
                  </div>

                  <div className="flex items-end pb-1.5">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-[#374151] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draftShowEnquiry}
                        onChange={(e) => setDraftShowEnquiry(e.target.checked)}
                        className="rounded border-[#D1C9BF] text-[#0C2D6B] focus:ring-[#0C2D6B]"
                      />
                      <span>Show direct enquiry form on maintenance screen</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-2.5">
                <label className="block text-xs font-medium text-[#374151]">
                  Maintenance Banner Image (Optional)
                </label>
                <div className="border border-[#E7E0D8] rounded-xl overflow-hidden bg-[#FFF8F1]">
                  {draftImageUrl ? (
                    <div className="relative aspect-[16/9]">
                      <ResilientImage
                        src={draftImageUrl}
                        alt="Maintenance screen preview"
                        fallbackTitle="Maintenance Banner"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setDraftImageUrl('');
                          setDraftImageStoragePath('');
                        }}
                        className="absolute top-2 right-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/95 text-xs font-medium text-red-700 border border-red-200 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  ) : (
                    <div className="h-32 grid place-items-center text-xs text-[#6B7280] p-4 text-center">
                      No custom banner image selected.
                    </div>
                  )}
                </div>

                <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0C2D6B] bg-[#EEF3FA] hover:bg-[#E2EAF7] rounded-lg cursor-pointer">
                  {uploading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="w-3.5 h-3.5" />
                  )}
                  <span>{uploading ? `Uploading ${uploadProgress}%` : 'Upload Image'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploading}
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[#E7E0D8]">
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0C2D6B] border border-[#E7E0D8] hover:bg-[#FFF8F1] rounded-lg cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview Changes</span>
              </button>

              <button
                type="button"
                disabled={saving || uploading}
                onClick={handleSaveDraft}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] disabled:opacity-50 rounded-lg cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save Draft'}</span>
              </button>

              <button
                type="button"
                disabled={saving || uploading}
                onClick={() => setConfirmMode('maintenance')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D625B] disabled:opacity-50 rounded-lg cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>
                  {isMaintenanceLive
                    ? 'Update & Publish Maintenance Page'
                    : 'Publish Maintenance Page Live'}
                </span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Live Preview Modal */}
      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        maxWidthClass="max-w-5xl"
        titleId="site-maintenance-preview-title"
      >
        <div className="px-5 py-3.5 pr-12 border-b border-[#E7E0D8] flex flex-wrap items-center justify-between gap-2 bg-white">
          <h2 id="site-maintenance-preview-title" className="text-sm font-semibold text-[#0C2D6B]">
            Maintenance Page Preview (Draft View)
          </h2>
          {canEdit && (
            <div className="flex items-center gap-2">
              {isMaintenanceLive && (
                <button
                  type="button"
                  onClick={() => {
                    setPreviewOpen(false);
                    setConfirmMode('main');
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D625B] rounded-lg cursor-pointer"
                >
                  Switch to Main Website
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setPreviewOpen(false);
                  setConfirmMode('maintenance');
                }}
                className="px-3 py-1.5 text-xs font-semibold text-[#1F2937] bg-[#F47C1C] hover:bg-[#DF6B0E] rounded-lg cursor-pointer"
              >
                {isMaintenanceLive ? 'Publish Updated Screen' : 'Publish Maintenance Page'}
              </button>
            </div>
          )}
        </div>
        <div className="max-h-[80vh] overflow-y-auto">
          <SiteMaintenanceScreen
            content={previewContent}
            previewMode
            headlineOverride={draftHeadline}
            messageOverride={draftMessage}
            expectedResumeOverride={draftExpectedResume}
            imageUrlOverride={draftImageUrl}
            showEnquiryOverride={draftShowEnquiry}
          />
        </div>
      </Modal>

      {/* Publish Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(confirmMode)}
        destructive={false}
        title={
          confirmMode === 'maintenance'
            ? 'Publish Maintenance Page to Public?'
            : 'Publish Main Website Live?'
        }
        message={
          confirmMode === 'maintenance'
            ? 'All public visitors opening the website will immediately see this Maintenance Page instead of the Main Website. Admins can still sign in and manage everything at /admin.'
            : 'The public website will immediately switch back from Maintenance Mode to the normal Main Website (Home, Properties, Projects, and Maintenance Catalogue).'
        }
        confirmLabel={
          confirmMode === 'maintenance' ? 'Publish Maintenance Page' : 'Publish Main Website'
        }
        onConfirm={handleConfirmPublishMode}
        onCancel={() => setConfirmMode(null)}
      />
    </>
  );
}
