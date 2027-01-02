import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { EMPTY_WEBSITE_CONTENT, getPublicSiteContent } from '../../services/publicSiteContent';
import {
  getAllLocationsAdmin,
  updateWebsiteContentAdmin,
} from '../../admin/services/adminInquiryService';
import { getAllPropertiesAdmin } from '../../admin/services/adminPropertyService';
import type { LocationOption, Property, WebsiteContent } from '../../types/realEstate';
import { useAdminAuth } from '../../admin/context/AdminAuthContext';
import {
  focusFirstInvalidField,
  validateEmail,
  validateTextLength,
} from '../../utils/validation';

type ContentField =
  | 'companyName'
  | 'tagline'
  | 'heroHeadline'
  | 'heroSubheadline'
  | 'aboutIntro'
  | 'aboutBackground'
  | 'contactPhone'
  | 'contactEmail'
  | 'contactAddress'
  | 'officeHours';

export function AdminContentPage() {
  const { role } = useAdminAuth();
  const normalizedRole = String(role || 'admin').toLowerCase().replace('-', '_');
  const canMutate = normalizedRole !== 'support';
  const [content, setContent] = useState<WebsiteContent>(EMPTY_WEBSITE_CONTENT);
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [publishedProperties, setPublishedProperties] = useState<Property[]>([]);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<ContentField, string>>>({});

  const submitLockRef = useRef(false);
  const companyNameRef = useRef<HTMLInputElement>(null);
  const taglineRef = useRef<HTMLInputElement>(null);
  const heroHeadlineRef = useRef<HTMLInputElement>(null);
  const heroSubheadlineRef = useRef<HTMLTextAreaElement>(null);
  const aboutIntroRef = useRef<HTMLTextAreaElement>(null);
  const aboutBackgroundRef = useRef<HTMLTextAreaElement>(null);
  const contactPhoneRef = useRef<HTMLInputElement>(null);
  const contactEmailRef = useRef<HTMLInputElement>(null);
  const contactAddressRef = useRef<HTMLInputElement>(null);
  const officeHoursRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.title = 'Website Content — PRIME HOUSING Admin';
    Promise.all([
      getPublicSiteContent(),
      getAllLocationsAdmin(),
      getAllPropertiesAdmin(),
    ])
      .then(([wc, locs, props]) => {
        setContent(wc);
        setLocations(locs);
        setPublishedProperties(props.filter((p) => p.status === 'published'));
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Unable to load website content.');
      });
  }, []);

  const togglePopularLocation = (name: string) => {
    setContent((prev) => {
      const exists = prev.popularLocationNames.includes(name);
      return {
        ...prev,
        popularLocationNames: exists
          ? prev.popularLocationNames.filter((n) => n !== name)
          : [...prev.popularLocationNames, name],
      };
    });
  };

  const toggleFeaturedProperty = (id: string) => {
    setContent((prev) => {
      const exists = prev.featuredPropertyIds.includes(id);
      return {
        ...prev,
        featuredPropertyIds: exists
          ? prev.featuredPropertyIds.filter((pid) => pid !== id)
          : [...prev.featuredPropertyIds, id],
      };
    });
  };

  const validateSingleField = (field: ContentField): string | undefined => {
    switch (field) {
      case 'companyName': {
        const res = validateTextLength(content.companyName, 'Company name', {
          required: true,
          min: 2,
          max: 120,
        });
        return res.valid ? undefined : res.error;
      }
      case 'tagline': {
        const res = validateTextLength(content.tagline, 'Tagline', { required: false, max: 200 });
        return res.valid ? undefined : res.error;
      }
      case 'heroHeadline': {
        const res = validateTextLength(content.heroHeadline, 'Hero headline', {
          required: false,
          max: 220,
        });
        return res.valid ? undefined : res.error;
      }
      case 'heroSubheadline': {
        const res = validateTextLength(content.heroSubheadline, 'Hero subheadline', {
          required: false,
          max: 800,
        });
        return res.valid ? undefined : res.error;
      }
      case 'aboutIntro': {
        const res = validateTextLength(content.aboutIntro, 'About introduction', {
          required: false,
          max: 2000,
        });
        return res.valid ? undefined : res.error;
      }
      case 'aboutBackground': {
        const res = validateTextLength(content.aboutBackground, 'Company background', {
          required: false,
          max: 2000,
        });
        return res.valid ? undefined : res.error;
      }
      case 'contactPhone': {
        const res = validateTextLength(content.contactPhone, 'Contact phone', {
          required: false,
          max: 40,
        });
        return res.valid ? undefined : res.error;
      }
      case 'contactEmail': {
        const res = validateEmail(content.contactEmail, {
          required: false,
          label: 'contact email',
        });
        return res.valid ? undefined : res.error;
      }
      case 'contactAddress': {
        const res = validateTextLength(content.contactAddress, 'Office address', {
          required: false,
          max: 400,
        });
        return res.valid ? undefined : res.error;
      }
      case 'officeHours': {
        const res = validateTextLength(content.officeHours, 'Office hours', {
          required: false,
          max: 160,
        });
        return res.valid ? undefined : res.error;
      }
    }
  };

  const handleFieldBlur = (field: ContentField) => {
    const err = validateSingleField(field);
    setFieldErrors((prev) => ({ ...prev, [field]: err }));
  };

  const clearFieldError = (field: ContentField) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (saving || submitLockRef.current || !canMutate) return;
    setSavedNotice(false);
    setError('');

    const orderedFields: ContentField[] = [
      'companyName',
      'tagline',
      'heroHeadline',
      'heroSubheadline',
      'aboutIntro',
      'aboutBackground',
      'contactPhone',
      'contactEmail',
      'contactAddress',
      'officeHours',
    ];
    const nextErrors: Partial<Record<ContentField, string>> = {};
    for (const field of orderedFields) {
      const err = validateSingleField(field);
      if (err) nextErrors[field] = err;
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setError('Please correct the highlighted website content fields before saving.');
      focusFirstInvalidField(orderedFields, nextErrors, {
        companyName: companyNameRef.current,
        tagline: taglineRef.current,
        heroHeadline: heroHeadlineRef.current,
        heroSubheadline: heroSubheadlineRef.current,
        aboutIntro: aboutIntroRef.current,
        aboutBackground: aboutBackgroundRef.current,
        contactPhone: contactPhoneRef.current,
        contactEmail: contactEmailRef.current,
        contactAddress: contactAddressRef.current,
        officeHours: officeHoursRef.current,
      });
      return;
    }

    submitLockRef.current = true;
    setSaving(true);
    try {
      await updateWebsiteContentAdmin({
        ...content,
        companyName: content.companyName.trim(),
        tagline: content.tagline.trim(),
        heroHeadline: content.heroHeadline.trim(),
        heroSubheadline: content.heroSubheadline.trim(),
        aboutIntro: content.aboutIntro.trim(),
        aboutBackground: content.aboutBackground.trim(),
        contactPhone: content.contactPhone.trim(),
        contactEmail: content.contactEmail.trim(),
        contactAddress: content.contactAddress.trim(),
        officeHours: content.officeHours.trim(),
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save website content.');
    } finally {
      submitLockRef.current = false;
      setSaving(false);
    }
  };

  return (
    <div className="max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#1F2937]">
          Website Content Management
        </h1>
        <p className="text-xs text-[#4B5563] mt-1">
          Update homepage introductions, company contact details, popular locations, and featured listings.
        </p>
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSave} noValidate className="space-y-6">
        <section className="bg-white border border-[#E7E0D8] rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#1F2937] pb-2 border-b border-[#E7E0D8]">
            Company Identity &amp; Homepage Hero
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="wc-company-name" className="block text-xs font-medium text-[#374151] mb-1">
                Company Name <span className="text-red-600">*</span>
              </label>
              <input
                ref={companyNameRef}
                id="wc-company-name"
                type="text"
                maxLength={120}
                value={content.companyName}
                onChange={(e) => {
                  setContent({ ...content, companyName: e.target.value });
                  clearFieldError('companyName');
                }}
                onBlur={() => handleFieldBlur('companyName')}
                aria-invalid={Boolean(fieldErrors.companyName)}
                aria-describedby={fieldErrors.companyName ? 'wc-company-name-error' : undefined}
                className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none ${
                  fieldErrors.companyName
                    ? 'border-red-500 focus:border-red-600'
                    : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                }`}
              />
              {fieldErrors.companyName && (
                <p id="wc-company-name-error" className="mt-1 text-xs text-red-600">
                  {fieldErrors.companyName}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="wc-tagline" className="block text-xs font-medium text-[#374151] mb-1">
                Tagline
              </label>
              <input
                ref={taglineRef}
                id="wc-tagline"
                type="text"
                maxLength={200}
                value={content.tagline}
                onChange={(e) => {
                  setContent({ ...content, tagline: e.target.value });
                  clearFieldError('tagline');
                }}
                onBlur={() => handleFieldBlur('tagline')}
                aria-invalid={Boolean(fieldErrors.tagline)}
                className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none ${
                  fieldErrors.tagline
                    ? 'border-red-500 focus:border-red-600'
                    : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                }`}
              />
              {fieldErrors.tagline && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.tagline}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="wc-hero-headline" className="block text-xs font-medium text-[#374151] mb-1">
              Hero Headline
            </label>
            <input
              ref={heroHeadlineRef}
              id="wc-hero-headline"
              type="text"
              maxLength={220}
              value={content.heroHeadline}
              onChange={(e) => {
                setContent({ ...content, heroHeadline: e.target.value });
                clearFieldError('heroHeadline');
              }}
              onBlur={() => handleFieldBlur('heroHeadline')}
              aria-invalid={Boolean(fieldErrors.heroHeadline)}
              className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none ${
                fieldErrors.heroHeadline
                  ? 'border-red-500 focus:border-red-600'
                  : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
              }`}
            />
            {fieldErrors.heroHeadline && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.heroHeadline}</p>
            )}
          </div>

          <div>
            <label htmlFor="wc-hero-sub" className="block text-xs font-medium text-[#374151] mb-1">
              Hero Subheadline / Introduction
            </label>
            <textarea
              ref={heroSubheadlineRef}
              id="wc-hero-sub"
              rows={2}
              maxLength={800}
              value={content.heroSubheadline}
              onChange={(e) => {
                setContent({ ...content, heroSubheadline: e.target.value });
                clearFieldError('heroSubheadline');
              }}
              onBlur={() => handleFieldBlur('heroSubheadline')}
              aria-invalid={Boolean(fieldErrors.heroSubheadline)}
              className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none ${
                fieldErrors.heroSubheadline
                  ? 'border-red-500 focus:border-red-600'
                  : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
              }`}
            />
            {fieldErrors.heroSubheadline && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.heroSubheadline}</p>
            )}
          </div>
        </section>

        <section className="bg-white border border-[#E7E0D8] rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#1F2937] pb-2 border-b border-[#E7E0D8]">
            About Us &amp; Contact Information
          </h2>
          <div>
            <label htmlFor="wc-about-intro" className="block text-xs font-medium text-[#374151] mb-1">
              About Introduction
            </label>
            <textarea
              ref={aboutIntroRef}
              id="wc-about-intro"
              rows={3}
              maxLength={2000}
              value={content.aboutIntro}
              onChange={(e) => {
                setContent({ ...content, aboutIntro: e.target.value });
                clearFieldError('aboutIntro');
              }}
              onBlur={() => handleFieldBlur('aboutIntro')}
              aria-invalid={Boolean(fieldErrors.aboutIntro)}
              className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none ${
                fieldErrors.aboutIntro
                  ? 'border-red-500 focus:border-red-600'
                  : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
              }`}
            />
            {fieldErrors.aboutIntro && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.aboutIntro}</p>
            )}
          </div>
          <div>
            <label htmlFor="wc-about-bg" className="block text-xs font-medium text-[#374151] mb-1">
              Company Background
            </label>
            <textarea
              ref={aboutBackgroundRef}
              id="wc-about-bg"
              rows={3}
              maxLength={2000}
              value={content.aboutBackground}
              onChange={(e) => {
                setContent({ ...content, aboutBackground: e.target.value });
                clearFieldError('aboutBackground');
              }}
              onBlur={() => handleFieldBlur('aboutBackground')}
              aria-invalid={Boolean(fieldErrors.aboutBackground)}
              className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none ${
                fieldErrors.aboutBackground
                  ? 'border-red-500 focus:border-red-600'
                  : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
              }`}
            />
            {fieldErrors.aboutBackground && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.aboutBackground}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="wc-contact-phone" className="block text-xs font-medium text-[#374151] mb-1">
                Contact Phone
              </label>
              <input
                ref={contactPhoneRef}
                id="wc-contact-phone"
                type="tel"
                inputMode="tel"
                maxLength={40}
                value={content.contactPhone}
                onChange={(e) => {
                  setContent({ ...content, contactPhone: e.target.value });
                  clearFieldError('contactPhone');
                }}
                onBlur={() => handleFieldBlur('contactPhone')}
                placeholder="+91 90424 61234"
                aria-invalid={Boolean(fieldErrors.contactPhone)}
                className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none ${
                  fieldErrors.contactPhone
                    ? 'border-red-500 focus:border-red-600'
                    : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                }`}
              />
              {fieldErrors.contactPhone && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.contactPhone}</p>
              )}
            </div>
            <div>
              <label htmlFor="wc-contact-email" className="block text-xs font-medium text-[#374151] mb-1">
                Contact Email
              </label>
              <input
                ref={contactEmailRef}
                id="wc-contact-email"
                type="email"
                inputMode="email"
                maxLength={254}
                value={content.contactEmail}
                onChange={(e) => {
                  setContent({ ...content, contactEmail: e.target.value });
                  clearFieldError('contactEmail');
                }}
                onBlur={() => handleFieldBlur('contactEmail')}
                placeholder="senthilprimehousing@gmail.com"
                aria-invalid={Boolean(fieldErrors.contactEmail)}
                aria-describedby={fieldErrors.contactEmail ? 'wc-contact-email-error' : undefined}
                className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none ${
                  fieldErrors.contactEmail
                    ? 'border-red-500 focus:border-red-600'
                    : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                }`}
              />
              {fieldErrors.contactEmail && (
                <p id="wc-contact-email-error" className="mt-1 text-xs text-red-600">
                  {fieldErrors.contactEmail}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="wc-contact-address" className="block text-xs font-medium text-[#374151] mb-1">
                Office Address
              </label>
              <input
                ref={contactAddressRef}
                id="wc-contact-address"
                type="text"
                maxLength={400}
                value={content.contactAddress}
                onChange={(e) => {
                  setContent({ ...content, contactAddress: e.target.value });
                  clearFieldError('contactAddress');
                }}
                onBlur={() => handleFieldBlur('contactAddress')}
                placeholder="13, Opp. Government Hospital, Alagesan Nagar, Chengalpattu, Tamil Nadu 603001."
                aria-invalid={Boolean(fieldErrors.contactAddress)}
                className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none ${
                  fieldErrors.contactAddress
                    ? 'border-red-500 focus:border-red-600'
                    : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                }`}
              />
              {fieldErrors.contactAddress && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.contactAddress}</p>
              )}
            </div>
            <div>
              <label htmlFor="wc-office-hours" className="block text-xs font-medium text-[#374151] mb-1">
                Office Hours
              </label>
              <input
                ref={officeHoursRef}
                id="wc-office-hours"
                type="text"
                maxLength={160}
                value={content.officeHours}
                onChange={(e) => {
                  setContent({ ...content, officeHours: e.target.value });
                  clearFieldError('officeHours');
                }}
                onBlur={() => handleFieldBlur('officeHours')}
                aria-invalid={Boolean(fieldErrors.officeHours)}
                className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none ${
                  fieldErrors.officeHours
                    ? 'border-red-500 focus:border-red-600'
                    : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                }`}
              />
              {fieldErrors.officeHours && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.officeHours}</p>
              )}
            </div>
          </div>
        </section>

        <section className="bg-white border border-[#E7E0D8] rounded-xl p-6 space-y-5">
          <h2 className="text-base font-semibold text-[#1F2937] pb-2 border-b border-[#E7E0D8]">
            Homepage Highlights
          </h2>

          <div>
            <p className="text-xs font-medium text-[#374151] mb-2">Popular Locations Shown on Homepage</p>
            <div className="flex flex-wrap gap-2">
              {locations.map((loc) => {
                const checked = content.popularLocationNames.includes(loc.name);
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => togglePopularLocation(loc.name)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                      checked
                        ? 'bg-[#0C2D6B] text-white border-[#0C2D6B]'
                        : 'bg-[#FFF8F1] text-[#374151] border-[#E7E0D8]'
                    }`}
                  >
                    {loc.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-[#374151] mb-2">
              Featured Published Properties
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {publishedProperties.map((prop) => {
                const checked = content.featuredPropertyIds.includes(prop.id);
                return (
                  <label
                    key={prop.id}
                    className="flex items-center gap-2.5 p-2.5 rounded-lg border border-[#E7E0D8] text-xs cursor-pointer hover:bg-[#FFF8F1]"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleFeaturedProperty(prop.id)}
                      className="w-4 h-4 accent-[#0C2D6B]"
                    />
                    <span className="truncate font-medium text-[#1F2937]">{prop.title}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </section>

        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={saving || !canMutate}
            className="px-6 py-2.5 text-sm font-medium text-white bg-[#0C2D6B] hover:bg-[#092252] disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors"
          >
            {saving ? 'Saving Changes...' : 'Save Website Content'}
          </button>
          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F766E]">
              <CheckCircle2 className="w-4 h-4" />
              <span>Website content updated</span>
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
