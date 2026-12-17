import { useMemo, useRef, useState, type FormEvent } from 'react';
import { Calendar, CheckCircle2, Clock } from 'lucide-react';
import { createInquiry } from '../services/inquiryService';
import type { Project, Property } from '../types/realEstate';
import {
  focusFirstInvalidField,
  validateEmail,
  validateIndianMobile,
  validateTextLength,
} from '../utils/validation';
import { WhatsAppButton } from './WhatsAppButton';

interface SiteVisitFormProps {
  property?: Property | null;
  project?: Project | null;
  heading?: string;
  compact?: boolean;
  onSuccess?: (ref: string) => void;
}

type VisitField = 'visitorName' | 'phone' | 'email' | 'visitDate' | 'notes';
const VISIT_FIELD_ORDER: VisitField[] = ['visitorName', 'phone', 'email', 'visitDate', 'notes'];

const TIME_SLOTS = [
  'Morning (9:30 AM – 12:30 PM)',
  'Afternoon (12:30 PM – 4:00 PM)',
  'Evening (4:00 PM – 6:30 PM)',
] as const;

export function SiteVisitForm({
  property,
  project,
  heading = 'Schedule a Guided Site Visit',
  compact = false,
  onSuccess,
}: SiteVisitFormProps) {
  const minDate = useMemo(() => {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }, []);

  const [visitorName, setVisitorName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [visitDate, setVisitDate] = useState('');
  const [timeSlot, setTimeSlot] = useState<string>(TIME_SLOTS[0]);
  const [notes, setNotes] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<VisitField, string>>>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const submitLockRef = useRef(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const notesRef = useRef<HTMLTextAreaElement>(null);

  const targetName = property?.title || project?.name || 'PRIME Property Consultation';

  const validateSingle = (field: VisitField, value: string): string | undefined => {
    switch (field) {
      case 'visitorName': {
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
        if (!value.trim()) return 'Please select a preferred site visit date.';
        if (value < minDate) return 'Please select today or an upcoming date.';
        return undefined;
      }
      case 'notes': {
        const res = validateTextLength(value, 'notes', { required: false, min: 0, max: 1000 });
        return res.valid ? undefined : res.error;
      }
    }
  };

  const handleFieldChange = (field: VisitField, value: string) => {
    if (field === 'visitorName') setVisitorName(value);
    if (field === 'phone') setPhone(value);
    if (field === 'email') setEmail(value);
    if (field === 'visitDate') setVisitDate(value);
    if (field === 'notes') setNotes(value);

    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: validateSingle(field, value) }));
    }
    if (formError) setFormError('');
  };

  const handleBlur = (field: VisitField, value: string) => {
    setFieldErrors((prev) => ({ ...prev, [field]: validateSingle(field, value) }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current || submitting) return;
    setFormError('');

    const nextErrors: Partial<Record<VisitField, string>> = {
      visitorName: validateSingle('visitorName', visitorName),
      phone: validateSingle('phone', phone),
      email: validateSingle('email', email),
      visitDate: validateSingle('visitDate', visitDate),
      notes: validateSingle('notes', notes),
    };
    setFieldErrors(nextErrors);

    const firstInvalid = VISIT_FIELD_ORDER.find((key) => Boolean(nextErrors[key]));
    if (firstInvalid) {
      setFormError(nextErrors[firstInvalid] || 'Please correct the highlighted fields.');
      focusFirstInvalidField(VISIT_FIELD_ORDER, nextErrors, {
        visitorName: nameRef.current,
        phone: phoneRef.current,
        email: emailRef.current,
        visitDate: dateRef.current,
        notes: notesRef.current,
      });
      return;
    }

    const cleanPhone = validateIndianMobile(phone, { required: true }).normalized || phone.trim();
    const cleanEmail = validateEmail(email, { required: false }).normalized || '';

    const composedMessage = [
      `Site Visit Request for ${targetName}`,
      `Preferred Date: ${visitDate}`,
      `Time Slot: ${timeSlot}`,
      notes.trim() ? `Notes: ${notes.trim()}` : '',
    ]
      .filter(Boolean)
      .join(' | ');

    submitLockRef.current = true;
    setSubmitting(true);
    try {
      const saved = await createInquiry({
        name: visitorName.trim(),
        phone: cleanPhone,
        email: cleanEmail,
        message: composedMessage,
        propertyId: property?.id || '',
        propertyTitle: property?.title || '',
        projectId: project?.id || '',
        projectName: project?.name || '',
        projectSlug: project?.slug || '',
        enquiryCategory: 'Site Visit',
        source: property ? 'property-detail' : project ? 'project-detail' : 'site-visit',
      });
      setSubmittedRef(saved.enquiryRef);
      onSuccess?.(saved.enquiryRef);
      setVisitorName('');
      setPhone('');
      setEmail('');
      setVisitDate('');
      setNotes('');
      setFieldErrors({});
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to schedule site visit right now. Please try again.'
      );
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  if (submittedRef) {
    return (
      <div className="p-5 rounded-xl bg-[#EBF7F5] border border-[#0F766E]/30 space-y-3">
        <CheckCircle2 className="w-8 h-8 text-[#0F766E]" />
        <h3 className="text-base font-semibold text-[#0C2D6B]">
          Site Visit Request Confirmed
        </h3>
        <p className="inline-block px-2.5 py-0.5 rounded bg-white text-[11px] font-mono font-medium text-[#0C2D6B]">
          Reference: {submittedRef}
        </p>
        <p className="text-xs sm:text-sm text-[#374151] leading-relaxed">
          Our site coordinator has logged your visit request for{' '}
          <span className="font-semibold text-[#0C2D6B]">{targetName}</span> and will call to confirm pickup or gate directions.
        </p>
        <div className="pt-1 flex flex-wrap items-center gap-3">
          <WhatsAppButton
            label="Confirm on WhatsApp"
            message={`Hello PRIME HOUSING, I booked a site visit (${submittedRef}) for ${targetName}.`}
          />
          <button
            type="button"
            onClick={() => setSubmittedRef(null)}
            className="text-xs font-semibold text-[#0C2D6B] hover:underline cursor-pointer"
          >
            Schedule another visit
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
      {!compact && (
        <div>
          <h3 className="font-display text-xl font-medium text-[#0C2D6B]">{heading}</h3>
          <p className="text-xs text-[#4B5563] mt-1">
            Select a convenient date and time slot for an accompanied plot &amp; document inspection.
          </p>
        </div>
      )}

      {formError && (
        <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {formError}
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
          maxLength={120}
          autoComplete="name"
          value={visitorName}
          onChange={(e) => handleFieldChange('visitorName', e.target.value)}
          onBlur={(e) => handleBlur('visitorName', e.target.value)}
          placeholder="Your full name"
          aria-invalid={Boolean(fieldErrors.visitorName)}
          className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
            fieldErrors.visitorName
              ? 'border-red-500 focus:border-red-600'
              : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
          }`}
        />
        {fieldErrors.visitorName && (
          <p className="text-xs text-red-600 mt-1">{fieldErrors.visitorName}</p>
        )}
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
          {fieldErrors.phone && (
            <p className="text-xs text-red-600 mt-1">{fieldErrors.phone}</p>
          )}
        </div>

        <div>
          <label htmlFor="visit-email" className="block text-xs font-medium text-[#374151] mb-1">
            Email (Optional)
          </label>
          <input
            id="visit-email"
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
          {fieldErrors.email && (
            <p className="text-xs text-red-600 mt-1">{fieldErrors.email}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="visit-date" className="block text-xs font-medium text-[#374151] mb-1">
            Preferred Date <span className="text-red-600">*</span>
          </label>
          <div className="relative">
            <Calendar
              className="w-4 h-4 text-[#0F766E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="visit-date"
              ref={dateRef}
              type="date"
              min={minDate}
              value={visitDate}
              onChange={(e) => handleFieldChange('visitDate', e.target.value)}
              onBlur={(e) => handleBlur('visitDate', e.target.value)}
              aria-invalid={Boolean(fieldErrors.visitDate)}
              className={`w-full pl-9 pr-3 py-2.5 text-sm border rounded-lg focus:outline-none ${
                fieldErrors.visitDate
                  ? 'border-red-500 focus:border-red-600'
                  : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
              }`}
            />
          </div>
          {fieldErrors.visitDate && (
            <p className="text-xs text-red-600 mt-1">{fieldErrors.visitDate}</p>
          )}
        </div>

        <div>
          <label htmlFor="visit-slot" className="block text-xs font-medium text-[#374151] mb-1">
            Time Slot
          </label>
          <div className="relative">
            <Clock
              className="w-4 h-4 text-[#0F766E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <select
              id="visit-slot"
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 text-sm border border-[#D1C9BF] rounded-lg focus:outline-none focus:border-[#0C2D6B] bg-white"
            >
              {TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div>
        <label htmlFor="visit-notes" className="block text-xs font-medium text-[#374151] mb-1">
          Plot Numbers / Questions (Optional)
        </label>
        <textarea
          id="visit-notes"
          ref={notesRef}
          rows={2}
          maxLength={1000}
          value={notes}
          onChange={(e) => handleFieldChange('notes', e.target.value)}
          placeholder="Preferred plot facing, pickup location, or documents to inspect..."
          className="w-full px-3.5 py-2 text-sm border border-[#D1C9BF] rounded-lg focus:outline-none focus:border-[#0C2D6B]"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full py-3 px-4 text-sm font-semibold text-[#1F2937] bg-[#F47C1C] hover:bg-[#DF6B0E] active:scale-[0.98] disabled:opacity-60 rounded-lg transition-all cursor-pointer"
      >
        {submitting ? 'Booking Site Visit...' : 'Book a Site Visit'}
      </button>
    </form>
  );
}
