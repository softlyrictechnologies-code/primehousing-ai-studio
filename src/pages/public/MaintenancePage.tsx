import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bell,
  Calendar,
  Clock,
  Mail,
  MapPin,
  Megaphone,
  MessageCircle,
  Phone,
  RefreshCw,
  Wrench,
} from 'lucide-react';
import { buildWhatsAppUrl } from '../../constants/brand';
import {
  MAINTENANCE_UPDATED_EVENT,
  getPublishedMaintenanceRecords,
} from '../../services/maintenanceService';
import { EMPTY_WEBSITE_CONTENT, getPublicSiteContent } from '../../services/publicSiteContent';
import type { MaintenanceRecord, WebsiteContent } from '../../types/realEstate';
import { formatDate } from '../../utils/formatters';
import { sanitizeMailtoHref, sanitizeTelHref } from '../../utils/urlSecurity';
import { EnquiryForm } from '../../components/EnquiryForm';
import { Modal } from '../../components/Modal';
import { ResilientImage } from '../../components/ResilientImage';
import { Breadcrumb, Eyebrow, SectionHeading } from '../../components/SectionPrimitives';

export function MaintenancePage() {
  const [records, setRecords] = useState<MaintenanceRecord[]>([]);
  const [siteContent, setSiteContent] = useState<WebsiteContent>(EMPTY_WEBSITE_CONTENT);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [enquiryService, setEnquiryService] = useState<MaintenanceRecord | null>(null);
  const enquirySectionRef = useRef<HTMLElement | null>(null);

  const displayBrandName =
    !siteContent.companyName || /^prime housing$/i.test(siteContent.companyName.trim())
      ? 'PRIME HOUSING & PROPERTIES'
      : siteContent.companyName;

  const loadMaintenanceData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [publishedRecords, content] = await Promise.all([
        getPublishedMaintenanceRecords(),
        getPublicSiteContent().catch(() => EMPTY_WEBSITE_CONTENT),
      ]);
      setRecords(publishedRecords);
      setSiteContent(content);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Unable to load maintenance updates right now. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = `Maintenance & Layout Care — ${displayBrandName}`;
  }, [displayBrandName]);

  useEffect(() => {
    loadMaintenanceData();
    const handleUpdate = () => {
      loadMaintenanceData();
    };
    window.addEventListener(MAINTENANCE_UPDATED_EVENT, handleUpdate);
    return () => {
      window.removeEventListener(MAINTENANCE_UPDATED_EVENT, handleUpdate);
    };
  }, [loadMaintenanceData]);

  const notices = useMemo(
    () => records.filter((record) => record.recordType === 'notice'),
    [records]
  );
  const services = useMemo(
    () => records.filter((record) => record.recordType === 'service'),
    [records]
  );
  const announcements = useMemo(
    () => records.filter((record) => record.recordType === 'announcement'),
    [records]
  );

  const serviceCategories = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    services.forEach((service) => {
      const cat = String(service.category || '').trim();
      if (cat && !seen.has(cat.toLowerCase())) {
        seen.add(cat.toLowerCase());
        list.push(cat);
      }
    });
    return list;
  }, [services]);

  useEffect(() => {
    if (
      selectedCategory !== 'All' &&
      !serviceCategories.some((c) => c.toLowerCase() === selectedCategory.toLowerCase())
    ) {
      setSelectedCategory('All');
    }
  }, [selectedCategory, serviceCategories]);

  const visibleServices = useMemo(() => {
    if (selectedCategory === 'All') return services;
    return services.filter(
      (service) => service.category.toLowerCase() === selectedCategory.toLowerCase()
    );
  }, [services, selectedCategory]);

  const telHref = sanitizeTelHref(siteContent.contactPhone);
  const mailHref = sanitizeMailtoHref(siteContent.contactEmail);

  const scrollToEnquiryDesk = () => {
    enquirySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="w-full min-w-0">
      {/* Header Band */}
      <section className="full-width-section bg-white border-b border-[#E7E0D8]">
        <div className="page-container py-12 lg:py-16">
          <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Maintenance' }]} />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-8 max-w-3xl">
              <Eyebrow className="mb-1.5">Property &amp; Layout Upkeep</Eyebrow>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-medium text-[#0C2D6B] tracking-tight text-balance">
                Maintenance Services, Notices &amp; Layout Care
              </h1>
              <p className="text-sm sm:text-base text-[#4B5563] mt-3 leading-relaxed">
                Dedicated upkeep for DTCP and RERA-approved residential layouts, boundary security,
                internal road maintenance, utility coordination, and timely resident announcements.
              </p>
            </div>

            <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
              <button
                type="button"
                onClick={scrollToEnquiryDesk}
                className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-[#1F2937] bg-[#F47C1C] hover:bg-[#DF6B0E] rounded-lg transition-colors cursor-pointer"
              >
                Request Maintenance Support
              </button>
              {telHref && (
                <a
                  href={telHref}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0C2D6B] bg-[#EEF3FA] hover:bg-[#E2EAF7] rounded-lg tabular-nums transition-colors"
                >
                  <Phone className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
                  <span>{siteContent.contactPhone}</span>
                </a>
              )}
            </div>
          </div>

          {!loading && !loadError && records.length > 0 && (
            <div className="mt-8 pt-6 border-t border-[#E7E0D8] grid grid-cols-3 gap-4 sm:max-w-xl">
              <div>
                <p className="text-xs text-[#4B5563]">Maintenance Services</p>
                <p className="mt-0.5 text-xl sm:text-2xl font-semibold text-[#0C2D6B] tabular-nums">
                  {services.length}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#4B5563]">Announcements</p>
                <p className="mt-0.5 text-xl sm:text-2xl font-semibold text-[#0F766E] tabular-nums">
                  {announcements.length}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#4B5563]">Important Notices</p>
                <p className="mt-0.5 text-xl sm:text-2xl font-semibold text-[#B45309] tabular-nums">
                  {notices.length}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Main Content Body */}
      <div className="page-container py-12 lg:py-16 space-y-16">
        {loading && (
          <div className="space-y-8" aria-label="Loading maintenance updates">
            <div className="h-32 rounded-xl bg-white border border-[#E7E0D8] animate-pulse" />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-80 rounded-xl bg-white border border-[#E7E0D8] animate-pulse"
                />
              ))}
            </div>
          </div>
        )}

        {!loading && loadError && (
          <div
            role="alert"
            className="p-8 rounded-xl bg-white border border-red-200 text-center space-y-4 max-w-xl mx-auto"
          >
            <AlertCircle className="w-10 h-10 text-red-600 mx-auto" />
            <div>
              <h2 className="font-display text-xl font-medium text-[#1F2937]">
                Unable to Load Maintenance Updates
              </h2>
              <p className="text-sm text-[#4B5563] mt-1">{loadError}</p>
            </div>
            <button
              type="button"
              onClick={loadMaintenanceData}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] rounded-lg cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {!loading && !loadError && records.length === 0 && (
          <section className="rounded-xl bg-white border border-[#E7E0D8] p-10 sm:p-14 text-center max-w-3xl mx-auto space-y-4">
            <div className="size-14 rounded-xl bg-[#EEF3FA] text-[#0C2D6B] grid place-items-center mx-auto">
              <Wrench className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <h2 className="font-display text-2xl font-medium text-[#0C2D6B]">
                No Maintenance Schedules Published Yet
              </h2>
              <p className="text-sm text-[#4B5563] max-w-xl mx-auto leading-relaxed">
                Our maintenance updates, layout upkeep schedules, and public notices will appear
                here once published by the advisory team. For immediate plot or layout support, please
                send an enquiry below.
              </p>
            </div>
            <button
              type="button"
              onClick={scrollToEnquiryDesk}
              className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] rounded-lg transition-colors cursor-pointer"
            >
              Contact Maintenance Desk
            </button>
          </section>
        )}

        {/* Important Notices & Updates */}
        {!loading && !loadError && notices.length > 0 && (
          <section aria-labelledby="maintenance-notices-heading">
            <SectionHeading
              eyebrow="Important Updates"
              title="Important Notices & Resident Advisories"
              description="Time-sensitive layout notices, inspection schedules, and operational alerts for plot owners."
            />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {notices.map((notice) => {
                const recordTel = sanitizeTelHref(notice.contactPhone);
                const recordMail = sanitizeMailtoHref(notice.contactEmail);
                return (
                  <article
                    key={notice.id}
                    className="rounded-xl bg-white border border-[#E7E0D8] overflow-hidden flex flex-col"
                  >
                    {notice.imageUrl && (
                      <div className="aspect-[16/9] w-full bg-[#EEF3FA] overflow-hidden border-b border-[#E7E0D8]">
                        <ResilientImage
                          src={notice.imageUrl}
                          alt={notice.title}
                          fallbackTitle={notice.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="p-6 flex-1 flex flex-col space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="inline-flex items-center gap-2 text-xs font-medium text-[#B45309]">
                          <Bell className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>
                            {notice.category}
                            {notice.effectiveDate ? ` · Effective ${notice.effectiveDate}` : ''}
                          </span>
                        </div>
                        <span className="text-xs text-[#6B7280] tabular-nums shrink-0">
                          {formatDate(notice.publishedAt || notice.updatedAt)}
                        </span>
                      </div>

                      <h3 className="font-display text-xl font-medium text-[#0C2D6B]">
                        {notice.title}
                      </h3>

                      {notice.summary && (
                        <p className="text-sm font-medium text-[#374151] leading-relaxed">
                          {notice.summary}
                        </p>
                      )}

                      <p className="text-sm text-[#4B5563] leading-relaxed whitespace-pre-line flex-1">
                        {notice.description}
                      </p>

                      {(notice.contactPhone || notice.contactEmail) && (
                        <div className="pt-3 border-t border-[#E7E0D8] flex flex-wrap items-center gap-4 text-xs text-[#374151]">
                          {notice.contactPhone &&
                            (recordTel ? (
                              <a
                                href={recordTel}
                                className="inline-flex items-center gap-1.5 font-medium text-[#0C2D6B] hover:underline tabular-nums"
                              >
                                <Phone className="w-3.5 h-3.5 text-[#0F766E]" />
                                <span>{notice.contactPhone}</span>
                              </a>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 tabular-nums">
                                <Phone className="w-3.5 h-3.5 text-[#0F766E]" />
                                <span>{notice.contactPhone}</span>
                              </span>
                            ))}
                          {notice.contactEmail &&
                            (recordMail ? (
                              <a
                                href={recordMail}
                                className="inline-flex items-center gap-1.5 font-medium text-[#0C2D6B] hover:underline break-all"
                              >
                                <Mail className="w-3.5 h-3.5 text-[#0F766E]" />
                                <span>{notice.contactEmail}</span>
                              </a>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 break-all">
                                <Mail className="w-3.5 h-3.5 text-[#0F766E]" />
                                <span>{notice.contactEmail}</span>
                              </span>
                            ))}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Maintenance Services & Categories */}
        {!loading && !loadError && services.length > 0 && (
          <section aria-labelledby="maintenance-services-heading">
            <SectionHeading
              eyebrow="Service Catalogue"
              title="Maintenance Services & Plot Care"
              description="Browse active maintenance services and select a category to view scope and request assistance."
            />

            {/* Interactive Category Filter */}
            {serviceCategories.length > 1 && (
              <div
                role="tablist"
                aria-label="Maintenance service categories"
                className="flex flex-wrap items-center gap-2 mb-8"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === 'All'}
                  onClick={() => setSelectedCategory('All')}
                  className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium border transition-colors cursor-pointer ${
                    selectedCategory === 'All'
                      ? 'bg-[#0C2D6B] text-white border-[#0C2D6B]'
                      : 'bg-white text-[#374151] border-[#E7E0D8] hover:border-[#0C2D6B]/40 hover:bg-[#FFF8F1]'
                  }`}
                >
                  All Categories ({services.length})
                </button>
                {serviceCategories.map((category) => {
                  const count = services.filter(
                    (s) => s.category.toLowerCase() === category.toLowerCase()
                  ).length;
                  const active = selectedCategory.toLowerCase() === category.toLowerCase();
                  return (
                    <button
                      key={category}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedCategory(category)}
                      className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0C2D6B] text-white border-[#0C2D6B]'
                          : 'bg-white text-[#374151] border-[#E7E0D8] hover:border-[#0C2D6B]/40 hover:bg-[#FFF8F1]'
                      }`}
                    >
                      {category} ({count})
                    </button>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleServices.map((service) => {
                const serviceTel = sanitizeTelHref(service.contactPhone);
                return (
                  <article
                    key={service.id}
                    className="rounded-xl bg-white border border-[#E7E0D8] overflow-hidden flex flex-col hover:border-[#0C2D6B]/35 transition-colors"
                  >
                    <div className="aspect-[16/10] w-full bg-[#EEF3FA] overflow-hidden border-b border-[#E7E0D8]">
                      <ResilientImage
                        src={service.imageUrl}
                        alt={service.title}
                        fallbackTitle={service.title}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="p-5 sm:p-6 flex-1 flex flex-col space-y-3">
                      <p className="text-xs font-medium text-[#0F766E]">
                        {service.category}
                        {service.effectiveDate ? ` · ${service.effectiveDate}` : ''}
                      </p>

                      <h3 className="font-display text-xl font-medium text-[#0C2D6B] leading-snug">
                        {service.title}
                      </h3>

                      {service.summary && (
                        <p className="text-sm font-medium text-[#374151] leading-relaxed">
                          {service.summary}
                        </p>
                      )}

                      <p className="text-sm text-[#4B5563] leading-relaxed whitespace-pre-line flex-1">
                        {service.description}
                      </p>

                      <div className="pt-4 border-t border-[#E7E0D8] flex flex-wrap items-center justify-between gap-2.5">
                        <button
                          type="button"
                          onClick={() => setEnquiryService(service)}
                          className="inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] rounded-lg transition-colors cursor-pointer"
                        >
                          Enquire About Service
                        </button>
                        {service.contactPhone &&
                          (serviceTel ? (
                            <a
                              href={serviceTel}
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0C2D6B] hover:underline tabular-nums"
                            >
                              <Phone className="w-3.5 h-3.5 text-[#0F766E]" />
                              <span>{service.contactPhone}</span>
                            </a>
                          ) : (
                            <span className="text-xs text-[#4B5563] tabular-nums">
                              {service.contactPhone}
                            </span>
                          ))}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Maintenance Announcements */}
        {!loading && !loadError && announcements.length > 0 && (
          <section aria-labelledby="maintenance-announcements-heading">
            <SectionHeading
              eyebrow="Schedule & Updates"
              title="Maintenance Announcements"
              description="Recent progress briefings, civil works schedules, and community maintenance updates."
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {announcements.map((item) => (
                <article
                  key={item.id}
                  className="rounded-xl bg-white border border-[#E7E0D8] overflow-hidden flex flex-col sm:flex-row"
                >
                  {item.imageUrl && (
                    <div className="sm:w-52 aspect-[16/10] sm:aspect-auto bg-[#EEF3FA] shrink-0 overflow-hidden border-b sm:border-b-0 sm:border-r border-[#E7E0D8]">
                      <ResilientImage
                        src={item.imageUrl}
                        alt={item.title}
                        fallbackTitle={item.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="p-5 sm:p-6 flex-1 flex flex-col space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#0F766E]">
                        <Megaphone className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{item.category}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#6B7280] tabular-nums">
                        <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {item.effectiveDate || formatDate(item.publishedAt || item.updatedAt)}
                        </span>
                      </span>
                    </div>

                    <h3 className="font-display text-lg sm:text-xl font-medium text-[#0C2D6B]">
                      {item.title}
                    </h3>

                    {item.summary && (
                      <p className="text-sm font-medium text-[#374151] leading-relaxed">
                        {item.summary}
                      </p>
                    )}

                    <p className="text-sm text-[#4B5563] leading-relaxed whitespace-pre-line flex-1">
                      {item.description}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Maintenance Support & Enquiry Section */}
        <section
          ref={enquirySectionRef}
          aria-labelledby="maintenance-enquiry-heading"
          className="pt-4 border-t border-[#E7E0D8]"
        >
          <SectionHeading
            eyebrow="Direct Support"
            title="Maintenance Desk & Enquiry"
            description="Have a question about layout maintenance, plot fencing, water lines, or site upkeep? Send an enquiry directly to our team."
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-4">
              <div className="p-6 rounded-xl bg-white border border-[#E7E0D8] space-y-5">
                <h3
                  id="maintenance-enquiry-heading"
                  className="font-display text-xl font-medium text-[#0C2D6B]"
                >
                  Maintenance Contact Details
                </h3>

                <div className="flex items-start gap-3.5">
                  <div className="size-10 rounded-lg bg-[#EBF7F5] text-[#0F766E] grid place-items-center shrink-0">
                    <MapPin className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#4B5563]">
                      Office Address
                    </p>
                    <p className="mt-1 text-sm text-[#1F2937] leading-relaxed">
                      {siteContent.contactAddress}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="size-10 rounded-lg bg-[#EBF7F5] text-[#0F766E] grid place-items-center shrink-0">
                    <Phone className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#4B5563]">
                      Phone Support
                    </p>
                    {telHref ? (
                      <a
                        href={telHref}
                        className="mt-1 inline-block text-sm font-semibold text-[#0C2D6B] hover:underline tabular-nums"
                      >
                        {siteContent.contactPhone}
                      </a>
                    ) : (
                      <p className="mt-1 text-sm font-semibold text-[#0C2D6B] tabular-nums">
                        {siteContent.contactPhone}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="size-10 rounded-lg bg-[#EBF7F5] text-[#0F766E] grid place-items-center shrink-0">
                    <Mail className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#4B5563]">
                      Email Desk
                    </p>
                    {mailHref ? (
                      <a
                        href={mailHref}
                        className="mt-1 inline-block text-sm font-semibold text-[#0C2D6B] hover:underline break-all"
                      >
                        {siteContent.contactEmail}
                      </a>
                    ) : (
                      <p className="mt-1 text-sm font-semibold text-[#0C2D6B] break-all">
                        {siteContent.contactEmail}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="size-10 rounded-lg bg-[#EBF7F5] text-[#0F766E] grid place-items-center shrink-0">
                    <Clock className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#4B5563]">
                      Support Hours
                    </p>
                    <p className="mt-1 text-sm text-[#1F2937]">{siteContent.officeHours}</p>
                  </div>
                </div>

                <div className="pt-2">
                  <a
                    href={buildWhatsAppUrl(
                      'Hello PRIME HOUSING, I would like to enquire about property/layout maintenance services.'
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#EBF7F5] hover:bg-[#D8F0EC] text-[#0F766E] text-sm font-semibold transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Message Maintenance Desk on WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white border border-[#E7E0D8] rounded-xl p-6 sm:p-8">
              <div className="mb-4">
                <h3 className="font-display text-xl font-medium text-[#0C2D6B]">
                  Send a Maintenance Enquiry
                </h3>
                <p className="text-xs sm:text-sm text-[#4B5563] mt-1">
                  Share your layout name, plot number, or maintenance requirement and our team will
                  respond promptly.
                </p>
              </div>
              <EnquiryForm
                mode="general"
                source="maintenance-page"
                showCategorySelect
                defaultCategory="Maintenance & Layout Support"
              />
            </div>
          </div>
        </section>
      </div>

      {/* Service-specific Quick Enquiry Modal */}
      <Modal
        open={Boolean(enquiryService)}
        onClose={() => setEnquiryService(null)}
        titleId="maintenance-service-enquiry-title"
      >
        {enquiryService && (
          <div className="p-6 space-y-4">
            <div className="pr-8">
              <Eyebrow className="mb-1">Maintenance Enquiry</Eyebrow>
              <h2
                id="maintenance-service-enquiry-title"
                className="font-display text-xl font-medium text-[#0C2D6B]"
              >
                {enquiryService.title}
              </h2>
              <p className="text-xs text-[#4B5563] mt-1">{enquiryService.category}</p>
            </div>
            <EnquiryForm
              mode="general"
              source="maintenance-page"
              showCategorySelect
              defaultCategory="Maintenance & Layout Support"
              initialMessage={`I would like more information regarding "${enquiryService.title}" (${enquiryService.category}).`}
              onCancel={() => setEnquiryService(null)}
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
