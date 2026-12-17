import { Quote } from 'lucide-react';
import type { TestimonialItem } from '../types/realEstate';
import { SectionHeading } from './SectionPrimitives';

interface TestimonialsSectionProps {
  testimonials?: TestimonialItem[];
}

export function TestimonialsSection({ testimonials }: TestimonialsSectionProps) {
  if (!Array.isArray(testimonials) || testimonials.length === 0) {
    return null;
  }

  return (
    <section className="full-width-section bg-[#FFF8F1] border-t border-[#E7E0D8] py-16 lg:py-20">
      <div className="page-container">
        <SectionHeading
          eyebrow="Client Feedback"
          title="Buyer & Landowner Experiences"
          description="Published experiences shared by verified buyers and property owners."
        />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {testimonials.map((item) => (
            <article
              key={item.id}
              className="p-6 bg-white border border-[#E7E0D8] rounded-xl flex flex-col justify-between gap-4"
            >
              <div>
                <Quote className="w-6 h-6 text-[#F47C1C] mb-3" aria-hidden="true" />
                <p className="text-sm text-[#374151] leading-relaxed">&ldquo;{item.quote}&rdquo;</p>
              </div>
              <div className="pt-4 border-t border-[#E7E0D8]">
                <p className="text-sm font-semibold text-[#0C2D6B]">{item.name}</p>
                {(item.role || item.location) && (
                  <p className="text-xs text-[#4B5563]">
                    {[item.role, item.location].filter(Boolean).join(' · ')}
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
