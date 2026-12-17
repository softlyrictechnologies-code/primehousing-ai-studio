import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { Eyebrow } from './SectionPrimitives';

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const BUYER_FAQS: FaqItem[] = [
  {
    id: 'approvals',
    question: 'What is the difference between DTCP, CMDA, and RERA approvals for residential plots?',
    answer:
      'CMDA covers planned layouts within the Chennai Metropolitan Area, while DTCP regulates layouts outside CMDA limits across Tamil Nadu districts such as Chengalpattu. Applicable RERA registration provides project disclosure transparency. Always verify the sanctioned layout plan number, OSR allocation, and road width before booking.',
  },
  {
    id: 'documents',
    question: 'Which title documents should I inspect before purchasing land or a plot?',
    answer:
      'We encourage buyers to inspect the Parent Title Deed chain, latest Encumbrance Certificate (EC), Patta / Chitta / Town Survey Land Register extract, FMB survey sketch, and sanctioned layout plan. Copies are arranged for legal review through our Chengalpattu advisory desk.',
  },
  {
    id: 'loans',
    question: 'Is bank loan assistance available for approved residential plots?',
    answer:
      'Yes, approved DTCP and CMDA residential plots generally qualify for plot and composite construction loans from scheduled banks subject to applicant eligibility and lender legal valuation. Use our EMI Calculator to estimate illustrative monthly repayments.',
  },
  {
    id: 'site-visit',
    question: 'How do I book an escorted site visit for Thangaraj City or other properties?',
    answer:
      'Use the Book a Site Visit form on any project or property page, or message our team directly on WhatsApp (+91 90424 61234). Our site coordinator will confirm your preferred date and guide you on road frontage, boundaries, and surroundings.',
  },
  {
    id: 'sell-land',
    question: 'Can landowners list plots or agricultural acreage through PRIME HOUSING & PROPERTIES?',
    answer:
      'Yes. Landowners can submit plot dimensions, location, approval status, and expected pricing using the Submit Land page. Every submission is reviewed by our advisory desk before publication.',
  },
];

export function BuyerFaqSection() {
  const [openId, setOpenId] = useState<string>(BUYER_FAQS[0].id);

  return (
    <section className="full-width-section bg-[#FFF8F1] border-t border-[#E7E0D8] py-16 lg:py-20">
      <div className="page-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-4 space-y-4">
            <Eyebrow>Buyer Guide</Eyebrow>
            <h2 className="font-display text-3xl font-medium text-[#0C2D6B] tracking-tight text-balance">
              Frequently Asked Questions
            </h2>
            <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed">
              Clear answers on layout approvals, title due diligence, bank loan documentation, and escorted site visits.
            </p>
            <div className="pt-2">
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] rounded-lg transition-colors"
              >
                <HelpCircle className="w-4 h-4 text-[#F47C1C]" aria-hidden="true" />
                <span>Ask Our Advisory Team</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-8 bg-white border border-[#E7E0D8] rounded-2xl divide-y divide-[#E7E0D8]">
            {BUYER_FAQS.map((faq) => {
              const isOpen = openId === faq.id;
              return (
                <div key={faq.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenId(isOpen ? '' : faq.id)}
                    className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 hover:bg-[#FFF8F1]/60 transition-colors cursor-pointer"
                  >
                    <span className="text-sm sm:text-base font-semibold text-[#0C2D6B]">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#0F766E] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm text-[#374151] leading-relaxed animate-fade-up">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
