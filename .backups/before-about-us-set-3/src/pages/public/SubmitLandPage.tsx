import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ImagePlus, Lock, Trash2 } from 'lucide-react';
import { createSellerSubmission } from '../../services/sellerService';
import { getActiveLocations } from '../../services/locationService';
import { getPublicCategories } from '../../services/publicSiteContent';
import { validateStorageFile } from '../../services/storageService';
import type { AreaUnit, CategoryOption, LocationOption } from '../../types/realEstate';
import { Breadcrumb, Eyebrow } from '../../components/SectionPrimitives';
import {
  focusFirstInvalidField,
  validateBooleanConsent,
  validateEmail,
  validateEnum,
  validateFileCount,
  validateIndianMobile,
  validatePositiveNumber,
  validateTextLength,
} from '../../utils/validation';

interface SelectedImageItem {
  file: File;
  previewUrl: string;
}

const ALLOWED_AREA_UNITS: readonly AreaUnit[] = ['Acres', 'Perches', 'Sq. Ft.', 'Hectares'];

type SellerField =
  | 'ownerName'
  | 'phone'
  | 'email'
  | 'location'
  | 'districtTownVillage'
  | 'propertyType'
  | 'area'
  | 'expectedPrice'
  | 'description'
  | 'roadAccess'
  | 'approvalDetails'
  | 'additionalNotes'
  | 'consentGiven';

const SELLER_FIELD_ORDER: SellerField[] = [
  'ownerName',
  'phone',
  'email',
  'location',
  'districtTownVillage',
  'propertyType',
  'area',
  'expectedPrice',
  'description',
  'roadAccess',
  'approvalDetails',
  'additionalNotes',
  'consentGiven',
];

function formatPriceHint(value: string): string | null {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return null;
  if (num >= 10000000) {
    return `≈ ₹ ${(num / 10000000).toFixed(2).replace(/\.00$/, '')} Crore`;
  }
  if (num >= 100000) {
    return `≈ ₹ ${(num / 100000).toFixed(2).replace(/\.00$/, '')} Lakhs`;
  }
  return `≈ ₹ ${new Intl.NumberFormat('en-IN').format(Math.round(num))}`;
}

export function SubmitLandPage() {
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);

  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState('');
  const [districtTownVillage, setDistrictTownVillage] = useState('');
  const [propertyType, setPropertyType] = useState('');
  const [area, setArea] = useState('');
  const [areaUnit, setAreaUnit] = useState<AreaUnit>('Acres');
  const [expectedPrice, setExpectedPrice] = useState('');
  const [description, setDescription] = useState('');
  const [roadAccess, setRoadAccess] = useState('');
  const [approvalDetails, setApprovalDetails] = useState('');
  const [selectedImages, setSelectedImages] = useState<SelectedImageItem[]>([]);
  const previewUrlsRef = useRef<string[]>([]);
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [consentGiven, setConsentGiven] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Partial<Record<SellerField, string>>>({});
  const ownerNameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const locationRef = useRef<HTMLSelectElement>(null);
  const districtRef = useRef<HTMLInputElement>(null);
  const propertyTypeRef = useRef<HTMLSelectElement>(null);
  const areaRef = useRef<HTMLInputElement>(null);
  const expectedPriceRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const roadAccessRef = useRef<HTMLInputElement>(null);
  const approvalDetailsRef = useRef<HTMLInputElement>(null);
  const additionalNotesRef = useRef<HTMLTextAreaElement>(null);
  const consentRef = useRef<HTMLInputElement>(null);

  const submitLockRef = useRef(false);
  const [error, setError] = useState('');
  const [imageError, setImageError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Sell Your Plots — PRIME HOUSING';
    Promise.all([getActiveLocations(), getPublicCategories()])
      .then(([locs, cats]) => {
        setLocations(locs);
        setCategories(cats);
        if (locs[0]) setLocation(locs[0].name);
        else setLocation('Other');
        if (cats[0]) setPropertyType(cats[0].name);
      })
      .catch((err) => {
        console.error('[SubmitLandPage:init]', err);
      });

    return () => {
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      previewUrlsRef.current = [];
    };
  }, []);

  const validateSellerField = (field: SellerField, rawVal?: unknown): string | undefined => {
    switch (field) {
      case 'ownerName': {
        const res = validateTextLength(rawVal ?? ownerName, 'the landowner full name', {
          required: true,
          min: 2,
          max: 120,
        });
        return res.valid ? undefined : res.error;
      }
      case 'phone': {
        const res = validateIndianMobile(rawVal ?? phone, { required: true });
        return res.valid ? undefined : res.error;
      }
      case 'email': {
        const res = validateEmail(rawVal ?? email, { required: false });
        return res.valid ? undefined : res.error;
      }
      case 'location': {
        const res = validateTextLength(rawVal ?? location, 'the primary location', {
          required: true,
          min: 2,
          max: 160,
        });
        return res.valid ? undefined : res.error;
      }
      case 'districtTownVillage': {
        const res = validateTextLength(
          rawVal ?? districtTownVillage,
          'district / town / village',
          { required: true, min: 2, max: 160 }
        );
        return res.valid ? undefined : res.error;
      }
      case 'propertyType': {
        const res = validateTextLength(rawVal ?? propertyType, 'a property category', {
          required: true,
          min: 2,
          max: 80,
        });
        return res.valid ? undefined : res.error;
      }
      case 'area': {
        const res = validatePositiveNumber(rawVal ?? area, 'Land area', { required: true });
        return res.valid ? undefined : res.error;
      }
      case 'expectedPrice': {
        const res = validatePositiveNumber(rawVal ?? expectedPrice, 'Expected selling price', {
          required: true,
        });
        return res.valid ? undefined : res.error;
      }
      case 'description': {
        const res = validateTextLength(rawVal ?? description, 'property description', {
          required: true,
          min: 20,
          max: 2000,
        });
        return res.valid ? undefined : res.error;
      }
      case 'roadAccess': {
        const res = validateTextLength(rawVal ?? roadAccess, 'road access information', {
          required: false,
          max: 160,
        });
        return res.valid ? undefined : res.error;
      }
      case 'approvalDetails': {
        const res = validateTextLength(rawVal ?? approvalDetails, 'approval / title details', {
          required: false,
          max: 200,
        });
        return res.valid ? undefined : res.error;
      }
      case 'additionalNotes': {
        const res = validateTextLength(rawVal ?? additionalNotes, 'additional notes', {
          required: false,
          max: 1000,
        });
        return res.valid ? undefined : res.error;
      }
      case 'consentGiven': {
        const res = validateBooleanConsent(
          rawVal ?? consentGiven,
          'Please confirm consent for our advisory team to contact you regarding this submission.'
        );
        return res.valid ? undefined : res.error;
      }
    }
  };

  const handleFieldBlur = (field: SellerField, value?: unknown) => {
    const err = validateSellerField(field, value);
    setFieldErrors((prev) => ({ ...prev, [field]: err }));
  };

  const handleFieldChange = (field: SellerField, value: string | boolean) => {
    switch (field) {
      case 'ownerName':
        setOwnerName(String(value));
        break;
      case 'phone':
        setPhone(String(value));
        break;
      case 'email':
        setEmail(String(value));
        break;
      case 'location':
        setLocation(String(value));
        break;
      case 'districtTownVillage':
        setDistrictTownVillage(String(value));
        break;
      case 'propertyType':
        setPropertyType(String(value));
        break;
      case 'area':
        setArea(String(value));
        break;
      case 'expectedPrice':
        setExpectedPrice(String(value));
        break;
      case 'description':
        setDescription(String(value));
        break;
      case 'roadAccess':
        setRoadAccess(String(value));
        break;
      case 'approvalDetails':
        setApprovalDetails(String(value));
        break;
      case 'additionalNotes':
        setAdditionalNotes(String(value));
        break;
      case 'consentGiven':
        setConsentGiven(Boolean(value));
        break;
    }

    if (fieldErrors[field]) {
      const err = validateSellerField(field, value);
      setFieldErrors((prev) => ({ ...prev, [field]: err }));
    }
    if (error) setError('');
  };

  const handleImageSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    setImageError('');
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const countRes = validateFileCount(selectedImages.length, files.length, 6);
    if (!countRes.valid) {
      setImageError(countRes.error || 'You may upload up to 6 property images per submission.');
      e.target.value = '';
      return;
    }

    const added: SelectedImageItem[] = [];
    for (const file of files) {
      const check = validateStorageFile(file);
      if (!check.valid) {
        setImageError(check.error || 'Invalid image file.');
        continue;
      }
      const previewUrl = URL.createObjectURL(file);
      previewUrlsRef.current.push(previewUrl);
      added.push({ file, previewUrl });
    }

    if (added.length > 0) {
      setSelectedImages((prev) => [...prev, ...added]);
    }
    e.target.value = '';
  };

  const removeImage = (idx: number) => {
    setSelectedImages((prev) => {
      const target = prev[idx];
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
        previewUrlsRef.current = previewUrlsRef.current.filter((u) => u !== target.previewUrl);
      }
      return prev.filter((_, i) => i !== idx);
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current || submitting) return;
    setError('');

    const nextErrors: Partial<Record<SellerField, string>> = {};
    for (const field of SELLER_FIELD_ORDER) {
      nextErrors[field] = validateSellerField(field);
    }
    setFieldErrors(nextErrors);

    const firstInvalid = SELLER_FIELD_ORDER.find((field) => Boolean(nextErrors[field]));
    if (firstInvalid) {
      setError(nextErrors[firstInvalid] || 'Please correct the highlighted fields.');
      focusFirstInvalidField(SELLER_FIELD_ORDER, nextErrors, {
        ownerName: ownerNameRef.current,
        phone: phoneRef.current,
        email: emailRef.current,
        location: locationRef.current,
        districtTownVillage: districtRef.current,
        propertyType: propertyTypeRef.current,
        area: areaRef.current,
        expectedPrice: expectedPriceRef.current,
        description: descriptionRef.current,
        roadAccess: roadAccessRef.current,
        approvalDetails: approvalDetailsRef.current,
        additionalNotes: additionalNotesRef.current,
        consentGiven: consentRef.current,
      });
      return;
    }

    const unitRes = validateEnum(areaUnit, ALLOWED_AREA_UNITS, 'area unit', { required: true });
    if (!unitRes.valid) {
      setError(unitRes.error || 'Please select a valid area unit.');
      return;
    }

    const cleanPhone = validateIndianMobile(phone, { required: true }).normalized || phone.trim();
    const cleanEmail = validateEmail(email, { required: false }).normalized || '';
    const parsedArea = Number(area);
    const parsedPrice = Number(expectedPrice);

    submitLockRef.current = true;
    setSubmitting(true);
    try {
      const filesToUpload = selectedImages.map((item) => item.file);
      const saved = await createSellerSubmission(
        {
          ownerName: ownerName.trim(),
          phone: cleanPhone,
          email: cleanEmail,
          location: location.trim(),
          districtTownVillage: districtTownVillage.trim(),
          propertyType: propertyType.trim(),
          area: parsedArea,
          areaUnit,
          expectedPrice: parsedPrice,
          description: description.trim(),
          roadAccess: roadAccess.trim(),
          approvalDetails: approvalDetails.trim(),
          images: [],
          additionalNotes: additionalNotes.trim(),
          consentGiven,
        },
        filesToUpload
      );
      setSubmittedRef(saved.submissionRef);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to submit your property at this moment. Please try again.'
      );
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  if (submittedRef) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 lg:py-24">
        <div className="bg-white border border-[#E7E0D8] rounded-xl p-8 sm:p-10 text-center space-y-4">
          <CheckCircle2 className="w-12 h-12 text-[#0F766E] mx-auto" />
          <h1 className="font-display text-3xl font-semibold text-[#0C2D6B]">
            Submission Received for Review
          </h1>
          <p className="inline-block px-3 py-1 rounded-full bg-[#EEF3FA] text-xs font-medium text-[#0C2D6B] font-mono">
            Reference: {submittedRef}
          </p>
          <p className="text-sm text-[#374151] leading-relaxed max-w-lg mx-auto">
            Thank you, {ownerName}. Your land details have been securely logged as{' '}
            <span className="font-medium text-[#1F2937]">Pending Verification</span>. Our team will verify ownership documentation and road access before publishing any listing.
          </p>
          <div className="pt-4 flex flex-wrap justify-center gap-3">
            <Link
              to="/properties"
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] rounded-lg transition-colors"
            >
              Browse Properties
            </Link>
            <button
              type="button"
              onClick={() => {
                setSubmittedRef(null);
                setOwnerName('');
                setPhone('');
                setEmail('');
                setDistrictTownVillage('');
                setArea('');
                setExpectedPrice('');
                setDescription('');
                setRoadAccess('');
                setApprovalDetails('');
                selectedImages.forEach((item) => URL.revokeObjectURL(item.previewUrl));
                previewUrlsRef.current = [];
                setSelectedImages([]);
                setAdditionalNotes('');
                setConsentGiven(false);
                setFieldErrors({});
                setError('');
              }}
              className="px-5 py-2.5 text-sm font-medium text-[#0C2D6B] bg-white border border-[#0C2D6B] hover:bg-[#EEF3FA] rounded-lg transition-colors cursor-pointer"
            >
              Submit Another Property
            </button>
          </div>
        </div>
      </div>
    );
  }

  const priceHint = formatPriceHint(expectedPrice);

  return (
    <div className="w-full min-w-0">
      {/* Top White Header Band */}
      <section className="full-width-section bg-white border-b border-[#E7E0D8]">
        <div className="page-container py-12 lg:py-14">
          <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Sell Your Plots' }]} />
          <div className="max-w-3xl">
            <Eyebrow className="mb-1.5">Resale Plots</Eyebrow>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0C2D6B] tracking-tight">
              Submit Land or Plots for Verification
            </h1>
            <p className="text-sm sm:text-base text-[#4B5563] mt-2.5 leading-relaxed">
              Provide accurate parcel details below. All submissions are stored privately for administrator verification and are never published automatically.
            </p>
          </div>
        </div>
      </section>

      {/* Main Content Band */}
      <section className="page-container py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="lg:col-span-8 bg-white border border-[#E7E0D8] rounded-xl p-6 sm:p-8 space-y-8"
          >
            {error && (
              <div
                role="alert"
                className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
              >
                {error}
              </div>
            )}

            {/* Fieldset 1: Owner details */}
            <fieldset className="space-y-4">
              <legend className="w-full text-base font-semibold text-[#0C2D6B] pb-2.5 border-b border-[#E7E0D8]">
                1. Owner details
              </legend>
              <div>
                <label htmlFor="sell-owner-name" className="block text-xs font-medium text-[#374151] mb-1">
                  Landowner Full Name <span className="text-red-600">*</span>
                </label>
                <input
                  id="sell-owner-name"
                  ref={ownerNameRef}
                  type="text"
                  maxLength={120}
                  autoComplete="name"
                  value={ownerName}
                  onChange={(e) => handleFieldChange('ownerName', e.target.value)}
                  onBlur={(e) => handleFieldBlur('ownerName', e.target.value)}
                  placeholder="Full legal name"
                  aria-invalid={Boolean(fieldErrors.ownerName)}
                  aria-describedby={fieldErrors.ownerName ? 'sell-owner-name-error' : undefined}
                  className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
                    fieldErrors.ownerName
                      ? 'border-red-500 focus:border-red-600'
                      : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                  }`}
                />
                {fieldErrors.ownerName && (
                  <p id="sell-owner-name-error" className="text-xs text-red-600 mt-1">
                    {fieldErrors.ownerName}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="sell-phone" className="block text-xs font-medium text-[#374151] mb-1">
                    Mobile Number <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="sell-phone"
                    ref={phoneRef}
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    maxLength={20}
                    value={phone}
                    onChange={(e) => handleFieldChange('phone', e.target.value)}
                    onBlur={(e) => handleFieldBlur('phone', e.target.value)}
                    placeholder="+91 XXXXX XXXXX"
                    aria-invalid={Boolean(fieldErrors.phone)}
                    aria-describedby={fieldErrors.phone ? 'sell-phone-error' : undefined}
                    className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
                      fieldErrors.phone
                        ? 'border-red-500 focus:border-red-600'
                        : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                    }`}
                  />
                  {fieldErrors.phone && (
                    <p id="sell-phone-error" className="text-xs text-red-600 mt-1">
                      {fieldErrors.phone}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="sell-email" className="block text-xs font-medium text-[#374151] mb-1">
                    Email Address (Optional)
                  </label>
                  <input
                    id="sell-email"
                    ref={emailRef}
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    maxLength={254}
                    value={email}
                    onChange={(e) => handleFieldChange('email', e.target.value)}
                    onBlur={(e) => handleFieldBlur('email', e.target.value)}
                    placeholder="owner@example.com"
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={fieldErrors.email ? 'sell-email-error' : undefined}
                    className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
                      fieldErrors.email
                        ? 'border-red-500 focus:border-red-600'
                        : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                    }`}
                  />
                  {fieldErrors.email && (
                    <p id="sell-email-error" className="text-xs text-red-600 mt-1">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>
              </div>
            </fieldset>

            {/* Fieldset 2: Land details */}
            <fieldset className="space-y-4">
              <legend className="w-full text-base font-semibold text-[#0C2D6B] pb-2.5 border-b border-[#E7E0D8]">
                2. Land details
              </legend>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="sell-location" className="block text-xs font-medium text-[#374151] mb-1">
                    Primary Location <span className="text-red-600">*</span>
                  </label>
                  <select
                    id="sell-location"
                    ref={locationRef}
                    value={location}
                    onChange={(e) => handleFieldChange('location', e.target.value)}
                    onBlur={(e) => handleFieldBlur('location', e.target.value)}
                    aria-invalid={Boolean(fieldErrors.location)}
                    aria-describedby={fieldErrors.location ? 'sell-location-error' : undefined}
                    className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
                      fieldErrors.location
                        ? 'border-red-500 focus:border-red-600'
                        : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                    }`}
                  >
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.name}>
                        {loc.name} ({loc.district})
                      </option>
                    ))}
                    <option value="Other">Other Location</option>
                  </select>
                  {fieldErrors.location && (
                    <p id="sell-location-error" className="text-xs text-red-600 mt-1">
                      {fieldErrors.location}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="sell-district" className="block text-xs font-medium text-[#374151] mb-1">
                    District / Town / Village <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="sell-district"
                    ref={districtRef}
                    type="text"
                    maxLength={160}
                    value={districtTownVillage}
                    onChange={(e) => handleFieldChange('districtTownVillage', e.target.value)}
                    onBlur={(e) => handleFieldBlur('districtTownVillage', e.target.value)}
                    placeholder="e.g. Chengalpattu / OMR"
                    aria-invalid={Boolean(fieldErrors.districtTownVillage)}
                    aria-describedby={
                      fieldErrors.districtTownVillage ? 'sell-district-error' : undefined
                    }
                    className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
                      fieldErrors.districtTownVillage
                        ? 'border-red-500 focus:border-red-600'
                        : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                    }`}
                  />
                  {fieldErrors.districtTownVillage && (
                    <p id="sell-district-error" className="text-xs text-red-600 mt-1">
                      {fieldErrors.districtTownVillage}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="sell-type" className="block text-xs font-medium text-[#374151] mb-1">
                    Property Type <span className="text-red-600">*</span>
                  </label>
                  <select
                    id="sell-type"
                    ref={propertyTypeRef}
                    value={propertyType}
                    onChange={(e) => handleFieldChange('propertyType', e.target.value)}
                    onBlur={(e) => handleFieldBlur('propertyType', e.target.value)}
                    aria-invalid={Boolean(fieldErrors.propertyType)}
                    aria-describedby={fieldErrors.propertyType ? 'sell-type-error' : undefined}
                    className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
                      fieldErrors.propertyType
                        ? 'border-red-500 focus:border-red-600'
                        : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                    }`}
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.propertyType && (
                    <p id="sell-type-error" className="text-xs text-red-600 mt-1">
                      {fieldErrors.propertyType}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="sell-area" className="block text-xs font-medium text-[#374151] mb-1">
                    Land Area <span className="text-red-600">*</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="sell-area"
                      ref={areaRef}
                      type="number"
                      inputMode="decimal"
                      min="0.01"
                      step="any"
                      value={area}
                      onChange={(e) => handleFieldChange('area', e.target.value)}
                      onBlur={(e) => handleFieldBlur('area', e.target.value)}
                      placeholder="e.g. 2400"
                      aria-invalid={Boolean(fieldErrors.area)}
                      aria-describedby={fieldErrors.area ? 'sell-area-error' : undefined}
                      className={`w-full px-3 py-2.5 text-sm border rounded-lg focus:outline-none ${
                        fieldErrors.area
                          ? 'border-red-500 focus:border-red-600'
                          : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                      }`}
                    />
                    <select
                      aria-label="Land area unit"
                      value={areaUnit}
                      onChange={(e) => setAreaUnit(e.target.value as AreaUnit)}
                      className="px-2.5 py-2.5 text-sm border border-[#D1C9BF] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
                    >
                      <option value="Acres">Acres</option>
                      <option value="Perches">Perches</option>
                      <option value="Sq. Ft.">Sq. Ft.</option>
                      <option value="Hectares">Hectares</option>
                    </select>
                  </div>
                  {fieldErrors.area && (
                    <p id="sell-area-error" className="text-xs text-red-600 mt-1">
                      {fieldErrors.area}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="sell-price" className="block text-xs font-medium text-[#374151] mb-1">
                    Expected Price (₹) <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="sell-price"
                    ref={expectedPriceRef}
                    type="number"
                    inputMode="decimal"
                    min="1"
                    step="any"
                    value={expectedPrice}
                    onChange={(e) => handleFieldChange('expectedPrice', e.target.value)}
                    onBlur={(e) => handleFieldBlur('expectedPrice', e.target.value)}
                    placeholder="e.g. 2500000"
                    aria-invalid={Boolean(fieldErrors.expectedPrice)}
                    aria-describedby={fieldErrors.expectedPrice ? 'sell-price-error' : undefined}
                    className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
                      fieldErrors.expectedPrice
                        ? 'border-red-500 focus:border-red-600'
                        : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                    }`}
                  />
                  {priceHint && !fieldErrors.expectedPrice && (
                    <p className="text-[11px] font-medium text-[#0F766E] mt-1 tabular-nums">
                      {priceHint}
                    </p>
                  )}
                  {fieldErrors.expectedPrice && (
                    <p id="sell-price-error" className="text-xs text-red-600 mt-1">
                      {fieldErrors.expectedPrice}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="sell-road" className="block text-xs font-medium text-[#374151] mb-1">
                    Road Access Information
                  </label>
                  <input
                    id="sell-road"
                    ref={roadAccessRef}
                    type="text"
                    maxLength={160}
                    value={roadAccess}
                    onChange={(e) => handleFieldChange('roadAccess', e.target.value)}
                    onBlur={(e) => handleFieldBlur('roadAccess', e.target.value)}
                    placeholder="e.g. 30-ft blacktop road frontage"
                    aria-invalid={Boolean(fieldErrors.roadAccess)}
                    aria-describedby={fieldErrors.roadAccess ? 'sell-road-error' : undefined}
                    className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
                      fieldErrors.roadAccess
                        ? 'border-red-500 focus:border-red-600'
                        : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                    }`}
                  />
                  {fieldErrors.roadAccess && (
                    <p id="sell-road-error" className="text-xs text-red-600 mt-1">
                      {fieldErrors.roadAccess}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="sell-approval" className="block text-xs font-medium text-[#374151] mb-1">
                    Approval / Title Details
                  </label>
                  <input
                    id="sell-approval"
                    ref={approvalDetailsRef}
                    type="text"
                    maxLength={200}
                    value={approvalDetails}
                    onChange={(e) => handleFieldChange('approvalDetails', e.target.value)}
                    onBlur={(e) => handleFieldBlur('approvalDetails', e.target.value)}
                    placeholder="e.g. Clear Patta, DTCP approval, 2024 survey plan"
                    aria-invalid={Boolean(fieldErrors.approvalDetails)}
                    aria-describedby={fieldErrors.approvalDetails ? 'sell-approval-error' : undefined}
                    className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
                      fieldErrors.approvalDetails
                        ? 'border-red-500 focus:border-red-600'
                        : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                    }`}
                  />
                  {fieldErrors.approvalDetails && (
                    <p id="sell-approval-error" className="text-xs text-red-600 mt-1">
                      {fieldErrors.approvalDetails}
                    </p>
                  )}
                </div>
              </div>
            </fieldset>

            {/* Fieldset 3: Anything else? & Photos */}
            <fieldset className="space-y-4">
              <legend className="w-full text-base font-semibold text-[#0C2D6B] pb-2.5 border-b border-[#E7E0D8]">
                3. Anything else?
              </legend>

              <div>
                <label htmlFor="sell-description" className="block text-xs font-medium text-[#374151] mb-1">
                  Property Description <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="sell-description"
                  ref={descriptionRef}
                  rows={4}
                  maxLength={2000}
                  value={description}
                  onChange={(e) => handleFieldChange('description', e.target.value)}
                  onBlur={(e) => handleFieldBlur('description', e.target.value)}
                  placeholder="Describe terrain, boundaries, utilities, water access, and surrounding neighborhood..."
                  aria-invalid={Boolean(fieldErrors.description)}
                  aria-describedby={fieldErrors.description ? 'sell-description-error' : undefined}
                  className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
                    fieldErrors.description
                      ? 'border-red-500 focus:border-red-600'
                      : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                  }`}
                />
                {fieldErrors.description && (
                  <p id="sell-description-error" className="text-xs text-red-600 mt-1">
                    {fieldErrors.description}
                  </p>
                )}
              </div>

              {/* Image Upload */}
              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1.5">
                  Property Photos (Optional · JPG, PNG, WebP up to 5 MB each, max 6)
                </label>
                <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-[#D1C9BF] hover:border-[#0F766E] rounded-xl bg-[#FFF8F1] cursor-pointer transition-colors">
                  <ImagePlus className="w-6 h-6 text-[#0F766E] mb-2" />
                  <span className="text-xs font-medium text-[#1F2937]">
                    Click to upload property photographs
                  </span>
                  <span className="text-xs text-[#4B5563] mt-0.5">
                    Photos help our verification team assess access and terrain
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={handleImageSelect}
                    className="hidden"
                  />
                </label>
                {imageError && (
                  <p role="alert" className="text-xs text-red-600 mt-1.5">
                    {imageError}
                  </p>
                )}

                {selectedImages.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 mt-3">
                    {selectedImages.map((item, idx) => (
                      <div
                        key={item.previewUrl}
                        className="relative aspect-square rounded-lg overflow-hidden border border-[#E7E0D8] group"
                      >
                        <img
                          src={item.previewUrl}
                          alt={`Upload preview ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removeImage(idx)}
                          aria-label="Remove photo"
                          className="absolute top-1 right-1 p-1 rounded bg-black/70 text-white opacity-90 hover:bg-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="sell-notes" className="block text-xs font-medium text-[#374151] mb-1">
                  Additional Notes
                </label>
                <textarea
                  id="sell-notes"
                  ref={additionalNotesRef}
                  rows={2}
                  maxLength={1000}
                  value={additionalNotes}
                  onChange={(e) => handleFieldChange('additionalNotes', e.target.value)}
                  onBlur={(e) => handleFieldBlur('additionalNotes', e.target.value)}
                  placeholder="Preferred inspection times or additional context..."
                  aria-invalid={Boolean(fieldErrors.additionalNotes)}
                  aria-describedby={fieldErrors.additionalNotes ? 'sell-notes-error' : undefined}
                  className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
                    fieldErrors.additionalNotes
                      ? 'border-red-500 focus:border-red-600'
                      : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                  }`}
                />
                {fieldErrors.additionalNotes && (
                  <p id="sell-notes-error" className="text-xs text-red-600 mt-1">
                    {fieldErrors.additionalNotes}
                  </p>
                )}
              </div>
            </fieldset>

            {/* Consent & Submit */}
            <div className="pt-2 space-y-4">
              <div>
                <label className="flex items-start gap-3 text-xs text-[#374151] cursor-pointer">
                  <input
                    id="sell-consent"
                    ref={consentRef}
                    type="checkbox"
                    checked={consentGiven}
                    onChange={(e) => handleFieldChange('consentGiven', e.target.checked)}
                    onBlur={(e) => handleFieldBlur('consentGiven', e.target.checked)}
                    aria-invalid={Boolean(fieldErrors.consentGiven)}
                    aria-describedby={fieldErrors.consentGiven ? 'sell-consent-error' : undefined}
                    className="mt-0.5 w-4 h-4 accent-[#0C2D6B]"
                  />
                  <span>
                    I confirm that I am authorized to submit this property and consent to PRIME HOUSING contacting me to verify ownership documentation and listing terms.{' '}
                    <span className="text-red-600">*</span>
                  </span>
                </label>
                {fieldErrors.consentGiven && (
                  <p id="sell-consent-error" className="text-xs text-red-600 mt-1.5 ml-7">
                    {fieldErrors.consentGiven}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto px-7 py-3 text-sm font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] active:scale-[0.98] disabled:opacity-60 rounded-lg transition-all cursor-pointer"
              >
                {submitting ? 'Submitting Property...' : 'Submit Property for Verification'}
              </button>
            </div>
          </form>

          {/* Right Sidebar: Privacy Assurance + 3-Step Protocol */}
          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-[140px]">
            <div className="bg-[#EBF7F5] border border-[#0F766E]/25 rounded-xl p-6 space-y-2.5">
              <div className="flex items-center gap-2.5 text-[#0F766E]">
                <Lock className="w-5 h-5 shrink-0" />
                <h2 className="text-base font-semibold text-[#0C2D6B]">Your details stay private</h2>
              </div>
              <p className="text-xs text-[#374151] leading-relaxed">
                Owner contact numbers and email addresses are never shown to public visitors. Our advisory team coordinates all site visits and buyer introductions directly.
              </p>
            </div>

            <div className="bg-white border border-[#E7E0D8] rounded-xl p-6 space-y-5">
              <h2 className="text-base font-semibold text-[#0C2D6B]">What happens next</h2>
              <ol className="space-y-4">
                {[
                  {
                    step: '1',
                    title: 'Private Intake',
                    desc: 'Your land submission is logged securely with a unique reference number.',
                  },
                  {
                    step: '2',
                    title: 'Document Check',
                    desc: 'Our desk reviews title summary, road frontage, survey dimensions, and valuation.',
                  },
                  {
                    step: '3',
                    title: 'Curated Publication',
                    desc: 'Approved parcels are listed to qualified buyers without exposing owner details.',
                  },
                ].map((item) => (
                  <li key={item.step} className="flex items-start gap-3">
                    <span className="size-7 rounded-full bg-[#0C2D6B] text-white text-xs font-semibold grid place-items-center shrink-0">
                      {item.step}
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-[#0C2D6B]">{item.title}</p>
                      <p className="text-xs text-[#4B5563] leading-relaxed mt-0.5">{item.desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
