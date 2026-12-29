import { Clock, Mail, MapPin, MessageCircle, Phone, Shield, Wrench } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BRAND_NAME, OFFICIAL_LOGO_URL, buildWhatsAppUrl } from '../constants/brand';
import type { WebsiteContent } from '../types/realEstate';
import { sanitizeMailtoHref, sanitizeTelHref } from '../utils/urlSecurity';
import { EnquiryForm } from './EnquiryForm';
import { ResilientImage } from './ResilientImage';

interface SiteMaintenanceScreenProps {
  content: WebsiteContent;
  previewMode?: boolean;
  headlineOverride?: string;
  messageOverride?: string;
  expectedResumeOverride?: string;
  imageUrlOverride?: string;
  showEnquiryOverride?: boolean;
}

export function SiteMaintenanceScreen({
  content,
  previewMode = false,
  headlineOverride,
  messageOverride,
  expectedResumeOverride,
  imageUrlOverride,
  showEnquiryOverride,
}: SiteMaintenanceScreenProps) {
  const sm = content.siteMaintenance;
  const headline =
    headlineOverride ?? sm?.publishedHeadline ?? 'Website Under Scheduled Maintenance';
  const message =
    messageOverride ??
    sm?.publishedMessage ??
    'We are currently updating our property listings and layout information. Please contact our Chengalpattu advisory desk directly.';
  const expectedResume = expectedResumeOverride ?? sm?.publishedExpectedResume ?? '';
  const imageUrl = imageUrlOverride ?? sm?.publishedImageUrl ?? '';
  const showEnquiry = showEnquiryOverride ?? (sm?.publishedShowEnquiry !== false);

  const telHref = sanitizeTelHref(content.contactPhone);
  const mailHref = sanitizeMailtoHref(content.contactEmail);
  const displayBrandName =
    !content.companyName || /^prime housing$/i.test(content.companyName.trim())
      ? BRAND_NAME
      : content.companyName;

  return (
    <div className="min-h-screen bg-[#FFF8F1] text-[#1F2937] flex flex-col">
      <header className="bg-white border-b border-[#E7E0D8]">
        <div className="page-container h-[72px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={OFFICIAL_LOGO_URL}
              alt={displayBrandName}
              referrerPolicy="no-referrer"
              className="h-10 w-auto object-contain shrink-0"
            />
            <span className="font-display text-sm sm:text-base font-semibold text-[#0C2D6B] truncate">
              {displayBrandName}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {telHref && (
              <a
                href={telHref}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EEF3FA] text-[#0C2D6B] text-xs font-semibold tabular-nums"
              >
                <Phone className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
                <span>{content.contactPhone}</span>
              </a>
            )}
            {!previewMode && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E7E0D8] text-xs font-medium text-[#4B5563] hover:text-[#0C2D6B] hover:bg-[#FFF8F1]"
              >
                <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Admin</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 page-container py-10 sm:py-14 space-y-10">
        {previewMode && (
          <div className="p-3 rounded-lg bg-[#FEF3E9] border border-[#F47C1C]/40 text-xs font-medium text-[#9A3412]">
            Admin Preview — This is how visitors will see the website while Maintenance Mode is published.
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Notice & Official Advisory Contact */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white border border-[#E7E0D8] rounded-xl overflow-hidden">
              {imageUrl && (
                <div className="aspect-[16/9] w-full bg-[#EEF3FA] border-b border-[#E7E0D8] overflow-hidden">
                  <ResilientImage
                    src={imageUrl}
                    alt={headline}
                    fallbackTitle={headline}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div className="p-6 sm:p-8 space-y-4">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
                  <Wrench className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Scheduled Website Maintenance</span>
                </div>

                <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-medium text-[#0C2D6B] tracking-tight text-balance">
                  {headline}
                </h1>

                <p className="text-sm sm:text-base text-[#374151] leading-relaxed whitespace-pre-line">
                  {message}
                </p>

                {expectedResume && (
                  <div className="pt-4 border-t border-[#E7E0D8] flex items-center gap-2.5 text-xs sm:text-sm text-[#4B5563]">
                    <Clock className="w-4 h-4 text-[#F47C1C] shrink-0" aria-hidden="true" />
                    <span>
                      Expected Availability:{' '}
                      <strong className="text-[#0C2D6B] font-semibold">{expectedResume}</strong>
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white border border-[#E7E0D8] rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-medium text-[#0C2D6B]">
                Direct Advisory Support Remains Available
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm text-[#374151]">
                <div className="flex items-start gap-2.5">
                  <Phone className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-xs text-[#6B7280]">Phone</p>
                    {telHref ? (
                      <a
                        href={telHref}
                        className="font-semibold text-[#0C2D6B] hover:underline tabular-nums"
                      >
                        {content.contactPhone}
                      </a>
                    ) : (
                      <span className="font-semibold text-[#0C2D6B] tabular-nums">
                        {content.contactPhone}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Mail className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-xs text-[#6B7280]">Email</p>
                    {mailHref ? (
                      <a
                        href={mailHref}
                        className="font-semibold text-[#0C2D6B] hover:underline break-all"
                      >
                        {content.contactEmail}
                      </a>
                    ) : (
                      <span className="font-semibold text-[#0C2D6B] break-all">
                        {content.contactEmail}
                      </span>
                    )}
                  </div>
                </div>

                <div className="sm:col-span-2 flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-xs text-[#6B7280]">Advisory Office</p>
                    <p className="text-[#1F2937]">{content.contactAddress}</p>
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <a
                  href={buildWhatsAppUrl(
                    'Hello PRIME HOUSING, I would like to connect regarding your plots and properties.'
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#EBF7F5] hover:bg-[#D8F0EC] text-[#0F766E] text-xs sm:text-sm font-semibold transition-colors"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>WhatsApp Advisory Desk</span>
                </a>
              </div>
            </div>
          </div>

          {/* Right Column: Optional Direct Enquiry Desk */}
          {showEnquiry && (
            <div className="lg:col-span-5 bg-white border border-[#E7E0D8] rounded-xl p-6 sm:p-7">
              <h2 className="font-display text-xl font-medium text-[#0C2D6B]">
                Need Immediate Assistance?
              </h2>
              <p className="text-xs sm:text-sm text-[#4B5563] mt-1 mb-4">
                Leave your contact details and our team will reach out during office hours (
                {content.officeHours}).
              </p>
              {previewMode ? (
                <div className="p-4 rounded-lg bg-[#FFF8F1] border border-dashed border-[#D1C9BF] text-xs text-[#4B5563] text-center">
                  Direct Enquiry Form is enabled and ready for visitors on the live maintenance page.
                </div>
              ) : (
                <EnquiryForm
                  mode="general"
                  source="site-maintenance-page"
                  showCategorySelect
                  defaultCategory="Maintenance & Layout Support"
                />
              )}
            </div>
          )}
        </div>
      </main>

      <footer className="border-t border-[#E7E0D8] bg-white">
        <div className="page-container py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#6B7280]">
          <span>
            © {new Date().getFullYear()} {displayBrandName}. All rights reserved.
          </span>
          {!previewMode && (
            <Link to="/admin/login" className="text-[#0C2D6B] hover:underline font-medium">
              Administrator Sign In
            </Link>
          )}
        </div>
      </footer>
    </div>
  );
}
