import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  FileCheck2,
  GitCompareArrows,
  MapPin,
  MessageSquare,
  Phone,
  Route,
  XCircle,
} from 'lucide-react';
import { OFFICIAL_WHATSAPP_DISPLAY } from '../../constants/brand';
import { getPropertyById, getPublishedProperties } from '../../services/propertyService';
import type { Property } from '../../types/realEstate';
import { computePricePerSqFt, formatCurrency } from '../../utils/formatters';
import { sanitizeTelHref } from '../../utils/urlSecurity';
import { useCompareProperties, useRecentlyViewed } from '../../hooks/useBuyerTools';
import { ApprovalBadge } from '../../components/ApprovalBadge';
import { CompareProperties } from '../../components/CompareProperties';
import { EMICalculator } from '../../components/EMICalculator';
import { EnquiryForm } from '../../components/EnquiryForm';
import { FavouriteButton } from '../../components/FavouriteButton';
import { LocationMap } from '../../components/LocationMap';
import { PropertyGallery } from '../../components/PropertyGallery';
import { PropertySpecifications } from '../../components/PropertySpecifications';
import { RecentlyViewed } from '../../components/RecentlyViewed';
import { Breadcrumb } from '../../components/SectionPrimitives';
import { SiteVisitForm } from '../../components/SiteVisitForm';
import { WhatsAppButton } from '../../components/WhatsAppButton';

export function PropertyDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const [property, setProperty] = useState<Property | null>(null);
  const [allPublished, setAllPublished] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [formTab, setFormTab] = useState<'enquiry' | 'visit'>('enquiry');

  const { recordViewed } = useRecentlyViewed();
  const { isCompared, toggleCompare } = useCompareProperties();

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!id) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const [data, list] = await Promise.all([
          getPropertyById(id, { includeResalePlots: true }),
          getPublishedProperties({ includeResalePlots: true }).catch(() => [] as Property[]),
        ]);
        if (active) {
          setProperty(data);
          setAllPublished(list);
          if (data) {
            document.title = `${data.title} (${data.propertyRef}) — PRIME HOUSING & PROPERTIES`;
            recordViewed(data.id);
          }
        }
      } catch (err) {
        if (active) {
          setLoadError(
            err instanceof Error ? err.message : 'Unable to load property details.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [id, recordViewed]);

  const scrollToEnquiry = (tab: 'enquiry' | 'visit') => {
    setFormTab(tab);
    const el = document.getElementById('enquiry-form');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (loading) {
    return (
      <div className="page-container py-12 space-y-6">
        <div className="h-24 rounded-xl bg-white border border-[#E7E0D8] animate-pulse" />
        <div className="h-[460px] rounded-xl bg-white border border-[#E7E0D8] animate-pulse" />
      </div>
    );
  }

  if (!property) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-medium text-[#0C2D6B] mb-3">
          {loadError ? 'Unable to Load Property' : 'Property Not Found'}
        </h1>
        <p className="text-sm text-[#4B5563] mb-6">
          {loadError ||
            'This listing may have been removed or is not currently published for public viewing.'}
        </p>
        <Link
          to="/properties"
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] rounded-lg transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Properties</span>
        </Link>
      </div>
    );
  }

  const perSqFt = computePricePerSqFt(property.price, property.area, property.areaUnit);
  const compared = isCompared(property.id);
  const telHref = sanitizeTelHref(OFFICIAL_WHATSAPP_DISPLAY);
  const fullAddress =
    property.fullAddress ||
    [property.village, property.town, property.district].filter(Boolean).join(', ') ||
    property.location;

  return (
    <div className="w-full min-w-0">
      {/* Top White Summary Band */}
      <section className="full-width-section bg-white border-b border-[#E7E0D8]">
        <div className="page-container py-8 lg:py-10">
          <Breadcrumb
            items={[
              { label: 'Home', to: '/' },
              { label: 'Properties', to: '/properties' },
              { label: property.propertyRef || property.title },
            ]}
          />

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                {property.propertyRef && (
                  <span className="px-2.5 py-0.5 rounded bg-[#0C2D6B] text-white font-mono text-xs font-medium">
                    {property.propertyRef}
                  </span>
                )}
                <span className="px-2.5 py-0.5 rounded-full bg-[#EBF7F5] text-[#0F766E] text-xs font-semibold">
                  {property.propertyType}
                </span>
                {property.status === 'published' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EBF7F5] text-[#0F766E] text-xs font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Available
                  </span>
                )}
                {property.status === 'sold' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EEF3FA] text-[#0C2D6B] text-xs font-semibold">
                    <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    Sold
                  </span>
                )}
                {property.status === 'unavailable' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FEF3E9] text-[#9A3412] text-xs font-semibold">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    Under Negotiation
                  </span>
                )}
                {property.approvalDetails && <ApprovalBadge approvalText={property.approvalDetails} />}
              </div>

              <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#0C2D6B] tracking-tight">
                {property.title}
              </h1>
              <p className="mt-2 flex items-center gap-1.5 text-sm text-[#4B5563]">
                <MapPin className="w-4 h-4 text-[#0F766E] shrink-0" aria-hidden="true" />
                <span>
                  {property.location}
                  {property.district && !property.location.includes(property.district)
                    ? `, ${property.district}`
                    : ''}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3.5 shrink-0">
              <div className="text-left lg:text-right mr-1">
                <p className="text-xs text-[#4B5563] mb-1">Asking Price</p>
                <p className="inline-flex items-center px-3.5 py-1.5 rounded-lg bg-[#FEF3E9] border border-[#F47C1C]/35 text-2xl sm:text-3xl font-semibold text-[#9A3412] tabular-nums">
                  {property.price > 0 ? formatCurrency(property.price) : 'Price on Request'}
                </p>
                {perSqFt !== null && (
                  <p className="mt-1 text-xs text-[#4B5563] tabular-nums">
                    ≈ {formatCurrency(perSqFt)} / sq.ft
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <FavouriteButton
                  propertyId={property.id}
                  propertyTitle={property.title}
                  variant="button"
                />
                <button
                  type="button"
                  onClick={() => toggleCompare(property.id)}
                  aria-pressed={compared}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    compared
                      ? 'bg-[#0C2D6B] text-white border-[#0C2D6B]'
                      : 'bg-white text-[#374151] border-[#E7E0D8] hover:border-[#0C2D6B]'
                  }`}
                >
                  <GitCompareArrows className="w-4 h-4" aria-hidden="true" />
                  <span>{compared ? 'Comparing' : 'Compare'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => scrollToEnquiry('visit')}
                  disabled={property.status === 'sold'}
                  className={`px-5 py-2.5 text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                    property.status === 'sold'
                      ? 'bg-[#D1C9BF] text-[#4B5563] cursor-not-allowed'
                      : 'text-[#1F2937] bg-[#F47C1C] hover:bg-[#DF6B0E] active:scale-[0.98]'
                  }`}
                >
                  {property.status === 'sold' ? 'Property Sold' : 'Book Site Visit'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Band */}
      <section className="page-container py-10 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left 8 Columns */}
          <div className="lg:col-span-8 space-y-8">
            <PropertyGallery images={property.images} title={property.title} />

            <PropertySpecifications property={property} />

            {/* About This Property & Highlights */}
            <section className="bg-white border border-[#E7E0D8] rounded-xl p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="font-display text-2xl font-medium text-[#0C2D6B] mb-3">
                  About This Property
                </h2>
                <p className="text-base text-[#374151] leading-relaxed whitespace-pre-line">
                  {property.description}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t border-[#E7E0D8]">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-[#0C2D6B] mb-2">
                    <MapPin className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
                    <span>Location &amp; Address</span>
                  </h3>
                  <p className="text-sm text-[#374151]">{fullAddress}</p>
                  <p className="text-xs text-[#4B5563] mt-1">
                    District: {property.district}
                    {property.town ? ` · Town: ${property.town}` : ''}
                    {property.village ? ` · Village: ${property.village}` : ''}
                  </p>
                </div>

                {property.roadAccess && (
                  <div>
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-[#0C2D6B] mb-2">
                      <Route className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
                      <span>Road Access</span>
                    </h3>
                    <p className="text-sm text-[#374151] leading-relaxed">{property.roadAccess}</p>
                  </div>
                )}
              </div>

              {property.approvalDetails && (
                <div className="pt-6 border-t border-[#E7E0D8]">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-[#0C2D6B] mb-2">
                    <FileCheck2 className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
                    <span>Verified Approval &amp; Title Documentation</span>
                  </h3>
                  <p className="text-sm text-[#374151] leading-relaxed">
                    {property.approvalDetails}
                  </p>
                </div>
              )}

              {property.features.length > 0 && (
                <div className="pt-6 border-t border-[#E7E0D8]">
                  <h3 className="text-sm font-semibold text-[#0C2D6B] mb-3">Key Highlights</h3>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {property.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2 text-sm text-[#374151]">
                        <CheckCircle2
                          className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            <LocationMap
              title="Property Location & Directions"
              address={fullAddress}
              latitude={property.latitude}
              longitude={property.longitude}
            />

            {property.price > 0 && (
              <EMICalculator
                initialPrice={property.price}
                title="Estimate Monthly Loan EMI for This Property"
              />
            )}
          </div>

          {/* Right 4 Columns: Sticky Enquiry & Site Visit Desk */}
          <aside id="enquiry-form" className="lg:col-span-4 lg:sticky lg:top-[112px] space-y-4">
            <div className="bg-white border border-[#E7E0D8] rounded-xl p-6 shadow-sm space-y-4">
              <div>
                <p className="text-xs font-mono font-medium text-[#0F766E] mb-1">
                  Ref: {property.propertyRef}
                </p>
                <h2 className="font-display text-2xl font-medium text-[#0C2D6B]">
                  {formTab === 'enquiry' ? 'Enquire About This Property' : 'Book a Site Visit'}
                </h2>
                <p className="text-xs text-[#4B5563] leading-relaxed mt-1">
                  Request survey plans, DTCP/CMDA approval copies, or arrange an escorted site visit.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#FAF6F2] border border-[#E7E0D8]">
                <button
                  type="button"
                  onClick={() => setFormTab('enquiry')}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    formTab === 'enquiry'
                      ? 'bg-[#0C2D6B] text-white'
                      : 'text-[#4B5563] hover:text-[#0C2D6B]'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Send Enquiry</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFormTab('visit')}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    formTab === 'visit'
                      ? 'bg-[#0C2D6B] text-white'
                      : 'text-[#4B5563] hover:text-[#0C2D6B]'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Site Visit</span>
                </button>
              </div>

              {formTab === 'enquiry' ? (
                <EnquiryForm mode="property" property={property} source="property-detail" />
              ) : (
                <SiteVisitForm property={property} compact />
              )}

              <div className="pt-3 border-t border-[#E7E0D8] flex flex-col gap-2">
                {telHref && (
                  <a
                    href={telHref}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-[#0C2D6B] bg-[#EEF3FA] hover:bg-[#E2EAF7] rounded-lg transition-colors"
                  >
                    <Phone className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
                    <span className="tabular-nums">Call Desk: {OFFICIAL_WHATSAPP_DISPLAY}</span>
                  </a>
                )}
                <WhatsAppButton
                  variant="outline"
                  label="WhatsApp Property Advisor"
                  className="w-full justify-center"
                  message={`Hello PRIME HOUSING, I would like details on ${property.title} (${property.propertyRef}) in ${property.location}.`}
                />
              </div>
            </div>
          </aside>
        </div>
      </section>

      <RecentlyViewed properties={allPublished} excludeId={property.id} />
      <CompareProperties properties={allPublished} />
    </div>
  );
}
