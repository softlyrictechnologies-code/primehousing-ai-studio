import { useRef, useState, type FormEvent } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { createInquiry } from '../services/inquiryService';
import { createContactMessage } from '../services/contactService';
import type { Project, Property } from '../types/realEstate';
import {
  focusFirstInvalidField,
  validateEmail,
  validateIndianMobile,
  validateTextLength,
} from '../utils/validation';
import { WhatsAppButton } from './WhatsAppButton';

interface EnquiryFormProps {
  mode?: 'property' | 'project' | 'general' | 'contact';
  property?: Property | null;
  project?: Project | null;
  source?: string;
  submitLabel?: string;
  showCategorySelect?: boolean;
  onSuccess?: (ref: string) => void;
  onCancel?: () => void;
}

type FieldKey = 'name' | 'phone' | 'email' | 'message';
const FIELD_ORDER: FieldKey[] = ['name', 'phone', 'email', 'message'];

const GENERAL_CATEGORIES = [
  'Property / Plot Enquiry',
  'Project Information',
  'Site Visit Request',
  'Title & Approval Verification',
] as const;

export function EnquiryForm({
  mode = 'general',
  property,
  project,
  source,
  submitLabel,
  showCategorySelect = false,
  onSuccess,
  onCancel,
}: EnquiryFormProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState<string>(GENERAL_CATEGORIES[0]);
  const [message, setMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const submitLockRef = useRef(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);

  const targetTitle = property?.title || project?.name || 'PRIME HOUSING & PROPERTIES';

  const validateSingle = (field: FieldKey, value: string): string | undefined => {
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
        const res = validateTextLength(value, 'a message', {
          required: true,
          min: 8,
          max: 2000,
        });
        return res.valid ? undefined : res.error;
      }
    }
  };

  const handleFieldChange = (field: FieldKey, value: string) => {
    if (field === 'name') setName(value);
    if (field === 'phone') setPhone(value);
    if (field === 'email') setEmail(value);
    if (field === 'message') setMessage(value);

    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: validateSingle(field, value) }));
    }
    if (formError) setFormError('');
  };

  const handleBlur = (field: FieldKey, value: string) => {
    setFieldErrors((prev) => ({ ...prev, [field]: validateSingle(field, value) }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current || submitting) return;
    setFormError('');

    const nextErrors: Partial<Record<FieldKey, string>> = {
      name: validateSingle('name', name),
      phone: validateSingle('phone', phone),
      email: validateSingle('email', email),
      message: validateSingle('message', message),
    };
    setFieldErrors(nextErrors);

    const firstInvalid = FIELD_ORDER.find((k) => Boolean(nextErrors[k]));
    if (firstInvalid) {
      setFormError(nextErrors[firstInvalid] || 'Please correct the highlighted fields.');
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

    submitLockRef.current = true;
    setSubmitting(true);
    try {
      let saved: { enquiryRef: string };
      if (mode === 'contact') {
        saved = await createContactMessage({
          name: name.trim(),
          phone: cleanPhone,
          email: cleanEmail,
          subject: showCategorySelect ? category : 'General Contact Enquiry',
          message: message.trim(),
          source: source || 'contact-page',
        });
      } else {
        saved = await createInquiry({
          name: name.trim(),
          phone: cleanPhone,
          email: cleanEmail,
          message: message.trim(),
          propertyId: property?.id || '',
          propertyTitle: property?.title || '',
          projectId: project?.id || '',
          projectName: project?.name || '',
          projectSlug: project?.slug || '',
          enquiryCategory: showCategorySelect
            ? category
            : property
              ? 'Property Enquiry'
              : project
                ? 'Project Enquiry'
                : 'General Enquiry',
          source:
            source ||
            (property ? 'property-detail' : project ? 'project-detail' : 'website-header'),
        });
      }

      setSubmittedRef(saved.enquiryRef);
      onSuccess?.(saved.enquiryRef);
      setName('');
      setPhone('');
      setEmail('');
      setMessage('');
      setFieldErrors({});
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to submit your enquiry right now. Please try again.'
      );
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  const whatsappMessage = property
    ? `Hello PRIME HOUSING, I would like details on ${property.title} (${property.propertyRef}) in ${property.location}.`
    : project
      ? `Hello PRIME HOUSING, I would like details on ${project.name} in ${project.location}.`
      : 'Hello PRIME HOUSING, I would like to enquire about available plots and projects.';

  if (submittedRef) {
    return (
      <div className="p-5 rounded-xl bg-[#EBF7F5] border border-[#0F766E]/30 space-y-3">
        <CheckCircle2 className="w-8 h-8 text-[#0F766E]" />
        <h3 className="text-base font-semibold text-[#0C2D6B]">Enquiry Submitted Successfully</h3>
        <p className="inline-block px-2.5 py-0.5 rounded bg-white text-[11px] font-mono font-medium text-[#0C2D6B]">
          Reference: {submittedRef}
        </p>
        <p className="text-xs sm:text-sm text-[#374151] leading-relaxed">
          Our advisory team has received your enquiry for{' '}
          <span className="font-semibold text-[#0C2D6B]">{targetTitle}</span> and will reach out shortly.
        </p>
        <div className="pt-1 flex flex-wrap items-center gap-3">
          <WhatsAppButton
            label="Follow up on WhatsApp"
            message={`Hello PRIME HOUSING, following up on my enquiry (${submittedRef}) for ${targetTitle}.`}
          />
          <button
            type="button"
            onClick={() => setSubmittedRef(null)}
            className="text-xs font-semibold text-[#0C2D6B] hover:underline cursor-pointer"
          >
            Send another message
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="ml-auto px-4 py-2 text-xs font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] rounded-lg cursor-pointer"
            >
              Done
            </button>
          )}
        </div>
      </div>
    );
  }

  const buttonLabel = submitLabel || (mode === 'contact' ? 'Send Message' : 'Submit Enquiry');
  const disabled = property?.status === 'sold';

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {formError && (
        <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {formError}
        </div>
      )}

      <div>
        <label htmlFor="enq-form-name" className="block text-xs font-medium text-[#374151] mb-1">
          Full Name <span className="text-red-600">*</span>
        </label>
        <input
          id="enq-form-name"
          ref={nameRef}
          type="text"
          maxLength={120}
          autoComplete="name"
          value={name}
          onChange={(e) => handleFieldChange('name', e.target.value)}
          onBlur={(e) => handleBlur('name', e.target.value)}
          placeholder="Your full name"
          aria-invalid={Boolean(fieldErrors.name)}
          className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
            fieldErrors.name
              ? 'border-red-500 focus:border-red-600'
              : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
          }`}
        />
        {fieldErrors.name && <p className="text-xs text-red-600 mt-1">{fieldErrors.name}</p>}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label htmlFor="enq-form-phone" className="block text-xs font-medium text-[#374151] mb-1">
            Mobile Number <span className="text-red-600">*</span>
          </label>
          <input
            id="enq-form-phone"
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
            className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
              fieldErrors.phone
                ? 'border-red-500 focus:border-red-600'
                : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
            }`}
          />
          {fieldErrors.phone && <p className="text-xs text-red-600 mt-1">{fieldErrors.phone}</p>}
        </div>

        <div>
          <label htmlFor="enq-form-email" className="block text-xs font-medium text-[#374151] mb-1">
            Email Address (Optional)
          </label>
          <input
            id="enq-form-email"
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
            className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
              fieldErrors.email
                ? 'border-red-500 focus:border-red-600'
                : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
            }`}
          />
          {fieldErrors.email && <p className="text-xs text-red-600 mt-1">{fieldErrors.email}</p>}
        </div>
      </div>

      {showCategorySelect && (
        <div>
          <label htmlFor="enq-form-cat" className="block text-xs font-medium text-[#374151] mb-1">
            Enquiry Type
          </label>
          <select
            id="enq-form-cat"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm border border-[#D1C9BF] rounded-lg focus:outline-none focus:border-[#0C2D6B] bg-white"
          >
            {GENERAL_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label htmlFor="enq-form-msg" className="block text-xs font-medium text-[#374151] mb-1">
          Message <span className="text-red-600">*</span>
        </label>
        <textarea
          id="enq-form-msg"
          ref={messageRef}
          rows={3}
          maxLength={2000}
          value={message}
          onChange={(e) => handleFieldChange('message', e.target.value)}
          onBlur={(e) => handleBlur('message', e.target.value)}
          placeholder="Ask about plot availability, DTCP/CMDA approvals, road access, or pricing..."
          aria-invalid={Boolean(fieldErrors.message)}
          className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
            fieldErrors.message
              ? 'border-red-500 focus:border-red-600'
              : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
          }`}
        />
        {fieldErrors.message && <p className="text-xs text-red-600 mt-1">{fieldErrors.message}</p>}
      </div>

      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <button
          type="submit"
          disabled={submitting || disabled}
          className={`flex-1 min-w-[140px] py-3 px-4 text-sm font-semibold rounded-lg transition-all cursor-pointer ${
            disabled
              ? 'bg-[#D1C9BF] text-[#4B5563] cursor-not-allowed'
              : 'text-white bg-[#0C2D6B] hover:bg-[#092252] active:scale-[0.98] disabled:opacity-60'
          }`}
        >
          {disabled ? 'Property Sold' : submitting ? 'Submitting...' : buttonLabel}
        </button>

        <WhatsAppButton label="WhatsApp" message={whatsappMessage} />

        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 text-xs font-medium text-[#374151] hover:bg-[#FFF8F1] rounded-lg transition-colors cursor-pointer"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
