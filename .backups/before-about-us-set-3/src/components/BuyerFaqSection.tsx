import { useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { SectionHeading } from './SectionPrimitives';
import { FadeUp } from './home/ScrollMotion';

const FAQ_ITEMS = [
  {
    question: 'Are all residential plots approved by DTCP, CMDA, or RERA?',
    answer:
      'Yes. Every plotted development we market carries verified sanction details such as DTCP, CMDA, or RERA approval numbers along with clear road widths and OSR compliance.',
  },
  {
    question: 'What title and legal documents can I verify before booking a plot?',
    answer:
      'Buyers receive access to review parent title deeds, Encumbrance Certificate (EC) history, Patta, Chitta, Adangal, FMB survey sketch, and sanctioned layout plan copies prior to payment.',
  },
  {
    question: 'Can I arrange a guided site visit to Thangaraj City or other layouts?',
    answer:
      'Yes. We arrange escorted site visits from our Chengalpattu advisory office or direct site pickups so you can inspect plot boundaries, blacktop roads, and surrounding connectivity firsthand.',
  },
  {
    question: 'Does PRIME HOUSING & PROPERTIES assist with bank plot loans and registration?',
    answer:
      'Our team assists buyers with approved bank loan documentation coordination, stamp duty guidance, and Sub-Registrar Office registration support from booking through patta transfer.',
  },
  {
    question: 'How can landowners sell land or partner for layout development?',
    answer:
      'Landowners can submit property details through the Submit Land page. Our team evaluates title continuity, road frontage, and development potential for outright purchase, resale, or joint venture.',
  },
] as const;

interface BuyerFaqSectionProps {
  enableScrollAnimations?: boolean;
}

export function BuyerFaqSection({ enableScrollAnimations = false }: BuyerFaqSectionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      id="faq"
      className="full-width-section bg-[#FFF8F1] border-t border-[#E7E0D8] py-16 lg:py-20"
    >
      <div className="page-container">
        <FadeUp disabled={!enableScrollAnimations} duration={550}>
          <SectionHeading
            eyebrow="Buyer Guidance"
            title="Frequently Asked Questions"
            description="Answers to common buyer questions on approvals, title verification, site visits, and registration."
            centered
          />
        </FadeUp>

        <div className="max-w-3xl mx-auto space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            const triggerId = `faq-trigger-${idx}`;
            const panelId = `faq-panel-${idx}`;

            return (
              <FadeUp
                key={item.question}
                disabled={!enableScrollAnimations}
                delay={Math.min(idx * 60, 240)}
                duration={480}
              >
                <div className="bg-white border border-[#E7E0D8] rounded-xl overflow-hidden transition-colors hover:border-[#0C2D6B]/30">
                  <button
                    id={triggerId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer hover:bg-[#FAF6F2]/70 transition-colors"
                  >
                    <span className="flex items-center gap-3 text-sm sm:text-base font-semibold text-[#0C2D6B]">
                      <HelpCircle className="w-4 h-4 text-[#0F766E] shrink-0" aria-hidden="true" />
                      <span>{item.question}</span>
                    </span>
                    <ChevronDown
                      aria-hidden="true"
                      className={`w-4 h-4 text-[#4B5563] shrink-0 transition-transform duration-300 ease-out ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={triggerId}
                    aria-hidden={!isOpen}
                    data-open={isOpen ? 'true' : 'false'}
                    className="ph-accordion-panel"
                  >
                    <div className="ph-accordion-inner">
                      <div className="px-5 pb-4 pt-2 text-xs sm:text-sm text-[#4B5563] leading-relaxed border-t border-[#E7E0D8]/70">
                        {item.answer}
                      </div>
                    </div>
                  </div>
                </div>
              </FadeUp>
            );
          })}
        </div>
      </div>
    </section>
  );
}
