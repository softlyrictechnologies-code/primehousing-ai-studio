import { Quote } from 'lucide-react';
import type { TestimonialItem } from '../types/realEstate';
import { Eyebrow } from './SectionPrimitives';

interface TestimonialsSectionProps {
  testimonials?: TestimonialItem[];
}

export function TestimonialsSection({ testimonials }: TestimonialsSectionProps) {
  const validItems = Array.isArray(testimonials)
    ? testimonials.filter((item) => item && item.name && item.quote)
    : [];

  if (validItems.length === 0) {
    return null;
  }

  return (
    <section className="full-width-section bg-white border-t border-[#E7E0D8] py-16 lg:py-20">
      <div className="page-container">
        <div className="max-w-2xl mb-10">
          <Eyebrow>Client Stories</Eyebrow>
          <h2 className="mt-2 font-display text-3xl font-medium text-[#0C2D6B] tracking-tight">
            What Our Property Owners Say
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {validItems.map((item) => (
            <article
              key={item.id}
              className="p-6 rounded-xl bg-[#FFF8F1] border border-[#E7E0D8] flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <Quote className="w-6 h-6 text-[#0F766E]/60" aria-hidden="true" />
                <p className="text-sm text-[#374151] leading-relaxed">&ldquo;{item.quote}&rdquo;</p>
              </div>
              <div className="pt-3 border-t border-[#E7E0D8]">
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
