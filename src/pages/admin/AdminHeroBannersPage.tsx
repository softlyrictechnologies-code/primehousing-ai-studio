import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Monitor,
  Plus,
  Smartphone,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useAdminAuth } from '../../admin/context/AdminAuthContext';
import {
  createHeroBannerAdmin,
  deleteHeroBannerAdmin,
  getAdminHeroBanners,
  reorderHeroBannersAdmin,
  updateHeroBannerAdmin,
  validateHeroBannerInput,
  type HeroBannerValidationErrors,
} from '../../admin/services/adminHeroBannerService';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Modal } from '../../components/Modal';
import { getBannerScheduleState } from '../../services/heroBannerService';
import {
  uploadHeroBannerImage,
  validateStorageFile,
} from '../../services/storageService';
import type { HeroBanner, HeroBannerStatus } from '../../types/realEstate';
import { sanitizeImageUrl, sanitizeSafeUrl } from '../../utils/urlSecurity';

interface BannerFormState {
  title: string;
  altText: string;
  desktopImageUrl: string;
  desktopStoragePath: string;
  mobileImageUrl: string;
  mobileStoragePath: string;
  redirectUrl: string;
  displayOrder: string;
  enabled: boolean;
  startDate: string;
  endDate: string;
}

const EMPTY_FORM: BannerFormState = {
  title: '',
  altText: '',
  desktopImageUrl: '',
  desktopStoragePath: '',
  mobileImageUrl: '',
  mobileStoragePath: '',
  redirectUrl: '',
  displayOrder: '0',
  enabled: true,
  startDate: '',
  endDate: '',
};

const STATE_BADGE_MAP: Record<
  ReturnType<typeof getBannerScheduleState>,
  { label: string; className: string }
> = {
  live: { label: 'Live', className: 'bg-[#EBF7F5] text-[#0F766E] border-[#0F766E]/25' },
  scheduled: { label: 'Scheduled', className: 'bg-[#EEF3FA] text-[#0C2D6B] border-[#0C2D6B]/25' },
  expired: { label: 'Expired', className: 'bg-[#FEF3E9] text-[#9A3412] border-[#F47C1C]/35' },
  disabled: { label: 'Disabled', className: 'bg-gray-100 text-[#4B5563] border-gray-200' },
  draft: { label: 'Draft', className: 'bg-[#FFF8F1] text-[#6B7280] border-[#D1C9BF]' },
};

function BannerSafeAreaPreview({
  title,
  desktopUrl,
  mobileUrl,
  altText,
  mode,
}: {
  title: string;
  desktopUrl: string;
  mobileUrl: string;
  altText: string;
  mode: 'desktop' | 'mobile';
}) {
  const safeDesktop = sanitizeImageUrl(desktopUrl, { allowBlob: false, allowDataImage: false });
  const safeMobile = sanitizeImageUrl(mobileUrl || desktopUrl, {
    allowBlob: false,
    allowDataImage: false,
  });

  if (mode === 'mobile') {
    return (
      <div className="mx-auto w-full max-w-[320px] rounded-xl overflow-hidden border border-[#E7E0D8] bg-[#071A40] shadow-sm">
        <div className="px-4 pt-4 pb-5 bg-[#071A40] text-white">
          <p className="text-[10px] uppercase tracking-wider text-[#F47C1C] font-semibold">
            Fixed Navy Content
          </p>
          <p className="text-sm font-semibold mt-1 leading-snug">
            Find Land That Builds Your Future.
          </p>
          <div className="mt-2.5 flex gap-2">
            <span className="px-2 py-1 text-[10px] font-semibold bg-[#F47C1C] text-[#1F2937] rounded">
              Enquire Now
            </span>
            <span className="px-2 py-1 text-[10px] font-semibold border border-white/75 text-white rounded">
              Submit Land
            </span>
          </div>
        </div>
        <div className="relative aspect-[3/2] bg-[#163D85] overflow-hidden">
          <svg
            aria-hidden="true"
            viewBox="0 0 100 12"
            preserveAspectRatio="none"
            className="absolute inset-x-0 top-0 w-full h-4 z-10 pointer-events-none"
          >
            <path d="M0,0 L100,0 L100,4 Q50,12 0,4 Z" fill="#071A40" />
            <path d="M0,4 Q50,12 100,4" fill="none" stroke="#F47C1C" strokeWidth="1.2" />
          </svg>
          {safeMobile ? (
            <img
              src={safeMobile}
              alt={altText || title || 'Mobile banner preview'}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-white/70 text-xs gap-1.5">
              <ImageIcon className="w-6 h-6" />
              <span>Upload image to preview</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full rounded-xl overflow-hidden border border-[#E7E0D8] bg-[#071A40] shadow-sm">
      <div className="relative grid grid-cols-[45%_55%] min-h-[190px] sm:min-h-[210px]">
        <div className="relative z-10 bg-[#071A40] text-white p-4 sm:p-5 flex flex-col justify-center">
          <p className="text-[10px] uppercase tracking-wider text-[#F47C1C] font-semibold">
            Fixed Navy Content (45%)
          </p>
          <p className="text-sm sm:text-base font-semibold mt-1 leading-snug">
            Find Land That Builds Your Future.
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="px-2.5 py-1 text-[10px] font-semibold bg-[#F47C1C] text-[#1F2937] rounded">
              Enquire Now
            </span>
            <span className="px-2.5 py-1 text-[10px] font-semibold border border-white/75 text-white rounded">
              Submit Land
            </span>
          </div>
        </div>
        <div className="relative bg-[#163D85] overflow-hidden">
          {safeDesktop ? (
            <img
              src={safeDesktop}
              alt={altText || title || 'Desktop banner preview'}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-white/70 text-xs gap-1.5 px-4 text-center">
              <ImageIcon className="w-6 h-6" />
              <span>Upload desktop image (1200 × 800 px recommended)</span>
            </div>
          )}
          {/* Fixed Curved Orange Divider Overlay Preview */}
          <svg
            aria-hidden="true"
            viewBox="0 0 80 400"
            preserveAspectRatio="none"
            className="absolute inset-y-0 -left-px h-full w-10 sm:w-12 z-10 pointer-events-none"
          >
            <path d="M0,0 L28,0 Q76,200 28,400 L0,400 Z" fill="#071A40" />
            <path d="M28,0 Q76,200 28,400" fill="none" stroke="#F47C1C" strokeWidth="6" />
          </svg>
        </div>
      </div>
      <p className="px-3.5 py-2 bg-[#FFF8F1] border-t border-[#E7E0D8] text-[11px] text-[#4B5563]">
        Safe-area guide: Keep logos and important text slightly right of the curved orange divider.
      </p>
    </div>
  );
}

export function AdminHeroBannersPage() {
  const { currentUser, isAuthorized, loading: authLoading, role } = useAdminAuth();
  const normalizedRole =
    !authLoading && Boolean(currentUser) && isAuthorized && role
      ? String(role).toLowerCase().replace('-', '_')
      : '';
  const canMutate =
    !authLoading &&
    Boolean(currentUser) &&
    isAuthorized &&
    ['super_admin', 'admin', 'editor'].includes(normalizedRole);
  const canDelete =
    !authLoading &&
    Boolean(currentUser) &&
    isAuthorized &&
    ['super_admin', 'admin', 'editor'].includes(normalizedRole);

  const [banners, setBanners] = useState<HeroBanner[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [reordering, setReordering] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<HeroBanner | null>(null);
  const [draftBannerId, setDraftBannerId] = useState('');
  const [form, setForm] = useState<BannerFormState>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<HeroBannerValidationErrors>({});
  const [saving, setSaving] = useState(false);
  const [previewTab, setPreviewTab] = useState<'desktop' | 'mobile'>('desktop');

  const [desktopUploading, setDesktopUploading] = useState(false);
  const [desktopProgress, setDesktopProgress] = useState(0);
  const [mobileUploading, setMobileUploading] = useState(false);
  const [mobileProgress, setMobileProgress] = useState(0);
  const [uploadError, setUploadError] = useState('');

  const [previewBanner, setPreviewBanner] = useState<HeroBanner | null>(null);
  const [previewModalTab, setPreviewModalTab] = useState<'desktop' | 'mobile'>('desktop');
  const [deleteTarget, setDeleteTarget] = useState<HeroBanner | null>(null);

  const desktopInputRef = useRef<HTMLInputElement | null>(null);
  const mobileInputRef = useRef<HTMLInputElement | null>(null);

  const loadBanners = useCallback(async () => {
    if (authLoading || !isAuthorized || !currentUser) return;
    try {
      setLoading(true);
      setError('');
      const list = await getAdminHeroBanners();
      setBanners(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load hero banners.');
    } finally {
      setLoading(false);
    }
  }, [authLoading, currentUser, isAuthorized]);

  useEffect(() => {
    document.title = 'Hero Banners — PRIME HOUSING Admin';
    if (authLoading || !isAuthorized || !currentUser) return;
    void loadBanners();
  }, [authLoading, currentUser, isAuthorized, loadBanners]);

  const openCreateModal = () => {
    setEditingBanner(null);
    setDraftBannerId(`banner_${Date.now()}`);
    setForm({
      ...EMPTY_FORM,
      displayOrder: String(banners.length),
    });
    setFormErrors({});
    setUploadError('');
    setPreviewTab('desktop');
    setModalOpen(true);
  };

  const openEditModal = (banner: HeroBanner) => {
    setEditingBanner(banner);
    setDraftBannerId(banner.id);
    setForm({
      title: banner.title,
      altText: banner.altText,
      desktopImageUrl: banner.desktopImageUrl,
      desktopStoragePath: banner.desktopStoragePath,
      mobileImageUrl: banner.mobileImageUrl,
      mobileStoragePath: banner.mobileStoragePath,
      redirectUrl: banner.redirectUrl,
      displayOrder: String(banner.displayOrder),
      enabled: banner.enabled,
      startDate: banner.startDate,
      endDate: banner.endDate,
    });
    setFormErrors({});
    setUploadError('');
    setPreviewTab('desktop');
    setModalOpen(true);
  };

  const closeFormModal = () => {
    if (saving || desktopUploading || mobileUploading) return;
    setModalOpen(false);
    setEditingBanner(null);
    setFormErrors({});
    setUploadError('');
  };

  const handleImageUpload = async (
    event: ChangeEvent<HTMLInputElement>,
    variant: 'desktop' | 'mobile'
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || authLoading || !currentUser || !canMutate) return;

    const check = validateStorageFile(file);
    if (!check.valid) {
      setUploadError(check.error || 'Unsupported file.');
      return;
    }

    setUploadError('');
    const targetId = editingBanner?.id || draftBannerId || `banner_${Date.now()}`;

    if (variant === 'desktop') {
      setDesktopUploading(true);
      setDesktopProgress(0);
    } else {
      setMobileUploading(true);
      setMobileProgress(0);
    }

    try {
      const { downloadUrl, storagePath } = await uploadHeroBannerImage(
        file,
        targetId,
        variant,
        (pct) => {
          if (variant === 'desktop') setDesktopProgress(pct);
          else setMobileProgress(pct);
        }
      );

      setForm((prev) =>
        variant === 'desktop'
          ? { ...prev, desktopImageUrl: downloadUrl, desktopStoragePath: storagePath }
          : { ...prev, mobileImageUrl: downloadUrl, mobileStoragePath: storagePath }
      );
      setFormErrors((prev) => ({
        ...prev,
        [variant === 'desktop' ? 'desktopImageUrl' : 'mobileImageUrl']: undefined,
      }));
    } catch (err) {
      const code = String((err as { code?: string })?.code || '');
      const rawMessage = err instanceof Error ? err.message : '';
      if (
        code === 'storage/unauthorized' ||
        rawMessage.toLowerCase().includes('unauthorized') ||
        rawMessage.toLowerCase().includes('permission')
      ) {
        setUploadError(
          'Upload blocked by Firebase Storage permissions. Confirm your signed-in account has an active admin/editor role and deploy the updated firestore.rules and storage.rules to project prime-housing-72330.'
        );
      } else {
        setUploadError(
          rawMessage || 'Failed to upload image. Verify Storage rules and try again.'
        );
      }
    } finally {
      if (variant === 'desktop') {
        setDesktopUploading(false);
      } else {
        setMobileUploading(false);
      }
    }
  };

  const handleSave = async (targetStatus: HeroBannerStatus) => {
    if (authLoading || !currentUser || !canMutate || saving || desktopUploading || mobileUploading) return;
    setError('');
    setNotice('');

    const validation = validateHeroBannerInput({
      title: form.title,
      altText: form.altText,
      desktopImageUrl: form.desktopImageUrl,
      desktopStoragePath: form.desktopStoragePath,
      mobileImageUrl: form.mobileImageUrl,
      mobileStoragePath: form.mobileStoragePath,
      redirectUrl: form.redirectUrl,
      displayOrder: Number(form.displayOrder),
      enabled: form.enabled,
      status: targetStatus,
      startDate: form.startDate,
      endDate: form.endDate,
    });

    if (!validation.valid) {
      setFormErrors(validation.errors);
      return;
    }

    setFormErrors({});
    setSaving(true);
    try {
      if (editingBanner) {
        await updateHeroBannerAdmin(editingBanner.id, validation.sanitized, editingBanner);
        setNotice(
          targetStatus === 'published'
            ? `Banner "${validation.sanitized.title}" published.`
            : `Banner "${validation.sanitized.title}" saved as draft.`
        );
      } else {
        await createHeroBannerAdmin(validation.sanitized, draftBannerId || undefined);
        setNotice(
          targetStatus === 'published'
            ? `New banner "${validation.sanitized.title}" published to homepage.`
            : `New banner "${validation.sanitized.title}" saved as draft.`
        );
      }
      setModalOpen(false);
      await loadBanners();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to save hero banner.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleEnabled = async (banner: HeroBanner) => {
    if (authLoading || !currentUser || !canMutate) return;
    setError('');
    setNotice('');
    try {
      await updateHeroBannerAdmin(
        banner.id,
        {
          title: banner.title,
          altText: banner.altText,
          desktopImageUrl: banner.desktopImageUrl,
          desktopStoragePath: banner.desktopStoragePath,
          mobileImageUrl: banner.mobileImageUrl,
          mobileStoragePath: banner.mobileStoragePath,
          redirectUrl: banner.redirectUrl,
          displayOrder: banner.displayOrder,
          enabled: !banner.enabled,
          status: banner.status,
          startDate: banner.startDate,
          endDate: banner.endDate,
        },
        banner
      );
      setNotice(`Banner "${banner.title}" ${!banner.enabled ? 'enabled' : 'disabled'}.`);
      await loadBanners();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update banner visibility.');
    }
  };

  const handleToggleStatus = async (banner: HeroBanner) => {
    if (authLoading || !currentUser || !canMutate) return;
    const nextStatus: HeroBannerStatus = banner.status === 'published' ? 'draft' : 'published';
    setError('');
    setNotice('');
    try {
      await updateHeroBannerAdmin(
        banner.id,
        {
          title: banner.title,
          altText: banner.altText,
          desktopImageUrl: banner.desktopImageUrl,
          desktopStoragePath: banner.desktopStoragePath,
          mobileImageUrl: banner.mobileImageUrl,
          mobileStoragePath: banner.mobileStoragePath,
          redirectUrl: banner.redirectUrl,
          displayOrder: banner.displayOrder,
          enabled: banner.enabled,
          status: nextStatus,
          startDate: banner.startDate,
          endDate: banner.endDate,
        },
        banner
      );
      setNotice(
        nextStatus === 'published'
          ? `Banner "${banner.title}" published.`
          : `Banner "${banner.title}" moved back to draft (hidden from public site).`
      );
      await loadBanners();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update publish status.');
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    if (authLoading || !currentUser || !canMutate || reordering) return;
    const swapIdx = index + direction;
    if (swapIdx < 0 || swapIdx >= banners.length) return;

    const nextList = [...banners];
    const [moved] = nextList.splice(index, 1);
    nextList.splice(swapIdx, 0, moved);

    setReordering(true);
    setError('');
    setNotice('');
    try {
      await reorderHeroBannersAdmin(nextList);
      setBanners(nextList.map((item, idx) => ({ ...item, displayOrder: idx })));
      setNotice('Banner display order updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reorder banners.');
    } finally {
      setReordering(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (authLoading || !currentUser || !deleteTarget || !canDelete) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    setError('');
    setNotice('');
    try {
      await deleteHeroBannerAdmin(target);
      setNotice(`Banner "${target.title}" deleted.`);
      await loadBanners();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete hero banner.');
    }
  };

  const activeLiveCount = banners.filter((b) => getBannerScheduleState(b) === 'live').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#1F2937]">
            Hero Banners
          </h1>
          <p className="text-xs text-[#4B5563] mt-1">
            Manage advertisement images shown in the right-side homepage hero carousel. Draft, disabled, and out-of-schedule banners stay hidden from visitors.
          </p>
        </div>

        <button
          type="button"
          disabled={!canMutate}
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Hero Banner</span>
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E7E0D8] rounded-xl p-4">
          <p className="text-xs text-[#4B5563]">Total Banners</p>
          <p className="text-2xl font-semibold text-[#1F2937] tabular-nums mt-1">
            {banners.length}
          </p>
        </div>
        <div className="bg-white border border-[#E7E0D8] rounded-xl p-4">
          <p className="text-xs text-[#4B5563]">Active on Homepage Now</p>
          <p className="text-2xl font-semibold text-[#0F766E] tabular-nums mt-1">
            {activeLiveCount}
          </p>
        </div>
        <div className="bg-white border border-[#E7E0D8] rounded-xl p-4">
          <p className="text-xs text-[#4B5563]">Recommended Sizes</p>
          <p className="text-xs font-medium text-[#1F2937] mt-1.5 leading-relaxed">
            Desktop: 1200 × 800 px · Mobile: 1080 × 720 px
            <br />
            <span className="text-[#4B5563] font-normal">JPG, PNG, or WebP (max 5 MB)</span>
          </p>
        </div>
      </div>

      {!canMutate && (
        <div className="p-3.5 rounded-lg bg-[#FEF3E9] border border-[#F47C1C]/35 text-xs text-[#9A3412]">
          Your role has read-only access to Hero Banners. Contact an Editor, Administrator, or Super Admin to modify banners.
        </div>
      )}

      {error && (
        <div role="alert" className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="p-3.5 rounded-lg bg-[#EBF7F5] border border-[#0F766E]/25 text-xs text-[#0F766E] flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Banner List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div key={n} className="h-28 bg-white border border-[#E7E0D8] rounded-xl animate-pulse" />
          ))}
        </div>
      ) : banners.length === 0 ? (
        <div className="bg-white border border-[#E7E0D8] rounded-xl p-10 text-center space-y-3">
          <div className="size-12 rounded-xl bg-[#EEF3FA] text-[#0C2D6B] grid place-items-center mx-auto">
            <ImageIcon className="w-6 h-6" />
          </div>
          <h2 className="text-base font-semibold text-[#1F2937]">No hero banners uploaded yet</h2>
          <p className="text-xs text-[#4B5563] max-w-md mx-auto leading-relaxed">
            While no active banners are published, the homepage hero automatically displays the default estate image in the right-side area.
          </p>
          {canMutate && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Upload First Banner</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {banners.map((banner, idx) => {
            const state = getBannerScheduleState(banner);
            const badge = STATE_BADGE_MAP[state];
            const safeLink = sanitizeSafeUrl(banner.redirectUrl, { allowRelative: true });
            return (
              <div
                key={banner.id}
                className="bg-white border border-[#E7E0D8] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center gap-4"
              >
                {/* Thumbnail */}
                <div className="w-full sm:w-44 aspect-[3/2] rounded-lg overflow-hidden bg-[#EEF3FA] border border-[#E7E0D8] shrink-0">
                  {banner.desktopImageUrl ? (
                    <img
                      src={banner.desktopImageUrl}
                      alt={banner.altText || banner.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full grid place-items-center text-[#0C2D6B]/50">
                      <ImageIcon className="w-6 h-6" />
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-mono text-[#4B5563] bg-[#FFF8F1] border border-[#E7E0D8] px-2 py-0.5 rounded">
                      #{idx + 1}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                    {banner.mobileImageUrl && (
                      <span className="text-[11px] text-[#0C2D6B] bg-[#EEF3FA] px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                        <Smartphone className="w-3 h-3" />
                        Mobile image
                      </span>
                    )}
                  </div>

                  <h3 className="text-sm font-semibold text-[#1F2937] truncate">{banner.title}</h3>

                  {banner.altText && (
                    <p className="text-xs text-[#4B5563] truncate">Alt: {banner.altText}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#4B5563]">
                    {(banner.startDate || banner.endDate) && (
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="w-3 h-3 text-[#0F766E]" />
                        {banner.startDate || 'Now'} → {banner.endDate || 'No end date'}
                      </span>
                    )}
                    {safeLink && (
                      <a
                        href={safeLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#0C2D6B] hover:underline truncate max-w-[260px]"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" />
                        <span className="truncate">{safeLink}</span>
                      </a>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#E7E0D8]">
                  <div className="inline-flex items-center rounded-lg border border-[#E7E0D8] overflow-hidden">
                    <button
                      type="button"
                      disabled={!canMutate || reordering || idx === 0}
                      onClick={() => handleMove(idx, -1)}
                      aria-label={`Move ${banner.title} up`}
                      className="p-2 text-[#374151] hover:bg-[#FFF8F1] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={!canMutate || reordering || idx === banners.length - 1}
                      onClick={() => handleMove(idx, 1)}
                      aria-label={`Move ${banner.title} down`}
                      className="p-2 text-[#374151] hover:bg-[#FFF8F1] border-l border-[#E7E0D8] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setPreviewBanner(banner);
                      setPreviewModalTab('desktop');
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium text-[#0C2D6B] bg-[#EEF3FA] hover:bg-[#E2EAF7] rounded-lg transition-colors cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Preview</span>
                  </button>

                  {canMutate && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleToggleEnabled(banner)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium text-[#374151] bg-white border border-[#D1C9BF] hover:bg-[#FFF8F1] rounded-lg transition-colors cursor-pointer"
                      >
                        {banner.enabled ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>Disable</span>
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            <span>Enable</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleStatus(banner)}
                        className={`px-2.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                          banner.status === 'published'
                            ? 'text-[#9A3412] bg-[#FEF3E9] hover:bg-[#FDE5CE]'
                            : 'text-white bg-[#0F766E] hover:bg-[#0B5C55]'
                        }`}
                      >
                        {banner.status === 'published' ? 'Unpublish' : 'Publish'}
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditModal(banner)}
                        className="px-3 py-2 text-xs font-medium text-[#0C2D6B] bg-white border border-[#0C2D6B]/35 hover:bg-[#EEF3FA] rounded-lg transition-colors cursor-pointer"
                      >
                        Edit
                      </button>
                    </>
                  )}

                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(banner)}
                      aria-label={`Delete ${banner.title}`}
                      className="p-2 text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Banner Modal */}
      <Modal
        open={modalOpen}
        onClose={closeFormModal}
        titleId="hero-banner-modal-title"
        maxWidthClass="max-w-3xl"
      >
        <div className="px-6 py-4 pr-14 border-b border-[#E7E0D8]">
          <p className="text-xs font-medium text-[#0F766E]">Homepage Hero Carousel</p>
          <h2 id="hero-banner-modal-title" className="font-display text-xl font-medium text-[#1F2937]">
            {editingBanner ? `Edit Banner — ${editingBanner.title}` : 'Add New Hero Banner'}
          </h2>
        </div>

        <div className="p-6 space-y-5">
          {uploadError && (
            <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {uploadError}
            </div>
          )}

          {/* Title & Alt Text */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="banner-title" className="block text-xs font-medium text-[#374151] mb-1">
                Internal Banner Title <span className="text-red-600">*</span>
              </label>
              <input
                id="banner-title"
                type="text"
                maxLength={120}
                value={form.title}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="e.g. Festive Layout Campaign"
                className="w-full px-3 py-2 text-sm border border-[#D1C9BF] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
              />
              {formErrors.title && <p className="text-[11px] text-red-600 mt-1">{formErrors.title}</p>}
            </div>

            <div>
              <label htmlFor="banner-alt" className="block text-xs font-medium text-[#374151] mb-1">
                Accessible Image Alt Text
              </label>
              <input
                id="banner-alt"
                type="text"
                maxLength={240}
                value={form.altText}
                onChange={(e) => setForm((prev) => ({ ...prev, altText: e.target.value }))}
                placeholder="Describe the advertisement image"
                className="w-full px-3 py-2 text-sm border border-[#D1C9BF] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
              />
              {formErrors.altText && (
                <p className="text-[11px] text-red-600 mt-1">{formErrors.altText}</p>
              )}
            </div>
          </div>

          {/* Image Uploads */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Desktop Upload */}
            <div className="p-4 rounded-xl bg-[#FFF8F1] border border-[#E7E0D8] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#1F2937] inline-flex items-center gap-1.5">
                  <Monitor className="w-3.5 h-3.5 text-[#0C2D6B]" />
                  <span>Desktop Image *</span>
                </p>
                <span className="text-[10px] text-[#4B5563]">1200 × 800 px</span>
              </div>

              <input
                ref={desktopInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => handleImageUpload(e, 'desktop')}
                className="hidden"
              />

              <button
                type="button"
                disabled={desktopUploading}
                onClick={() => desktopInputRef.current?.click()}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#0C2D6B] bg-white border border-dashed border-[#0C2D6B]/45 hover:bg-[#EEF3FA] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>
                  {desktopUploading
                    ? `Uploading ${desktopProgress}%...`
                    : form.desktopImageUrl
                      ? 'Replace Desktop Image'
                      : 'Upload Desktop Image'}
                </span>
              </button>

              {desktopUploading && (
                <div className="h-1.5 w-full bg-[#E7E0D8] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#0C2D6B] transition-all"
                    style={{ width: `${desktopProgress}%` }}
                  />
                </div>
              )}

              {form.desktopImageUrl && (
                <div className="flex items-center justify-between text-[11px] text-[#0F766E]">
                  <span className="truncate">Image ready</span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        desktopImageUrl: '',
                        desktopStoragePath: '',
                      }))
                    }
                    className="text-red-700 hover:underline ml-2 cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              )}

              {formErrors.desktopImageUrl && (
                <p className="text-[11px] text-red-600">{formErrors.desktopImageUrl}</p>
              )}
            </div>

            {/* Mobile Upload */}
            <div className="p-4 rounded-xl bg-[#FFF8F1] border border-[#E7E0D8] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#1F2937] inline-flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-[#0C2D6B]" />
                  <span>Mobile Image (Optional)</span>
                </p>
                <span className="text-[10px] text-[#4B5563]">1080 × 720 px</span>
              </div>

              <input
                ref={mobileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => handleImageUpload(e, 'mobile')}
                className="hidden"
              />

              <button
                type="button"
                disabled={mobileUploading}
                onClick={() => mobileInputRef.current?.click()}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#0C2D6B] bg-white border border-dashed border-[#D1C9BF] hover:bg-[#EEF3FA] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>
                  {mobileUploading
                    ? `Uploading ${mobileProgress}%...`
                    : form.mobileImageUrl
                      ? 'Replace Mobile Image'
                      : 'Upload Mobile Image'}
                </span>
              </button>

              {mobileUploading && (
                <div className="h-1.5 w-full bg-[#E7E0D8] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#0F766E] transition-all"
                    style={{ width: `${mobileProgress}%` }}
                  />
                </div>
              )}

              {form.mobileImageUrl ? (
                <div className="flex items-center justify-between text-[11px] text-[#0F766E]">
                  <span className="truncate">Mobile override ready</span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        mobileImageUrl: '',
                        mobileStoragePath: '',
                      }))
                    }
                    className="text-red-700 hover:underline ml-2 cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <p className="text-[11px] text-[#4B5563]">Falls back to desktop image on mobile.</p>
              )}

              {formErrors.mobileImageUrl && (
                <p className="text-[11px] text-red-600">{formErrors.mobileImageUrl}</p>
              )}
            </div>
          </div>

          {/* Redirect URL, Order, Enabled */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
            <div className="sm:col-span-6">
              <label htmlFor="banner-redirect" className="block text-xs font-medium text-[#374151] mb-1">
                Optional Destination URL
              </label>
              <input
                id="banner-redirect"
                type="text"
                maxLength={1000}
                value={form.redirectUrl}
                onChange={(e) => setForm((prev) => ({ ...prev, redirectUrl: e.target.value }))}
                placeholder="/projects or https://..."
                className="w-full px-3 py-2 text-sm border border-[#D1C9BF] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
              />
              {formErrors.redirectUrl && (
                <p className="text-[11px] text-red-600 mt-1">{formErrors.redirectUrl}</p>
              )}
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="banner-order" className="block text-xs font-medium text-[#374151] mb-1">
                Display Order
              </label>
              <input
                id="banner-order"
                type="number"
                min="0"
                step="1"
                value={form.displayOrder}
                onChange={(e) => setForm((prev) => ({ ...prev, displayOrder: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-[#D1C9BF] rounded-lg focus:outline-none focus:border-[#0C2D6B] tabular-nums"
              />
              {formErrors.displayOrder && (
                <p className="text-[11px] text-red-600 mt-1">{formErrors.displayOrder}</p>
              )}
            </div>

            <div className="sm:col-span-3 pt-5">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1F2937] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.enabled}
                  onChange={(e) => setForm((prev) => ({ ...prev, enabled: e.target.checked }))}
                  className="size-4 accent-[#0C2D6B] rounded"
                />
                <span>Enabled</span>
              </label>
            </div>
          </div>

          {/* Schedule */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="banner-start" className="block text-xs font-medium text-[#374151] mb-1">
                Optional Start Date
              </label>
              <input
                id="banner-start"
                type="date"
                value={form.startDate}
                onChange={(e) => setForm((prev) => ({ ...prev, startDate: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-[#D1C9BF] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
              />
              {formErrors.startDate && (
                <p className="text-[11px] text-red-600 mt-1">{formErrors.startDate}</p>
              )}
            </div>
            <div>
              <label htmlFor="banner-end" className="block text-xs font-medium text-[#374151] mb-1">
                Optional End Date
              </label>
              <input
                id="banner-end"
                type="date"
                value={form.endDate}
                onChange={(e) => setForm((prev) => ({ ...prev, endDate: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-[#D1C9BF] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
              />
              {formErrors.endDate && (
                <p className="text-[11px] text-red-600 mt-1">{formErrors.endDate}</p>
              )}
            </div>
          </div>

          {/* Live Curved-Edge Preview */}
          <div className="space-y-2.5 pt-2 border-t border-[#E7E0D8]">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#1F2937]">Safe-Area Preview</p>
              <div className="inline-flex p-0.5 rounded-lg bg-[#FFF8F1] border border-[#E7E0D8]">
                <button
                  type="button"
                  onClick={() => setPreviewTab('desktop')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md cursor-pointer ${
                    previewTab === 'desktop'
                      ? 'bg-[#0C2D6B] text-white'
                      : 'text-[#4B5563] hover:text-[#0C2D6B]'
                  }`}
                >
                  <Monitor className="w-3 h-3" />
                  Desktop
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab('mobile')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md cursor-pointer ${
                    previewTab === 'mobile'
                      ? 'bg-[#0C2D6B] text-white'
                      : 'text-[#4B5563] hover:text-[#0C2D6B]'
                  }`}
                >
                  <Smartphone className="w-3 h-3" />
                  Mobile
                </button>
              </div>
            </div>

            <BannerSafeAreaPreview
              title={form.title}
              desktopUrl={form.desktopImageUrl}
              mobileUrl={form.mobileImageUrl}
              altText={form.altText}
              mode={previewTab}
            />
          </div>

          {/* Footer Buttons */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-[#E7E0D8]">
            <button
              type="button"
              onClick={closeFormModal}
              disabled={saving || desktopUploading || mobileUploading}
              className="px-4 py-2 text-xs font-medium text-[#374151] bg-white border border-[#D1C9BF] hover:bg-[#FFF8F1] rounded-lg transition-colors cursor-pointer disabled:opacity-45"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => handleSave('draft')}
              disabled={saving || desktopUploading || mobileUploading}
              className="px-4 py-2 text-xs font-medium text-[#0C2D6B] bg-[#EEF3FA] hover:bg-[#E2EAF7] rounded-lg transition-colors cursor-pointer disabled:opacity-45"
            >
              {saving ? 'Saving...' : 'Save Draft'}
            </button>
            <button
              type="button"
              onClick={() => handleSave('published')}
              disabled={saving || desktopUploading || mobileUploading}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] rounded-lg transition-colors cursor-pointer disabled:opacity-45"
            >
              {saving ? 'Publishing...' : 'Publish Banner'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Standalone Preview Modal */}
      {previewBanner && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${previewBanner.title}`}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071A40]/70"
          onClick={() => setPreviewBanner(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl bg-white border border-[#E7E0D8] rounded-xl p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#0F766E]">Hero Banner Preview</p>
                <h3 className="text-base font-semibold text-[#1F2937]">{previewBanner.title}</h3>
              </div>
              <div className="flex items-center gap-2">
                <div className="inline-flex p-0.5 rounded-lg bg-[#FFF8F1] border border-[#E7E0D8]">
                  <button
                    type="button"
                    onClick={() => setPreviewModalTab('desktop')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                      previewModalTab === 'desktop' ? 'bg-[#0C2D6B] text-white' : 'text-[#4B5563]'
                    }`}
                  >
                    Desktop
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewModalTab('mobile')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                      previewModalTab === 'mobile' ? 'bg-[#0C2D6B] text-white' : 'text-[#4B5563]'
                    }`}
                  >
                    Mobile
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewBanner(null)}
                  aria-label="Close preview"
                  className="p-2 rounded-lg text-[#4B5563] hover:bg-[#FFF8F1] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <BannerSafeAreaPreview
              title={previewBanner.title}
              desktopUrl={previewBanner.desktopImageUrl}
              mobileUrl={previewBanner.mobileImageUrl}
              altText={previewBanner.altText}
              mode={previewModalTab}
            />
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Hero Banner?"
        message={
          deleteTarget
            ? `Are you sure you want to permanently delete "${deleteTarget.title}" and its uploaded image files? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete Banner"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
