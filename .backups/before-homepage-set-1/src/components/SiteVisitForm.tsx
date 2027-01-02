import { useRef, useState, type FormEvent } from 'react';
import { Calendar, CheckCircle2 } from 'lucide-react';
import { createInquiry } from '../services/inquiryService';
import type { Project, Property } from '../types/realEstate';
import {
  focusFirstInvalidField,
  validateEmail,
  validateIndianMobile,
  validateTextLength,
} from '../utils/validation';

interface SiteVisitFormProps {
  property?: Property;
  project?: Project;
  compact?: boolean;
}

type VisitField = 'name' | 'phone' | 'email' | 'visitDate';
const FIELD_ORDER: VisitField[] = ['name', 'phone', 'email', 'visitDate'];

export function SiteVisitForm({ property, project, compact = false }: SiteVisitFormProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [visitDate, setVisitDate] = useState('');
  const [notes, setNotes] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<VisitField, string>>>({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const lockRef = useRef(false);

  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);

  const todayIso = new Date().toISOString().split('T')[0];

  const validateField = (field: VisitField, value: string): string | undefined => {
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
      case 'visitDate': {
        if (!value.trim()) return 'Please choose a preferred visit date.';
        return undefined;
      }
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (lockRef.current || submitting) return;
    setError('');

    const nextErrors: Partial<Record<VisitField, string>> = {
      name: validateField('name', name),
      phone: validateField('phone', phone),
      email: validateField('email', email),
      visitDate: validateField('visitDate', visitDate),
    };
    setFieldErrors(nextErrors);

    const firstInvalid = FIELD_ORDER.find((key) => Boolean(nextErrors[key]));
    if (firstInvalid) {
      setError(nextErrors[firstInvalid] || 'Please fill in the required fields.');
      focusFirstInvalidField(FIELD_ORDER, nextErrors, {
        name: nameRef.current,
        phone: phoneRef.current,
        email: emailRef.current,
        visitDate: dateRef.current,
      });
      return;
    }

    const cleanPhone = validateIndianMobile(phone, { required: true }).normalized || phone.trim();
    const cleanEmail = validateEmail(email, { required: false }).normalized || '';
    const targetName = property?.title || project?.name || 'Property Site Visit';
    const messageBody = [
      `Site visit requested for ${targetName}`,
      `Preferred date: ${visitDate}`,
      notes.trim() ? `Notes: ${notes.trim()}` : '',
    ]
      .filter(Boolean)
      .join(' · ');

    lockRef.current = true;
    setSubmitting(true);
    try {
      const saved = await createInquiry({
        name: name.trim(),
        phone: cleanPhone,
        email: cleanEmail,
        message: messageBody,
        propertyId: property?.id || '',
        propertyTitle: property?.title || project?.name || '',
        projectId: project?.id || '',
        projectName: project?.name || '',
        projectSlug: project?.slug || '',
        enquiryCategory: 'Site Visit',
        source: project ? 'project-site-visit' : 'property-site-visit',
      });
      setSubmittedRef(saved.enquiryRef);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to schedule your site visit right now. Please try again.'
      );
    } finally {
      lockRef.current = false;
      setSubmitting(false);
    }
  };

  if (submittedRef) {
    return (
      <div className="py-4 text-center space-y-3">
        <CheckCircle2 className="w-10 h-10 text-[#0F766E] mx-auto" />
        <h3 className="font-display text-xl font-medium text-[#0C2D6B]">
          Site Visit Request Logged
        </h3>
        <p className="inline-block px-3 py-1 rounded-full bg-[#EEF3FA] text-xs font-mono font-medium text-[#0C2D6B]">
          Reference: {submittedRef}
        </p>
        <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
          Our field coordinator will confirm your site visit for{' '}
          <span className="font-semibold text-[#0C2D6B]">{visitDate}</span> shortly.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className={compact ? 'space-y-3' : 'space-y-4'}>
      {error && (
        <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      <div>
        <label htmlFor="visit-name" className="block text-xs font-medium text-[#374151] mb-1">
          Full Name <span className="text-red-600">*</span>
        </label>
        <input
          id="visit-name"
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

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="visit-phone" className="block text-xs font-medium text-[#374151] mb-1">
            Mobile Number <span className="text-red-600">*</span>
          </label>
          <input
            id="visit-phone"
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
          <label htmlFor="visit-date" className="block text-xs font-medium text-[#374151] mb-1">
            Preferred Date <span className="text-red-600">*</span>
          </label>
          <input
            id="visit-date"
            ref={dateRef}
            type="date"
            min={todayIso}
            value={visitDate}
            onChange={(e) => {
              setVisitDate(e.target.value);
              if (fieldErrors.visitDate) setFieldErrors((p) => ({ ...p, visitDate: undefined }));
            }}
            className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
              fieldErrors.visitDate ? 'border-red-500' : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
            }`}
          />
          {fieldErrors.visitDate && (
            <p className="text-xs text-red-600 mt-1">{fieldErrors.visitDate}</p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="visit-email" className="block text-xs font-medium text-[#374151] mb-1">
          Email (Optional)
        </label>
        <input
          id="visit-email"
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
        <label htmlFor="visit-notes" className="block text-xs font-medium text-[#374151] mb-1">
          Pickup / Time Preference (Optional)
        </label>
        <input
          id="visit-notes"
          type="text"
          value={notes}
          maxLength={300}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Morning 10:30 AM or afternoon 3:30 PM..."
          className="w-full px-3.5 py-2.5 text-sm border border-[#D1C9BF] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#1F2937] bg-[#F47C1C] hover:bg-[#DF6B0E] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
      >
        <Calendar className="w-4 h-4" aria-hidden="true" />
        <span>{submitting ? 'Scheduling...' : 'Confirm Site Visit'}</span>
      </button>
    </form>
  );
}
