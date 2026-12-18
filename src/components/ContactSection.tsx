import { useRef, useState, type FormEvent } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, Phone } from 'lucide-react';
import { createContactMessage } from '../services/contactService';
import type { WebsiteContent } from '../types/realEstate';
import { sanitizeMailtoHref, sanitizeTelHref } from '../utils/urlSecurity';
import {
  focusFirstInvalidField,
  validateEmail,
  validateIndianMobile,
  validateTextLength,
} from '../utils/validation';

interface ContactSectionProps {
  content: WebsiteContent;
}

type ContactField = 'name' | 'phone' | 'email' | 'message';
const FIELD_ORDER: ContactField[] = ['name', 'phone', 'email', 'message'];

export function ContactSection({ content }: ContactSectionProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('Property Enquiry');
  const [message, setMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<ContactField, string>>>({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const lockRef = useRef(false);

  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);

  const telHref = sanitizeTelHref(content.contactPhone);
  const mailHref = sanitizeMailtoHref(content.contactEmail);

  const validateField = (field: ContactField, value: string): string | undefined => {
    switch (field) {
      case 'name': {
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
        const res = validateTextLength(value, 'your message', {
          required: true,
          min: 8,
          max: 2000,
        });
        return res.valid ? undefined : res.error;
      }
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (lockRef.current || submitting) return;
    setError('');

    const nextErrors: Partial<Record<ContactField, string>> = {
      name: validateField('name', name),
      phone: validateField('phone', phone),
      email: validateField('email', email),
      message: validateField('message', message),
    };
    setFieldErrors(nextErrors);

    const firstInvalid = FIELD_ORDER.find((key) => Boolean(nextErrors[key]));
    if (firstInvalid) {
      setError(nextErrors[firstInvalid] || 'Please review the highlighted fields.');
      focusFirstInvalidField(FIELD_ORDER, nextErrors, {
        name: nameRef.current,
        phone: phoneRef.current,
        email: emailRef.current,
        message: messageRef.current,
      });
      return;
    }

    const cleanPhone = validateIndianMobile(phone, { required: true }).normalized || phone.trim();
    const cleanEmail = validateEmail(email, { required: false }).normalized || '';

    lockRef.current = true;
    setSubmitting(true);
    try {
      const saved = await createContactMessage({
        name: name.trim(),
        phone: cleanPhone,
        email: cleanEmail,
        subject: subject.trim() || 'General Contact Enquiry',
        message: message.trim(),
        source: 'contact-page',
      });
      setSubmittedRef(saved.enquiryRef);
      setMessage('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to send your message right now. Please try again.'
      );
    } finally {
      lockRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-5 space-y-4">
        <div className="p-6 rounded-xl bg-white border border-[#E7E0D8] space-y-5">
          <h2 className="font-display text-2xl font-medium text-[#0C2D6B]">
            Office &amp; Direct Desk
          </h2>

          <div className="flex items-start gap-3.5">
            <div className="size-10 rounded-lg bg-[#EBF7F5] text-[#0F766E] grid place-items-center shrink-0">
              <MapPin className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#4B5563]">
                Head Office Address
              </p>
              <p className="mt-1 text-sm text-[#1F2937] leading-relaxed">
                {content.contactAddress}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="size-10 rounded-lg bg-[#EBF7F5] text-[#0F766E] grid place-items-center shrink-0">
              <Phone className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#4B5563]">
                Phone &amp; WhatsApp Desk
              </p>
              {telHref ? (
                <a
                  href={telHref}
                  className="mt-1 inline-block text-sm font-semibold text-[#0C2D6B] hover:underline tabular-nums"
                >
                  {content.contactPhone}
                </a>
              ) : (
                <p className="mt-1 text-sm font-semibold text-[#0C2D6B] tabular-nums">
                  {content.contactPhone}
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
                Email Advisory
              </p>
              {mailHref ? (
                <a
                  href={mailHref}
                  className="mt-1 inline-block text-sm font-semibold text-[#0C2D6B] hover:underline break-all"
                >
                  {content.contactEmail}
                </a>
              ) : (
                <p className="mt-1 text-sm font-semibold text-[#0C2D6B] break-all">
                  {content.contactEmail}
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
                Office Hours
              </p>
              <p className="mt-1 text-sm text-[#1F2937]">{content.officeHours}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-7 bg-white border border-[#E7E0D8] rounded-xl p-6 sm:p-8">
        {submittedRef ? (
          <div className="py-8 text-center space-y-3.5">
            <CheckCircle2 className="w-12 h-12 text-[#0F766E] mx-auto" />
            <h3 className="font-display text-2xl font-medium text-[#0C2D6B]">
              Message Received
            </h3>
            <p className="inline-block px-3 py-1 rounded-full bg-[#EEF3FA] text-xs font-mono font-medium text-[#0C2D6B]">
              Reference: {submittedRef}
            </p>
            <p className="text-sm text-[#4B5563] max-w-md mx-auto leading-relaxed">
              Thank you for contacting PRIME HOUSING &amp; PROPERTIES. Our team will respond shortly.
            </p>
            <button
              type="button"
              onClick={() => setSubmittedRef(null)}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] rounded-lg cursor-pointer"
            >
              Send Another Message
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <h2 className="font-display text-2xl font-medium text-[#0C2D6B]">
                Send Us a Message
              </h2>
              <p className="text-xs sm:text-sm text-[#4B5563] mt-1">
                Ask about available plots, documentation copies, or land valuation consultations.
              </p>
            </div>

            {error && (
              <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="contact-name" className="block text-xs font-medium text-[#374151] mb-1">
                  Full Name <span className="text-red-600">*</span>
                </label>
                <input
                  id="contact-name"
                  ref={nameRef}
                  type="text"
                  value={name}
                  maxLength={120}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }));
                  }}
                  placeholder="Your full name"
                  className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
                    fieldErrors.name ? 'border-red-500' : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                  }`}
                />
                {fieldErrors.name && <p className="text-xs text-red-600 mt-1">{fieldErrors.name}</p>}
              </div>

              <div>
                <label htmlFor="contact-phone" className="block text-xs font-medium text-[#374151] mb-1">
                  Mobile Number <span className="text-red-600">*</span>
                </label>
                <input
                  id="contact-phone"
                  ref={phoneRef}
                  type="tel"
                  inputMode="tel"
                  value={phone}
                  maxLength={20}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: undefined }));
                  }}
                  placeholder="+91 98765 43210"
                  className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
                    fieldErrors.phone ? 'border-red-500' : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                  }`}
                />
                {fieldErrors.phone && <p className="text-xs text-red-600 mt-1">{fieldErrors.phone}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="contact-email" className="block text-xs font-medium text-[#374151] mb-1">
                  Email Address (Optional)
                </label>
                <input
                  id="contact-email"
                  ref={emailRef}
                  type="email"
                  value={email}
                  maxLength={254}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                  }}
                  placeholder="you@example.com"
                  className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
                    fieldErrors.email ? 'border-red-500' : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                  }`}
                />
                {fieldErrors.email && <p className="text-xs text-red-600 mt-1">{fieldErrors.email}</p>}
              </div>

              <div>
                <label htmlFor="contact-subject" className="block text-xs font-medium text-[#374151] mb-1">
                  Subject
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  value={subject}
                  maxLength={200}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Property Enquiry"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D1C9BF] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="contact-message" className="block text-xs font-medium text-[#374151] mb-1">
                Message <span className="text-red-600">*</span>
              </label>
              <textarea
                id="contact-message"
                ref={messageRef}
                rows={4}
                value={message}
                maxLength={2000}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (fieldErrors.message) setFieldErrors((p) => ({ ...p, message: undefined }));
                }}
                placeholder="Tell us about your requirements, preferred location, or site visit schedule..."
                className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
                  fieldErrors.message ? 'border-red-500' : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                }`}
              />
              {fieldErrors.message && <p className="text-xs text-red-600 mt-1">{fieldErrors.message}</p>}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3 text-sm font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {submitting ? 'Sending Message...' : 'Send Message'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
