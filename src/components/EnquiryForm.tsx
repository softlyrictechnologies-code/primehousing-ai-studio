import { useRef, useState, type FormEvent } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { createInquiry } from '../services/inquiryService';
import type { Project, Property } from '../types/realEstate';
import {
  focusFirstInvalidField,
  validateEmail,
  validateIndianMobile,
  validateTextLength,
} from '../utils/validation';

interface EnquiryFormProps {
  mode: 'property' | 'project' | 'general';
  property?: Property;
  project?: Project;
  source?: string;
  showCategorySelect?: boolean;
  defaultCategory?: string;
  initialMessage?: string;
  onCancel?: () => void;
}

const ENQUIRY_CATEGORIES = [
  'Plot / Property Purchase',
  'Site Visit Request',
  'Documentation & Approval Check',
  'Maintenance & Layout Support',
  'Investment / Joint Venture',
  'General Advisory',
] as const;

type FieldKey = 'name' | 'phone' | 'email' | 'message';
const FIELD_ORDER: FieldKey[] = ['name', 'phone', 'email', 'message'];

export function EnquiryForm({
  mode,
  property,
  project,
  source = 'website',
  showCategorySelect = false,
  defaultCategory,
  initialMessage = '',
  onCancel,
}: EnquiryFormProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [enquiryCategory, setEnquiryCategory] = useState<string>(
    defaultCategory || ENQUIRY_CATEGORIES[0]
  );
  const [message, setMessage] = useState(initialMessage);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const submitLockRef = useRef(false);

  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);

  const validateField = (field: FieldKey, value: string): string | undefined => {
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
        const res = validateTextLength(value, 'an enquiry message', {
          required: true,
          min: 5,
          max: 2000,
        });
        return res.valid ? undefined : res.error;
      }
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current || submitting) return;
    setError('');

    const nextErrors: Partial<Record<FieldKey, string>> = {
      name: validateField('name', name),
      phone: validateField('phone', phone),
      email: validateField('email', email),
      message: validateField('message', message),
    };
    setFieldErrors(nextErrors);

    const firstInvalid = FIELD_ORDER.find((key) => Boolean(nextErrors[key]));
    if (firstInvalid) {
      setError(nextErrors[firstInvalid] || 'Please check the highlighted fields.');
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
      const saved = await createInquiry({
        name: name.trim(),
        phone: cleanPhone,
        email: cleanEmail,
        message: message.trim(),
        propertyId: mode === 'property' ? property?.id || '' : '',
        propertyTitle:
          mode === 'property'
            ? property?.title || ''
            : mode === 'project'
              ? project?.name || ''
              : 'General Advisory Enquiry',
        projectId: mode === 'project' ? project?.id || '' : '',
        projectName: mode === 'project' ? project?.name || '' : '',
        projectSlug: mode === 'project' ? project?.slug || '' : '',
        enquiryCategory: showCategorySelect ? enquiryCategory : '',
        source,
      });
      setSubmittedRef(saved.enquiryRef);
      setMessage('');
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

  if (submittedRef) {
    return (
      <div className="py-4 text-center space-y-3">
        <CheckCircle2 className="w-10 h-10 text-[#0F766E] mx-auto" />
        <h3 className="font-display text-xl font-medium text-[#0C2D6B]">Enquiry Submitted</h3>
        <p className="inline-block px-3 py-1 rounded-full bg-[#EEF3FA] text-xs font-mono font-medium text-[#0C2D6B]">
          Reference: {submittedRef}
        </p>
        <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
          Thank you, {name}. Our advisory desk will contact you shortly with verified details.
        </p>
        <div className="pt-2 flex items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => setSubmittedRef(null)}
            className="px-4 py-2 text-xs font-semibold text-[#0C2D6B] bg-[#EEF3FA] hover:bg-[#E2EAF7] rounded-lg cursor-pointer"
          >
            Send Another
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] rounded-lg cursor-pointer"
            >
              Done
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
      {error && (
        <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      <div>
        <label htmlFor={`enq-name-${mode}`} className="block text-xs font-medium text-[#374151] mb-1">
          Full Name <span className="text-red-600">*</span>
        </label>
        <input
          id={`enq-name-${mode}`}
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
        <label htmlFor={`enq-phone-${mode}`} className="block text-xs font-medium text-[#374151] mb-1">
          Mobile Number <span className="text-red-600">*</span>
        </label>
        <input
          id={`enq-phone-${mode}`}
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

      <div>
        <label htmlFor={`enq-email-${mode}`} className="block text-xs font-medium text-[#374151] mb-1">
          Email Address (Optional)
        </label>
        <input
          id={`enq-email-${mode}`}
          ref={emailRef}
          type="email"
          inputMode="email"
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

      {showCategorySelect && (
        <div>
          <label htmlFor={`enq-cat-${mode}`} className="block text-xs font-medium text-[#374151] mb-1">
            Enquiry Topic
          </label>
          <select
            id={`enq-cat-${mode}`}
            value={enquiryCategory}
            onChange={(e) => setEnquiryCategory(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm border border-[#D1C9BF] rounded-lg bg-white focus:outline-none focus:border-[#0C2D6B]"
          >
            {ENQUIRY_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label htmlFor={`enq-msg-${mode}`} className="block text-xs font-medium text-[#374151] mb-1">
          Message <span className="text-red-600">*</span>
        </label>
        <textarea
          id={`enq-msg-${mode}`}
          ref={messageRef}
          rows={3}
          value={message}
          maxLength={2000}
          onChange={(e) => {
            setMessage(e.target.value);
            if (fieldErrors.message) setFieldErrors((p) => ({ ...p, message: undefined }));
          }}
          placeholder="Share your plot size preference, budget, or questions..."
          className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
            fieldErrors.message ? 'border-red-500' : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
          }`}
        />
        {fieldErrors.message && <p className="text-xs text-red-600 mt-1">{fieldErrors.message}</p>}
      </div>

      <div className="flex items-center justify-end gap-2.5 pt-1">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-[#374151] hover:bg-[#FFF8F1] rounded-lg cursor-pointer"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="flex-1 sm:flex-initial px-5 py-2.5 text-sm font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
        >
          {submitting ? 'Submitting...' : 'Submit Enquiry'}
        </button>
      </div>
    </form>
  );
}
