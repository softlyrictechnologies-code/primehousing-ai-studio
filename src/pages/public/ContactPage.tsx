import { useEffect, useState } from 'react';
import { EMPTY_WEBSITE_CONTENT, getPublicSiteContent } from '../../services/publicSiteContent';
import type { WebsiteContent } from '../../types/realEstate';
import { ContactSection } from '../../components/ContactSection';
import { LocationMap } from '../../components/LocationMap';
import { Breadcrumb, Eyebrow } from '../../components/SectionPrimitives';

export function ContactPage() {
  const [content, setContent] = useState<WebsiteContent>(EMPTY_WEBSITE_CONTENT);
  const displayBrandName =
    !content.companyName || /^prime housing$/i.test(content.companyName.trim())
      ? 'PRIME HOUSING & PROPERTIES'
      : content.companyName;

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

  return (
    <div className="w-full min-w-0">
      <section className="full-width-section bg-white border-b border-[#E7E0D8]">
        <div className="page-container py-12 lg:py-14">
          <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Contact Us' }]} />
          <div className="max-w-3xl">
            <Eyebrow className="mb-1.5">Advisory Desk</Eyebrow>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0C2D6B] tracking-tight">
              Contact {displayBrandName}
            </h1>
            <p className="text-sm sm:text-base text-[#4B5563] mt-2.5 leading-relaxed">
              Reach out for property site visits, title due diligence questions, or private land valuation consultations.
            </p>
          </div>
        </div>
      </section>

      <section className="page-container py-12 lg:py-16 space-y-10">
        <ContactSection content={content} />

        <LocationMap
          title="Visit Our Office"
          address={content.contactAddress}
        />
      </section>
    </div>
  );
}
