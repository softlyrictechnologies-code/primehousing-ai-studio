import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, Phone } from 'lucide-react';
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

type ContactField = 'buyerName' | 'phone' | 'email' | 'message';
const CONTACT_FIELD_ORDER: ContactField[] = ['buyerName', 'phone', 'email', 'message'];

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

  return (
    <div className="max-w-[1140px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <div className="max-w-2xl mb-10">
        <p className="text-xs font-medium text-[#9B0B5E] mb-1.5">Advisory Desk</p>
        <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#1C1F1E] tracking-tight">
          Contact {displayBrandName}
        </h1>
        <p className="text-sm text-[#646B67] mt-2 leading-relaxed">
          Reach out for property site visits, title due diligence questions, or private land valuation consultations.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Office Details */}
        <div className="lg:col-span-5 bg-white border border-[#EAE1E6] rounded-xl p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="font-display text-xl font-medium text-[#1C1F1E] mb-1">
              {content.companyName}
            </h2>
            <p className="text-xs text-[#646B67]">{content.tagline}</p>
          </div>

          <div className="space-y-4 pt-4 border-t border-[#EAE1E6] text-sm text-[#3D4340]">
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-[#9B0B5E] shrink-0 mt-1" />
              <div>
                <p className="text-xs font-medium text-[#646B67]">Office Address</p>
                <p className="mt-0.5">{content.contactAddress}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone className="w-4 h-4 text-[#9B0B5E] shrink-0 mt-1" />
              <div>
                <p className="text-xs font-medium text-[#646B67]">Phone</p>
                {sanitizeTelHref(content.contactPhone) ? (
                  <a
                    href={sanitizeTelHref(content.contactPhone)}
                    className="mt-0.5 block font-medium text-[#1C1F1E] hover:text-[#9B0B5E]"
                  >
                    {content.contactPhone}
                  </a>
                ) : (
                  <p className="mt-0.5 font-medium text-[#1C1F1E]">{content.contactPhone}</p>
                )}
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Mail className="w-4 h-4 text-[#9B0B5E] shrink-0 mt-1" />
              <div>
                <p className="text-xs font-medium text-[#646B67]">Email</p>
                {sanitizeMailtoHref(content.contactEmail) ? (
                  <a
                    href={sanitizeMailtoHref(content.contactEmail)}
                    className="mt-0.5 block font-medium text-[#1C1F1E] hover:text-[#9B0B5E]"
                  >
                    {content.contactEmail}
                  </a>
                ) : (
                  <p className="mt-0.5 font-medium text-[#1C1F1E]">{content.contactEmail}</p>
                )}
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock className="w-4 h-4 text-[#9B0B5E] shrink-0 mt-1" />
              <div>
                <p className="text-xs font-medium text-[#646B67]">Office Hours</p>
                <p className="mt-0.5">{content.officeHours}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="lg:col-span-7 bg-white border border-[#EAE1E6] rounded-xl p-6 sm:p-8">
          <h2 className="font-display text-2xl font-medium text-[#1C1F1E] mb-2">
            Send Us a Message
          </h2>
          <p className="text-xs text-[#646B67] mb-6">
            Your enquiry is recorded directly for follow-up by our advisory staff.
          </p>

          {submittedRef ? (
            <div className="p-6 rounded-xl bg-[#FBF4F8] border border-[#9B0B5E]/20 space-y-3">
              <CheckCircle2 className="w-9 h-9 text-[#9B0B5E]" />
              <h3 className="text-lg font-semibold text-[#1C1F1E]">Message Received</h3>
              <p className="text-sm text-[#3D4340]">
                Thank you for contacting {content.companyName}. Our team will respond during office hours.
              </p>
              <p className="text-xs font-mono text-[#9B0B5E] font-medium">
                Enquiry Reference: {submittedRef}
              </p>
              <button
                type="button"
                onClick={() => setSubmittedRef(null)}
                className="text-xs font-medium text-[#9B0B5E] hover:underline pt-1"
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
                <label htmlFor="contact-name" className="block text-xs font-medium text-[#3D4340] mb-1">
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
                      : 'border-[#D7C8D1] focus:border-[#9B0B5E]'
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
                  <label htmlFor="contact-phone" className="block text-xs font-medium text-[#3D4340] mb-1">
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
                        : 'border-[#D7C8D1] focus:border-[#9B0B5E]'
                    }`}
                  />
                  {fieldErrors.phone && (
                    <p id="contact-phone-error" className="text-xs text-red-600 mt-1">
                      {fieldErrors.phone}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-xs font-medium text-[#3D4340] mb-1">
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
                        : 'border-[#D7C8D1] focus:border-[#9B0B5E]'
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
                <label htmlFor="contact-message" className="block text-xs font-medium text-[#3D4340] mb-1">
                  How Can We Help? <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="contact-message"
                  ref={messageRef}
                  rows={4}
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
                      : 'border-[#D7C8D1] focus:border-[#9B0B5E]'
                  }`}
                />
                {fieldErrors.message && (
                  <p id="contact-message-error" className="text-xs text-red-600 mt-1">
                    {fieldErrors.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 text-sm font-medium text-white bg-[#9B0B5E] hover:bg-[#7A084A] disabled:opacity-60 rounded-lg transition-colors"
              >
                {submitting ? 'Sending Message...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
