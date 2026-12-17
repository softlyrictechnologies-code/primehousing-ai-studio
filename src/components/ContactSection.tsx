import { useState } from 'react';
import { Calendar, Clock, ExternalLink, Mail, MapPin, MessageSquare, Phone } from 'lucide-react';
import type { WebsiteContent } from '../types/realEstate';
import { sanitizeMailtoHref, sanitizeTelHref } from '../utils/urlSecurity';
import { EnquiryForm } from './EnquiryForm';
import { SiteVisitForm } from './SiteVisitForm';
import { WhatsAppButton } from './WhatsAppButton';

interface ContactSectionProps {
  content: WebsiteContent;
  defaultTab?: 'message' | 'visit';
}

export function ContactSection({ content, defaultTab = 'message' }: ContactSectionProps) {
  const [activeTab, setActiveTab] = useState<'message' | 'visit'>(defaultTab);
  const mapQuery = encodeURIComponent(content.contactAddress || 'Chengalpattu, Tamil Nadu 603001');
  const mapOpenUrl = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Verified Contact Card */}
      <div className="lg:col-span-5 bg-white border border-[#E7E0D8] rounded-xl p-6 sm:p-8 space-y-5">
        <div>
          <h2 className="font-display text-xl font-medium text-[#0C2D6B] mb-1">
            {content.companyName}
          </h2>
          <p className="text-xs text-[#4B5563]">{content.tagline}</p>
        </div>

        <div className="divide-y divide-[#E7E0D8] border-t border-[#E7E0D8] text-sm text-[#374151]">
          <div className="flex items-start gap-3.5 py-4">
            <div className="size-10 rounded-lg bg-[#EBF7F5] text-[#0F766E] grid place-items-center shrink-0">
              <MapPin className="w-5 h-5" aria-hidden="true" />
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
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="flex items-start gap-3.5 py-4">
            <div className="size-10 rounded-lg bg-[#EBF7F5] text-[#0F766E] grid place-items-center shrink-0">
              <Phone className="w-5 h-5" aria-hidden="true" />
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
              <Mail className="w-5 h-5" aria-hidden="true" />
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
              <Clock className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#4B5563]">Office Hours</p>
              <p className="mt-0.5 font-medium text-[#1F2937]">{content.officeHours}</p>
            </div>
          </div>
        </div>

        <div className="pt-1 flex flex-wrap gap-2.5">
          <WhatsAppButton
            label="Chat on WhatsApp"
            className="flex-1 justify-center py-3 text-sm"
            message="Hello PRIME HOUSING & PROPERTIES, I would like to connect with your advisory team."
          />
        </div>
      </div>

      {/* Interactive Enquiry / Site Visit Form */}
      <div className="lg:col-span-7 bg-white border border-[#E7E0D8] rounded-xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7E0D8] pb-4">
          <div>
            <h2 className="font-display text-2xl font-medium text-[#0C2D6B]">
              {activeTab === 'message' ? 'Send Us a Message' : 'Book a Guided Site Visit'}
            </h2>
            <p className="text-xs text-[#4B5563] mt-0.5">
              {activeTab === 'message'
                ? 'Your enquiry is recorded directly for prompt follow-up by our advisory staff.'
                : 'Choose a preferred date and time slot for an accompanied site inspection.'}
            </p>
          </div>

          <div className="inline-flex p-1 rounded-lg bg-[#FAF6F2] border border-[#E7E0D8]">
            <button
              type="button"
              onClick={() => setActiveTab('message')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                activeTab === 'message'
                  ? 'bg-[#0C2D6B] text-white'
                  : 'text-[#4B5563] hover:text-[#0C2D6B]'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Enquiry</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('visit')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                activeTab === 'visit'
                  ? 'bg-[#0C2D6B] text-white'
                  : 'text-[#4B5563] hover:text-[#0C2D6B]'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Site Visit</span>
            </button>
          </div>
        </div>

        {activeTab === 'message' ? (
          <EnquiryForm mode="contact" source="contact-page" showCategorySelect submitLabel="Send Message" />
        ) : (
          <SiteVisitForm compact />
        )}
      </div>
    </div>
  );
}
