import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileCheck2,
  MapPin,
  Route,
  XCircle,
} from 'lucide-react';
import { getPropertyById } from '../../services/propertyService';
import { createInquiry } from '../../services/inquiryService';
import type { Property } from '../../types/realEstate';
import { formatArea, formatCurrency, formatDate } from '../../utils/formatters';
import {
  focusFirstInvalidField,
  validateEmail,
  validateIndianMobile,
  validateTextLength,
} from '../../utils/validation';
import { ResilientImage } from '../../components/ResilientImage';

type PropertyEnquiryField = 'buyerName' | 'phone' | 'email' | 'message';
const ENQUIRY_FIELD_ORDER: PropertyEnquiryField[] = ['buyerName', 'phone', 'email', 'message'];

export function PropertyDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  // Enquiry Form state
  const enquiryNameRef = useRef<HTMLInputElement>(null);
  const enquiryPhoneRef = useRef<HTMLInputElement>(null);
  const enquiryEmailRef = useRef<HTMLInputElement>(null);
  const enquiryMessageRef = useRef<HTMLTextAreaElement>(null);
  const submitLockRef = useRef(false);
  const [buyerName, setBuyerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<PropertyEnquiryField, string>>>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!id) {
        setLoading(false);
        return;
      }
      try {
        const data = await getPropertyById(id);
        if (active) {
          setProperty(data);
          setActiveImageIdx(0);
          if (data) {
            document.title = `${data.title} (${data.propertyRef}) — PRIME HOUSING`;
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
  }, [id]);

  const scrollToEnquiry = () => {
    const el = document.getElementById('enquiry-form');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => enquiryNameRef.current?.focus(), 300);
  };

  const validateField = (field: PropertyEnquiryField, value: string): string | undefined => {
    switch (field) {
      case 'buyerName': {
        const res = validateTextLength(value, 'your full name', { required: true, min: 2, max: 120 });
        return res.valid ? undefined : res.error;
      }
      case 'phone': {
        const res = validateIndianMobile(value, { required: true });
        return res.valid ? undefined : res.error;
      }
      case 'email': {
        const res = validateEmail(value, { required: false });
        return res.valid ? undefined : res.error;
      }
      case 'message': {
        const res = validateTextLength(value, 'an enquiry message', {
          required: true,
          min: 8,
          max: 2000,
        });
        return res.valid ? undefined : res.error;
      }
    }
  };

  const handleFieldBlur = (field: PropertyEnquiryField, value: string) => {
    const err = validateField(field, value);
    setFieldErrors((prev) => ({ ...prev, [field]: err }));
  };

  const handleFieldChange = (field: PropertyEnquiryField, value: string) => {
    if (field === 'buyerName') setBuyerName(value);
    if (field === 'phone') setPhone(value);
    if (field === 'email') setEmail(value);
    if (field === 'message') setMessage(value);

    if (fieldErrors[field]) {
      const err = validateField(field, value);
      setFieldErrors((prev) => ({ ...prev, [field]: err }));
    }
    if (formError) setFormError('');
  };

  const handleEnquirySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!property || submitLockRef.current || submitting) return;
    setFormError('');

    const nextErrors: Partial<Record<PropertyEnquiryField, string>> = {
      buyerName: validateField('buyerName', buyerName),
      phone: validateField('phone', phone),
      email: validateField('email', email),
      message: validateField('message', message),
    };
    setFieldErrors(nextErrors);

    const firstInvalid = ENQUIRY_FIELD_ORDER.find((f) => Boolean(nextErrors[f]));
    if (firstInvalid) {
      setFormError(nextErrors[firstInvalid] || 'Please correct the highlighted fields.');
      focusFirstInvalidField(ENQUIRY_FIELD_ORDER, nextErrors, {
        buyerName: enquiryNameRef.current,
        phone: enquiryPhoneRef.current,
        email: enquiryEmailRef.current,
        message: enquiryMessageRef.current,
      });
      return;
    }

    const cleanPhone = validateIndianMobile(phone, { required: true }).normalized || phone.trim();
    const cleanEmail = validateEmail(email, { required: false }).normalized || '';

    submitLockRef.current = true;
    setSubmitting(true);
    try {
      const saved = await createInquiry({
        name: buyerName.trim(),
        phone: cleanPhone,
        email: cleanEmail,
        propertyId: property.id,
        propertyTitle: property.title,
        message: message.trim(),
        source: 'property-detail',
      });
      setSubmittedRef(saved.enquiryRef);
      setBuyerName('');
      setPhone('');
      setEmail('');
      setMessage('');
      setFieldErrors({});
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Could not save your enquiry. Please try again.'
      );
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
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

  const activeImage = property.images[activeImageIdx] || property.images[0];

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
      <div className="mb-6">
        <Link
          to="/properties"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F766E] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Properties</span>
        </Link>
      </div>

      {/* Title & Summary Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#E7E0D8] mb-8">
        <div>
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#4B5563] mb-2">
            <span className="font-mono text-[#0F766E] font-medium">{property.propertyRef}</span>
            <span aria-hidden="true">·</span>
            <span className="px-2 py-0.5 rounded bg-[#EBF7F5] text-[#0F766E] font-medium">
              {property.propertyType}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {property.location}, {property.district}
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#0C2D6B] tracking-tight">
            {property.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-6 shrink-0">
          <div>
            <p className="text-xs text-[#4B5563] mb-1">Asking Price</p>
            <p className="inline-flex items-center px-3 py-1 rounded-lg bg-[#FEF3E9] border border-[#F47C1C]/35 text-2xl sm:text-3xl font-semibold text-[#9A3412] tabular-nums">
              {formatCurrency(property.price)}
            </p>
          </div>
          <button
            type="button"
            onClick={scrollToEnquiry}
            disabled={property.status === 'sold'}
            className={`px-6 py-3 text-sm font-semibold rounded-lg transition-colors ${
              property.status === 'sold'
                ? 'bg-[#D1C9BF] text-[#4B5563] cursor-not-allowed'
                : 'text-white bg-[#0C2D6B] hover:bg-[#092252]'
            }`}
          >
            {property.status === 'sold' ? 'Property Sold' : 'Enquire About This Property'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left Column: Gallery + Dossier Details */}
        <div className="lg:col-span-8 space-y-8">
          {/* Image Gallery */}
          <div className="space-y-3">
            <div className="aspect-[16/10] rounded-xl overflow-hidden bg-[#EEF3FA] border border-[#E7E0D8]">
              <ResilientImage
                src={activeImage}
                alt={property.title}
                fallbackTitle={property.title}
                loading="eager"
                className="w-full h-full object-cover"
              />
            </div>

            {property.images.length > 1 && (
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
                {property.images.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`aspect-[4/3] rounded-lg overflow-hidden border-2 transition-all ${
                      idx === activeImageIdx
                        ? 'border-[#0C2D6B] opacity-100'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <ResilientImage
                      src={img}
                      alt={`${property.title} view ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Key Specifications Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 bg-white border border-[#E7E0D8] rounded-xl">
            <div>
              <p className="text-xs text-[#4B5563] mb-1">Land Area</p>
              <p className="text-base font-semibold text-[#1F2937] tabular-nums">
                {formatArea(property.area, property.areaUnit)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#4B5563] mb-1">Property Type</p>
              <p className="text-base font-medium text-[#1F2937]">{property.propertyType}</p>
            </div>
            <div>
              <p className="text-xs text-[#4B5563] mb-1">Availability</p>
              <div className="flex items-center gap-1.5 text-sm font-medium">
                {property.status === 'published' && (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-[#0F766E]" />
                    <span className="text-[#0F766E]">Available</span>
                  </>
                )}
                {property.status === 'sold' && (
                  <>
                    <XCircle className="w-4 h-4 text-[#4B5563]" />
                    <span className="text-[#4B5563]">Sold</span>
                  </>
                )}
                {property.status === 'unavailable' && (
                  <>
                    <Clock className="w-4 h-4 text-[#9A4E10]" />
                    <span className="text-[#9A4E10]">Unavailable</span>
                  </>
                )}
              </div>
            </div>
            <div>
              <p className="text-xs text-[#4B5563] mb-1">Listed On</p>
              <p className="text-sm font-medium text-[#1F2937] tabular-nums">
                {formatDate(property.createdAt)}
              </p>
            </div>
          </div>

          {/* Property Description */}
          <section className="bg-white border border-[#E7E0D8] rounded-xl p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="font-display text-2xl font-medium text-[#0C2D6B] mb-3">
                Property Overview
              </h2>
              <p className="text-base text-[#374151] leading-relaxed whitespace-pre-line">
                {property.description}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t border-[#E7E0D8]">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-semibold text-[#0C2D6B] mb-2">
                  <MapPin className="w-4 h-4 text-[#0F766E]" />
                  <span>Location &amp; Address</span>
                </h3>
                <p className="text-sm text-[#374151]">
                  {property.fullAddress || `${property.village}, ${property.town}, ${property.district}`}
                </p>
                <p className="text-xs text-[#4B5563] mt-1">
                  District: {property.district} · Town: {property.town}
                  {property.village ? ` · Village: ${property.village}` : ''}
                </p>
                {property.latitude !== undefined && property.longitude !== undefined && (
                  <p className="text-xs font-mono text-[#4B5563] mt-1.5">
                    GPS: {property.latitude.toFixed(4)}, {property.longitude.toFixed(4)}
                  </p>
                )}
              </div>

              {property.roadAccess && (
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-[#0C2D6B] mb-2">
                    <Route className="w-4 h-4 text-[#0F766E]" />
                    <span>Road Access</span>
                  </h3>
                  <p className="text-sm text-[#374151] leading-relaxed">{property.roadAccess}</p>
                </div>
              )}
            </div>

            {property.approvalDetails && (
              <div className="pt-6 border-t border-[#E7E0D8]">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-[#0C2D6B] mb-2">
                  <FileCheck2 className="w-4 h-4 text-[#0F766E]" />
                  <span>Verified Approval &amp; Title Documentation</span>
                </h3>
                <p className="text-sm text-[#374151] leading-relaxed">
                  {property.approvalDetails}
                </p>
              </div>
            )}

            {property.features.length > 0 && (
              <div className="pt-6 border-t border-[#E7E0D8]">
                <h3 className="text-sm font-semibold text-[#0C2D6B] mb-3">Key Features</h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {property.features.map((feat) => (
                    <li
                      key={feat}
                      className="flex items-start gap-2 text-sm text-[#374151]"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Embedded Buyer Enquiry Form */}
        <aside id="enquiry-form" className="lg:col-span-4 lg:sticky lg:top-24">
          <div className="bg-white border border-[#E7E0D8] rounded-xl p-6">
            <p className="text-xs font-mono font-medium text-[#0F766E] mb-1">Ref: {property.propertyRef}</p>
            <h2 className="font-display text-2xl font-medium text-[#0C2D6B] mb-2">
              Enquire About This Property
            </h2>
            <p className="text-xs text-[#4B5563] leading-relaxed mb-5">
              Request survey plans, title documentation copies, or arrange an accompanied site visit.
            </p>

            {submittedRef ? (
              <div className="p-5 rounded-xl bg-[#EBF7F5] border border-[#0F766E]/30 space-y-3">
                <CheckCircle2 className="w-8 h-8 text-[#0F766E]" />
                <h3 className="text-base font-semibold text-[#0C2D6B]">
                  Enquiry Submitted Successfully
                </h3>
                <p className="text-xs text-[#374151] leading-relaxed">
                  An advisor has received your enquiry for {property.title} and will reach out by phone or email shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmittedRef(null)}
                  className="text-xs font-medium text-[#0F766E] hover:underline pt-1"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleEnquirySubmit} noValidate className="space-y-4">
                {formError && (
                  <div
                    role="alert"
                    className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
                  >
                    {formError}
                  </div>
                )}

                <div>
                  <label htmlFor="prop-enq-name" className="block text-xs font-medium text-[#374151] mb-1">
                    Full Name <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="prop-enq-name"
                    ref={enquiryNameRef}
                    type="text"
                    maxLength={120}
                    autoComplete="name"
                    value={buyerName}
                    onChange={(e) => handleFieldChange('buyerName', e.target.value)}
                    onBlur={(e) => handleFieldBlur('buyerName', e.target.value)}
                    placeholder="Arjun Kumar"
                    aria-invalid={Boolean(fieldErrors.buyerName)}
                    aria-describedby={fieldErrors.buyerName ? 'prop-enq-name-error' : undefined}
                    className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
                      fieldErrors.buyerName
                        ? 'border-red-500 focus:border-red-600'
                        : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                    }`}
                  />
                  {fieldErrors.buyerName && (
                    <p id="prop-enq-name-error" className="text-xs text-red-600 mt-1">
                      {fieldErrors.buyerName}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="prop-enq-phone" className="block text-xs font-medium text-[#374151] mb-1">
                    Mobile Number <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="prop-enq-phone"
                    ref={enquiryPhoneRef}
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    maxLength={20}
                    value={phone}
                    onChange={(e) => handleFieldChange('phone', e.target.value)}
                    onBlur={(e) => handleFieldBlur('phone', e.target.value)}
                    placeholder="+91 98765 43210"
                    aria-invalid={Boolean(fieldErrors.phone)}
                    aria-describedby={fieldErrors.phone ? 'prop-enq-phone-error' : undefined}
                    className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
                      fieldErrors.phone
                        ? 'border-red-500 focus:border-red-600'
                        : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                    }`}
                  />
                  {fieldErrors.phone && (
                    <p id="prop-enq-phone-error" className="text-xs text-red-600 mt-1">
                      {fieldErrors.phone}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="prop-enq-email" className="block text-xs font-medium text-[#374151] mb-1">
                    Email Address (Optional)
                  </label>
                  <input
                    id="prop-enq-email"
                    ref={enquiryEmailRef}
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    maxLength={254}
                    value={email}
                    onChange={(e) => handleFieldChange('email', e.target.value)}
                    onBlur={(e) => handleFieldBlur('email', e.target.value)}
                    placeholder="arjun@example.com"
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={fieldErrors.email ? 'prop-enq-email-error' : undefined}
                    className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
                      fieldErrors.email
                        ? 'border-red-500 focus:border-red-600'
                        : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                    }`}
                  />
                  {fieldErrors.email && (
                    <p id="prop-enq-email-error" className="text-xs text-red-600 mt-1">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="prop-enq-message" className="block text-xs font-medium text-[#374151] mb-1">
                    Enquiry Message <span className="text-red-600">*</span>
                  </label>
                  <textarea
                    id="prop-enq-message"
                    ref={enquiryMessageRef}
                    rows={4}
                    maxLength={2000}
                    value={message}
                    onChange={(e) => handleFieldChange('message', e.target.value)}
                    onBlur={(e) => handleFieldBlur('message', e.target.value)}
                    placeholder="I would like to schedule a viewing and review the title documents..."
                    aria-invalid={Boolean(fieldErrors.message)}
                    aria-describedby={fieldErrors.message ? 'prop-enq-message-error' : undefined}
                    className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
                      fieldErrors.message
                        ? 'border-red-500 focus:border-red-600'
                        : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                    }`}
                  />
                  {fieldErrors.message && (
                    <p id="prop-enq-message-error" className="text-xs text-red-600 mt-1">
                      {fieldErrors.message}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting || property.status === 'sold'}
                  className={`w-full py-3 px-4 text-sm font-semibold rounded-lg transition-colors ${
                    property.status === 'sold'
                      ? 'bg-[#D1C9BF] text-[#4B5563] cursor-not-allowed'
                      : 'text-white bg-[#0C2D6B] hover:bg-[#092252] disabled:opacity-60'
                  }`}
                >
                  {property.status === 'sold'
                    ? 'Property Sold'
                    : submitting
                      ? 'Submitting Enquiry...'
                      : 'Submit Enquiry'}
                </button>
              </form>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
