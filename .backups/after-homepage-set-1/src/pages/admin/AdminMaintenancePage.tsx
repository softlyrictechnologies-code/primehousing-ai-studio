import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Eye, Globe, ShieldAlert, Wrench, X } from 'lucide-react';
import { useAdminAuth } from '../../admin/context/AdminAuthContext';
import {
  getAdminMaintenanceConfig,
  publishMaintenanceModeAdmin,
  saveMaintenanceDraftAdmin,
} from '../../admin/services/adminMaintenanceService';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { MaintenancePage } from '../../components/MaintenancePage';
import { DEFAULT_MAINTENANCE_MODE } from '../../services/maintenanceService';
import type { MaintenanceModeConfig } from '../../types/realEstate';
import { formatDateTime } from '../../utils/formatters';

export function AdminMaintenancePage() {
  const { role } = useAdminAuth();
  const normalizedRole = String(role || 'admin').toLowerCase().replace('-', '_');
  const canMutate = normalizedRole !== 'support';

  const [config, setConfig] = useState<MaintenanceModeConfig>(DEFAULT_MAINTENANCE_MODE);
  const [draftEnabled, setDraftEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savingDraft, setSavingDraft] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadConfig = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const loaded = await getAdminMaintenanceConfig();
      setConfig(loaded);
      setDraftEnabled(loaded.draftEnabled);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load maintenance settings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Maintenance Management — PRIME HOUSING Admin';
    loadConfig();
  }, [loadConfig]);

  useEffect(() => {
    if (!previewOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPreviewOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewOpen]);

  const handleSaveDraft = async () => {
    if (!canMutate || savingDraft || publishing) return;
    setError('');
    setNotice('');
    setSavingDraft(true);
    try {
      const updated = await saveMaintenanceDraftAdmin(draftEnabled);
      setConfig(updated);
      setDraftEnabled(updated.draftEnabled);
      setNotice('Maintenance draft saved. Public website status has not changed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save maintenance draft.');
    } finally {
      setSavingDraft(false);
    }
  };

  const handleConfirmPublish = async () => {
    if (!canMutate || publishing) return;
    setConfirmOpen(false);
    setError('');
    setNotice('');
    setPublishing(true);
    try {
      const updated = await publishMaintenanceModeAdmin(draftEnabled);
      setConfig(updated);
      setDraftEnabled(updated.draftEnabled);
      setNotice(
        updated.enabled
          ? 'Maintenance Mode is now ON. Public visitors immediately see the maintenance page.'
          : 'Maintenance Mode is now OFF. The public Prime Housing website is live.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to publish maintenance status.');
    } finally {
      setPublishing(false);
    }
  };

  const hasUnpublishedDraft = draftEnabled !== config.enabled;

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#1F2937]">
            Maintenance Management
          </h1>
          <p className="text-xs text-[#4B5563] mt-1">
            Control whether the public Prime Housing website is live or offline for scheduled maintenance. Administrator access remains available in both states.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setPreviewOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-[#0C2D6B] bg-white border border-[#D1C9BF] hover:bg-[#EEF3FA] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Eye className="w-4 h-4" />
          <span>Preview Maintenance Page</span>
        </button>
      </div>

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

      {loading ? (
        <div className="space-y-4">
          <div className="h-28 bg-white border border-[#E7E0D8] rounded-xl animate-pulse" />
          <div className="h-52 bg-white border border-[#E7E0D8] rounded-xl animate-pulse" />
        </div>
      ) : (
        <>
          {/* Current Published Public Status */}
          <section className="bg-white border border-[#E7E0D8] rounded-xl p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div
                  className={`p-2.5 rounded-lg shrink-0 ${
                    config.enabled
                      ? 'bg-[#FEF3E9] text-[#B45309]'
                      : 'bg-[#EBF7F5] text-[#0F766E]'
                  }`}
                >
                  {config.enabled ? (
                    <ShieldAlert className="w-5 h-5" />
                  ) : (
                    <Globe className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <p className="text-xs font-medium text-[#4B5563]">Current Public Website Status</p>
                  <p
                    className={`text-base font-semibold mt-0.5 ${
                      config.enabled ? 'text-[#B45309]' : 'text-[#0F766E]'
                    }`}
                  >
                    {config.enabled
                      ? 'Maintenance Mode ON (Public Site Offline)'
                      : 'Live (Public Site Online)'}
                  </p>
                  <p className="text-xs text-[#4B5563] mt-1">
                    {config.enabled
                      ? 'Public visitors are immediately routed to the pure-white maintenance page with zero homepage flash.'
                      : 'All public pages, projects, and property listings are accessible to visitors.'}
                  </p>
                </div>
              </div>

              <div className="text-xs text-[#4B5563] sm:text-right shrink-0 space-y-1 tabular-nums">
                <p>
                  Last Published:{' '}
                  <span className="font-medium text-[#1F2937]">
                    {config.publishedAt ? formatDateTime(config.publishedAt) : 'Not published yet'}
                  </span>
                </p>
                {config.updatedBy && (
                  <p>
                    Updated by: <span className="font-medium text-[#1F2937]">{config.updatedBy}</span>
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Maintenance Mode Toggle & Publishing Controls */}
          <section className="bg-white border border-[#E7E0D8] rounded-xl p-6 space-y-6">
            <div className="pb-4 border-b border-[#E7E0D8] flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Wrench className="w-4 h-4 text-[#0C2D6B]" />
                <h2 className="text-base font-semibold text-[#1F2937]">
                  Maintenance Mode Controls
                </h2>
              </div>
              {hasUnpublishedDraft && (
                <span className="text-xs font-medium text-[#B45309]">
                  Unpublished change ready
                </span>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-[#FFF8F1] border border-[#E7E0D8]">
              <div>
                <p id="maintenance-toggle-label" className="text-sm font-semibold text-[#1F2937]">
                  Enable Maintenance Mode
                </p>
                <p className="text-xs text-[#4B5563] mt-1">
                  Toggle ON to prepare maintenance mode, then click Publish Maintenance to update the live website.
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span
                  className={`text-xs font-semibold tabular-nums ${
                    draftEnabled ? 'text-[#B45309]' : 'text-[#0F766E]'
                  }`}
                >
                  {draftEnabled ? 'ON (Offline)' : 'OFF (Live)'}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={draftEnabled}
                  aria-labelledby="maintenance-toggle-label"
                  disabled={!canMutate || savingDraft || publishing}
                  onClick={() => {
                    setNotice('');
                    setDraftEnabled((prev) => !prev);
                  }}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                    draftEnabled ? 'bg-[#F47C1C]' : 'bg-[#D1C9BF]'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                      draftEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>

            {!canMutate && (
              <p className="text-xs text-[#B45309]">
                Your role has read-only access to Maintenance Management. Contact an Administrator or Super Admin to publish changes.
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={!canMutate || savingDraft || publishing}
                  onClick={handleSaveDraft}
                  className="px-4 py-2.5 text-xs font-medium text-[#1F2937] bg-white border border-[#D1C9BF] hover:bg-[#FFF8F1] disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer"
                >
                  {savingDraft ? 'Saving Draft...' : 'Save Draft'}
                </button>

                <button
                  type="button"
                  disabled={!canMutate || publishing || savingDraft}
                  onClick={() => setConfirmOpen(true)}
                  className="px-5 py-2.5 text-xs font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer"
                >
                  {publishing
                    ? 'Publishing...'
                    : draftEnabled
                      ? 'Publish Maintenance'
                      : 'Publish Live Website'}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F766E] hover:underline cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview what visitors will see</span>
              </button>
            </div>
          </section>
        </>
      )}

      {/* Confirmation Dialog before changing live website state */}
      <ConfirmDialog
        open={confirmOpen}
        title={draftEnabled ? 'Enable Public Maintenance Mode?' : 'Disable Maintenance Mode & Go Live?'}
        message={
          draftEnabled
            ? 'Public visitors will immediately see the minimal "Offline for maintenance" screen instead of the Prime Housing website. Administrators will still retain full dashboard access.'
            : 'The maintenance page will be removed and the normal Prime Housing website will become immediately accessible to all public visitors.'
        }
        confirmLabel={draftEnabled ? 'Publish Maintenance ON' : 'Publish Live Website'}
        destructive={draftEnabled}
        onConfirm={handleConfirmPublish}
        onCancel={() => setConfirmOpen(false)}
      />

      {/* Full-Screen Preview Modal (renders exact pure MaintenancePage without changing live state) */}
      {previewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Maintenance Page Preview"
          className="fixed inset-0 z-50 bg-white overflow-y-auto"
        >
          <div className="fixed top-4 right-4 z-10 flex items-center gap-2">
            <span className="px-3 py-1.5 text-xs font-medium text-[#374151] bg-[#FFF8F1] border border-[#E7E0D8] rounded-lg shadow-sm">
              Admin Preview (Not Live)
            </span>
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] rounded-lg shadow-sm transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Exit Preview</span>
            </button>
          </div>
          <MaintenancePage updateTitle={false} />
        </div>
      )}
    </div>
  );
}
