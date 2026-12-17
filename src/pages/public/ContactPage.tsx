import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { EMPTY_WEBSITE_CONTENT, getPublicSiteContent } from '../../services/publicSiteContent';
import { createContactMessage } from '../../services/contactService';
import type { WebsiteContent } from '../../types/realEstate';
import {
  focusFirstInvalidField,
  validateEmail,
  validateIndianMobile,
  validateTextLength,
} from '../../utils/validation';
import { sanitizeMailtoHref, sanitizeTelHref } from '../../utils/urlSecurity';
import { Breadcrumb, Eyebrow } from '../../components/SectionPrimitives';

type ContactField = 'buyerName' | 'phone' | 'email' | 'message';
const CONTACT_FIELD_ORDER: ContactField[] = ['buyerName', 'phone', 'email', 'message'];

const WHATSAPP_URL = 'https://wa.me/919042461234';

export function ContactPage() {
  const [content, setContent] = useState<WebsiteContent>(EMPTY_WEBSITE_CONTENT);
  const displayBrandName =
    !content.companyName || /^(prime housing|verdeland estates?)$/i.test(content.companyName.trim())
      ? 'PRIME HOUSING'
      : content.companyName;

  const [buyerName, setBuyerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<ContactField, string>>>({});
  const buyerNameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const submitLockRef = useRef(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  useEffect(() => {
    document.title = `Contact Us — ${displayBrandName}`;
  }, [displayBrandName]);

  useEffect(() => {
    let active = true;
    getPublicSiteContent()
      .then((data) => {
        if (active) setContent(data);
      })
      .catch((err) => {
        console.error('[ContactPage:siteContent]', err);
      });
    return () => {
      active = false;
    };
  }, []);

  const validateContactField = (field: ContactField, value: string): string | undefined => {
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
        const res = validateTextLength(value, 'a message', {
          required: true,
          min: 10,
          max: 2000,
        });
        return res.valid ? undefined : res.error;
      }
    }
  };

  const handleFieldBlur = (field: ContactField, value: string) => {
    const err = validateContactField(field, value);
    setFieldErrors((prev) => ({ ...prev, [field]: err }));
  };

  const handleFieldChange = (field: ContactField, value: string) => {
    if (field === 'buyerName') setBuyerName(value);
    if (field === 'phone') setPhone(value);
    if (field === 'email') setEmail(value);
    if (field === 'message') setMessage(value);

    if (fieldErrors[field]) {
      const err = validateContactField(field, value);
      setFieldErrors((prev) => ({ ...prev, [field]: err }));
    }
    if (error) setError('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current || submitting) return;
    setError('');

    const nextErrors: Partial<Record<ContactField, string>> = {
      buyerName: validateContactField('buyerName', buyerName),
      phone: validateContactField('phone', phone),
      email: validateContactField('email', email),
      message: validateContactField('message', message),
    };
    setFieldErrors(nextErrors);

    const firstInvalid = CONTACT_FIELD_ORDER.find((f) => Boolean(nextErrors[f]));
    if (firstInvalid) {
      setError(nextErrors[firstInvalid] || 'Please correct the highlighted fields.');
      focusFirstInvalidField(CONTACT_FIELD_ORDER, nextErrors, {
        buyerName: buyerNameRef.current,
        phone: phoneRef.current,
        email: emailRef.current,
        message: messageRef.current,
      });
      return;
    }

    const cleanPhone = validateIndianMobile(phone, { required: true }).normalized || phone.trim();
    const cleanEmail = validateEmail(email, { required: false }).normalized || '';

    submitLockRef.current = true;
    setSubmitting(true);
    try {
      const saved = await createContactMessage({
        name: buyerName.trim(),
        phone: cleanPhone,
        email: cleanEmail,
        subject: 'General Contact Enquiry',
        message: message.trim(),
        source: 'contact-page',
      });
      setSubmittedRef(saved.enquiryRef);
      setBuyerName('');
      setPhone('');
      setEmail('');
      setMessage('');
      setFieldErrors({});
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to send your message right now. Please try again.'
      );
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  const mapQuery = encodeURIComponent(content.contactAddress || 'Chengalpattu, Tamil Nadu 603001');
  const mapEmbedUrl = `https://www.google.com/maps?q=${mapQuery}&output=embed`;
  const mapOpenUrl = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;

  return (
    <div className="w-full min-w-0">
      {/* Top White Header Band */}
      <section className="full-width-section bg-white border-b border-[#E7E0D8]">
        <div className="page-container py-12 lg:py-14">
          <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Contact Us' }]} />
          <div className="max-w-3xl">
            <Eyebrow className="mb-1.5">Advisory Desk</Eyebrow>
            <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#0C2D6B] tracking-tight">
              Contact {displayBrandName}
            </h1>
            <p className="text-sm sm:text-base text-[#4B5563] mt-2.5 leading-relaxed">
              Reach out for property site visits, title due diligence questions, or private land valuation consultations.
            </p>
          </div>
        </div>
      </section>

      {/* Main Content Band */}
      <section className="page-container py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 5 Columns: Office Details + Map Embed */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-[#E7E0D8] rounded-xl p-6 sm:p-8 space-y-5">
              <div>
                <h2 className="font-display text-xl font-medium text-[#0C2D6B] mb-1">
                  {content.companyName}
                </h2>
                <p className="text-xs text-[#4B5563]">{content.tagline}</p>
              </div>

              <div className="divide-y divide-[#E7E0D8] border-t border-[#E7E0D8] text-sm text-[#374151]">
                <div className="flex items-start gap-3.5 py-4">
                  <div className="size-10 rounded-lg bg-[#EBF7F5] text-[#0F766E] grid place-items-center shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#4B5563]">Office Address</p>
                    <p className="mt-0.5 leading-relaxed">{content.contactAddress}</p>
                    <a
                      href={mapOpenUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:underline"
                    >
                      <span>Open in Google Maps</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 py-4">
                  <div className="size-10 rounded-lg bg-[#EBF7F5] text-[#0F766E] grid place-items-center shrink-0">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#4B5563]">Phone</p>
                    {sanitizeTelHref(content.contactPhone) ? (
                      <a
                        href={sanitizeTelHref(content.contactPhone)}
                        className="mt-0.5 block font-semibold text-[#0C2D6B] hover:underline tabular-nums"
                      >
                        {content.contactPhone}
                      </a>
                    ) : (
                      <p className="mt-0.5 font-semibold text-[#0C2D6B] tabular-nums">
                        {content.contactPhone}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3.5 py-4">
                  <div className="size-10 rounded-lg bg-[#EBF7F5] text-[#0F766E] grid place-items-center shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#4B5563]">Email</p>
                    {sanitizeMailtoHref(content.contactEmail) ? (
                      <a
                        href={sanitizeMailtoHref(content.contactEmail)}
                        className="mt-0.5 block font-semibold text-[#0C2D6B] hover:underline break-all"
                      >
                        {content.contactEmail}
                      </a>
                    ) : (
                      <p className="mt-0.5 font-semibold text-[#0C2D6B] break-all">
                        {content.contactEmail}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3.5 pt-4">
                  <div className="size-10 rounded-lg bg-[#EBF7F5] text-[#0F766E] grid place-items-center shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#4B5563]">Office Hours</p>
                    <p className="mt-0.5 font-medium text-[#1F2937]">{content.officeHours}</p>
                  </div>
                </div>
              </div>

              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0B5C55] rounded-lg transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Chat on WhatsApp</span>
              </a>
            </div>

            {/* Embedded Office Map */}
            <div className="bg-white border border-[#E7E0D8] rounded-xl overflow-hidden">
              <div className="aspect-[4/3] w-full bg-[#EEF3FA]">
                <iframe
                  title="PRIME HOUSING Office Location Map"
                  src={mapEmbedUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="w-full h-full border-0"
                />
              </div>
            </div>
          </div>

          {/* Right 7 Columns: Contact Form */}
          <div className="lg:col-span-7 bg-white border border-[#E7E0D8] rounded-xl p-6 sm:p-8">
            <h2 className="font-display text-2xl font-medium text-[#0C2D6B] mb-2">
              Send Us a Message
            </h2>
            <p className="text-xs text-[#4B5563] mb-6">
              Your enquiry is recorded directly for follow-up by our advisory staff.
            </p>

            {submittedRef ? (
              <div className="p-6 rounded-xl bg-[#EBF7F5] border border-[#0F766E]/30 space-y-3">
                <CheckCircle2 className="w-9 h-9 text-[#0F766E]" />
                <h3 className="text-lg font-semibold text-[#0C2D6B]">Message Received</h3>
                <p className="inline-block px-2.5 py-0.5 rounded bg-white text-[11px] font-mono font-medium text-[#0C2D6B]">
                  Reference: {submittedRef}
                </p>
                <p className="text-sm text-[#374151]">
                  Thank you for contacting {content.companyName}. Our team will respond during office hours.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmittedRef(null)}
                  className="text-xs font-semibold text-[#0F766E] hover:underline pt-1 cursor-pointer"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                {error && (
                  <div
                    role="alert"
                    className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
                  >
                    {error}
                  </div>
                )}

                <div>
                  <label htmlFor="contact-name" className="block text-xs font-medium text-[#374151] mb-1">
                    Full Name <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="contact-name"
                    ref={buyerNameRef}
                    type="text"
                    maxLength={120}
                    autoComplete="name"
                    value={buyerName}
                    onChange={(e) => handleFieldChange('buyerName', e.target.value)}
                    onBlur={(e) => handleFieldBlur('buyerName', e.target.value)}
                    placeholder="Your full name"
                    aria-invalid={Boolean(fieldErrors.buyerName)}
                    aria-describedby={fieldErrors.buyerName ? 'contact-name-error' : undefined}
                    className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
                      fieldErrors.buyerName
                        ? 'border-red-500 focus:border-red-600'
                        : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                    }`}
                  />
                  {fieldErrors.buyerName && (
                    <p id="contact-name-error" className="text-xs text-red-600 mt-1">
                      {fieldErrors.buyerName}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-phone" className="block text-xs font-medium text-[#374151] mb-1">
                      Mobile Number <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="contact-phone"
                      ref={phoneRef}
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      maxLength={20}
                      value={phone}
                      onChange={(e) => handleFieldChange('phone', e.target.value)}
                      onBlur={(e) => handleFieldBlur('phone', e.target.value)}
                      placeholder="+91 98765 43210"
                      aria-invalid={Boolean(fieldErrors.phone)}
                      aria-describedby={fieldErrors.phone ? 'contact-phone-error' : undefined}
                      className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
                        fieldErrors.phone
                          ? 'border-red-500 focus:border-red-600'
                          : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                      }`}
                    />
                    {fieldErrors.phone && (
                      <p id="contact-phone-error" className="text-xs text-red-600 mt-1">
                        {fieldErrors.phone}
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="contact-email" className="block text-xs font-medium text-[#374151] mb-1">
                      Email Address (Optional)
                    </label>
                    <input
                      id="contact-email"
                      ref={emailRef}
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      maxLength={254}
                      value={email}
                      onChange={(e) => handleFieldChange('email', e.target.value)}
                      onBlur={(e) => handleFieldBlur('email', e.target.value)}
                      placeholder="you@example.com"
                      aria-invalid={Boolean(fieldErrors.email)}
                      aria-describedby={fieldErrors.email ? 'contact-email-error' : undefined}
                      className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
                        fieldErrors.email
                          ? 'border-red-500 focus:border-red-600'
                          : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                      }`}
                    />
                    {fieldErrors.email && (
                      <p id="contact-email-error" className="text-xs text-red-600 mt-1">
                        {fieldErrors.email}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-message" className="block text-xs font-medium text-[#374151] mb-1">
                    How Can We Help? <span className="text-red-600">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    ref={messageRef}
                    rows={5}
                    maxLength={2000}
                    value={message}
                    onChange={(e) => handleFieldChange('message', e.target.value)}
                    onBlur={(e) => handleFieldBlur('message', e.target.value)}
                    placeholder="Tell us about the location, parcel size, or service you need..."
                    aria-invalid={Boolean(fieldErrors.message)}
                    aria-describedby={fieldErrors.message ? 'contact-message-error' : undefined}
                    className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
                      fieldErrors.message
                        ? 'border-red-500 focus:border-red-600'
                        : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                    }`}
                  />
                  {fieldErrors.message && (
                    <p id="contact-message-error" className="text-xs text-red-600 mt-1">
                      {fieldErrors.message}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-3 text-sm font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] active:scale-[0.98] disabled:opacity-60 rounded-lg transition-all cursor-pointer"
                  >
                    {submitting ? 'Sending Message...' : 'Send Message'}
                  </button>
                  <a
                    href={WHATSAPP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0F766E] bg-[#EBF7F5] hover:bg-[#D8EFEA] rounded-lg transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
