import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CheckCircle2, MapPin, MessageCircle } from 'lucide-react';
import type { Property } from '../types/realEstate';
import { createInquiry } from '../services/inquiryService';
import { formatArea, formatCurrency } from '../utils/formatters';
import {
  focusFirstInvalidField,
  validateEmail,
  validateIndianMobile,
  validateTextLength,
} from '../utils/validation';
import { Modal } from './Modal';

interface EnquiryModalProps {
  property: Property | null;
  onClose: () => void;
}

type EnquiryField = 'buyerName' | 'phone' | 'email' | 'message';
const FIELD_ORDER: EnquiryField[] = ['buyerName', 'phone', 'email', 'message'];

export function EnquiryModal({ property, onClose }: EnquiryModalProps) {
  const [buyerName, setBuyerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<EnquiryField, string>>>({});
  const [error, setError] = useState('');
  const submitLockRef = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const buyerNameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setSubmittedRef(null);
    setError('');
    setFieldErrors({});
  }, [property?.id]);

  const validateSingleField = (field: EnquiryField, value: string): string | undefined => {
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

  const handleBlur = (field: EnquiryField, value: string) => {
    const err = validateSingleField(field, value);
    setFieldErrors((prev) => ({ ...prev, [field]: err }));
  };

  const handleFieldChange = (field: EnquiryField, value: string) => {
    if (field === 'buyerName') setBuyerName(value);
    if (field === 'phone') setPhone(value);
    if (field === 'email') setEmail(value);
    if (field === 'message') setMessage(value);

    if (fieldErrors[field]) {
      const err = validateSingleField(field, value);
      setFieldErrors((prev) => ({ ...prev, [field]: err }));
    }
    if (error) setError('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!property || submitLockRef.current || submitting) return;
    setError('');

    const nextErrors: Partial<Record<EnquiryField, string>> = {
      buyerName: validateSingleField('buyerName', buyerName),
      phone: validateSingleField('phone', phone),
      email: validateSingleField('email', email),
      message: validateSingleField('message', message),
    };
    setFieldErrors(nextErrors);

    const firstErr = FIELD_ORDER.find((key) => Boolean(nextErrors[key]));
    if (firstErr) {
      setError(nextErrors[firstErr] || 'Please check the highlighted fields.');
      focusFirstInvalidField(FIELD_ORDER, nextErrors, {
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
      const saved = await createInquiry({
        name: buyerName.trim(),
        phone: cleanPhone,
        email: cleanEmail,
        propertyId: property.id,
        propertyTitle: property.title,
        message: message.trim(),
        source: 'property-card',
      });
      setSubmittedRef(saved.enquiryRef);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to submit your enquiry right now. Please try again.'
      );
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  const whatsappText = property
    ? encodeURIComponent(
        `Hello PRIME HOUSING, I would like details on ${property.title} (${property.propertyRef}) in ${property.location}.`
      )
    : '';
  const whatsappUrl = `https://wa.me/919042461234?text=${whatsappText}`;

  return (
    <Modal open={Boolean(property)} onClose={onClose} titleId="enquiry-modal-title">
      {property && (
        <>
          <div className="px-6 py-4 pr-14 border-b border-[#E7E0D8]">
            {property.propertyRef && (
              <p className="text-xs font-mono font-medium text-[#0F766E]">{property.propertyRef}</p>
            )}
            <h2 id="enquiry-modal-title" className="font-display text-xl font-medium text-[#0C2D6B]">
              Enquire About Property
            </h2>
          </div>

          <div className="p-6">
            {submittedRef ? (
              <div className="text-center py-4 space-y-3.5">
                <CheckCircle2 className="w-11 h-11 text-[#0F766E] mx-auto" />
                <h3 className="font-display text-xl font-medium text-[#0C2D6B]">
                  Enquiry Received
                </h3>
                <p className="inline-block px-3 py-1 rounded-full bg-[#EEF3FA] text-xs font-mono font-medium text-[#0C2D6B]">
                  Reference: {submittedRef}
                </p>
                <p className="text-sm text-[#374151] leading-relaxed">
                  Thank you, {buyerName}. Our advisory team has logged your enquiry for{' '}
                  <span className="font-medium text-[#1F2937]">{property.title}</span> and will respond shortly.
                </p>
                <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#0F766E] bg-[#EBF7F5] hover:bg-[#D8EFEA] rounded-lg transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Follow up on WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] rounded-lg transition-colors cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div className="p-3.5 rounded-lg bg-[#FFF8F1] border border-[#E7E0D8] flex items-center justify-between gap-4">
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-semibold text-[#0C2D6B] truncate">{property.title}</p>
                    <p className="flex items-center gap-1.5 text-xs text-[#4B5563] truncate">
                      <MapPin className="w-3.5 h-3.5 text-[#0F766E] shrink-0" />
                      <span className="truncate">{property.location}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums shrink-0">
                        {formatArea(property.area, property.areaUnit)}
                      </span>
                    </p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-md bg-[#FEF3E9] border border-[#F47C1C]/35 text-sm font-bold text-[#9A3412] tabular-nums shrink-0">
                    {formatCurrency(property.price)}
                  </span>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
                  >
                    {error}
                  </div>
                )}

                <div>
                  <label htmlFor="modal-enq-name" className="block text-xs font-medium text-[#374151] mb-1">
                    Full Name <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="modal-enq-name"
                    ref={buyerNameRef}
                    type="text"
                    value={buyerName}
                    onChange={(e) => handleFieldChange('buyerName', e.target.value)}
                    onBlur={(e) => handleBlur('buyerName', e.target.value)}
                    placeholder="Your full name"
                    maxLength={120}
                    autoComplete="name"
                    aria-invalid={Boolean(fieldErrors.buyerName)}
                    aria-describedby={fieldErrors.buyerName ? 'modal-enq-name-error' : undefined}
                    className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
                      fieldErrors.buyerName
                        ? 'border-red-500 focus:border-red-600'
                        : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                    }`}
                  />
                  {fieldErrors.buyerName && (
                    <p id="modal-enq-name-error" className="text-xs text-red-600 mt-1">
                      {fieldErrors.buyerName}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label htmlFor="modal-enq-phone" className="block text-xs font-medium text-[#374151] mb-1">
                      Mobile Number <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="modal-enq-phone"
                      ref={phoneRef}
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      maxLength={20}
                      value={phone}
                      onChange={(e) => handleFieldChange('phone', e.target.value)}
                      onBlur={(e) => handleBlur('phone', e.target.value)}
                      placeholder="+91 98765 43210"
                      aria-invalid={Boolean(fieldErrors.phone)}
                      aria-describedby={fieldErrors.phone ? 'modal-enq-phone-error' : undefined}
                      className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
                        fieldErrors.phone
                          ? 'border-red-500 focus:border-red-600'
                          : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                      }`}
                    />
                    {fieldErrors.phone && (
                      <p id="modal-enq-phone-error" className="text-xs text-red-600 mt-1">
                        {fieldErrors.phone}
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="modal-enq-email" className="block text-xs font-medium text-[#374151] mb-1">
                      Email Address (Optional)
                    </label>
                    <input
                      id="modal-enq-email"
                      ref={emailRef}
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      maxLength={254}
                      value={email}
                      onChange={(e) => handleFieldChange('email', e.target.value)}
                      onBlur={(e) => handleBlur('email', e.target.value)}
                      placeholder="you@example.com"
                      aria-invalid={Boolean(fieldErrors.email)}
                      aria-describedby={fieldErrors.email ? 'modal-enq-email-error' : undefined}
                      className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
                        fieldErrors.email
                          ? 'border-red-500 focus:border-red-600'
                          : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                      }`}
                    />
                    {fieldErrors.email && (
                      <p id="modal-enq-email-error" className="text-xs text-red-600 mt-1">
                        {fieldErrors.email}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="modal-enq-message" className="block text-xs font-medium text-[#374151] mb-1">
                    Message <span className="text-red-600">*</span>
                  </label>
                  <textarea
                    id="modal-enq-message"
                    ref={messageRef}
                    rows={3}
                    maxLength={2000}
                    value={message}
                    onChange={(e) => handleFieldChange('message', e.target.value)}
                    onBlur={(e) => handleBlur('message', e.target.value)}
                    placeholder="Ask about site visits, documentation, road access, or pricing..."
                    aria-invalid={Boolean(fieldErrors.message)}
                    aria-describedby={fieldErrors.message ? 'modal-enq-message-error' : undefined}
                    className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
                      fieldErrors.message
                        ? 'border-red-500 focus:border-red-600'
                        : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                    }`}
                  />
                  {fieldErrors.message && (
                    <p id="modal-enq-message-error" className="text-xs text-red-600 mt-1">
                      {fieldErrors.message}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F766E] bg-[#EBF7F5] hover:bg-[#D8EFEA] rounded-lg transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp</span>
                  </a>
                  <div className="flex items-center gap-2.5 ml-auto">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-4 py-2 text-sm font-medium text-[#374151] hover:bg-[#FFF8F1] rounded-lg transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-5 py-2 text-sm font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] active:scale-[0.98] disabled:opacity-60 rounded-lg transition-all cursor-pointer"
                    >
                      {submitting ? 'Submitting...' : 'Send Enquiry'}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </>
      )}
    </Modal>
  );
}
