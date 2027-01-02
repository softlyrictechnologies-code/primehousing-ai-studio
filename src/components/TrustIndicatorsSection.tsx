import { CalendarCheck, Layers, Users } from 'lucide-react';
import { AnimatedCounter, FadeUp } from './home/ScrollMotion';

interface TrustIndicatorItem {
  icon: typeof CalendarCheck;
  label: string;
  staticValue?: string;
  numericValue?: number;
  suffix?: string;
  duration?: number;
}

const TRUST_INDICATORS: readonly TrustIndicatorItem[] = [
  {
    icon: CalendarCheck,
    staticValue: '2013',
    label: 'Established Since 2013',
  },
  {
    icon: Users,
    numericValue: 700,
    suffix: '+',
    duration: 1100,
    label: 'Satisfied Clients',
  },
  {
    icon: Layers,
    numericValue: 3,
    duration: 850,
    label: 'Core Verticals',
  },
];

export function TrustIndicatorsSection() {
  return (
    <section
      aria-label="Prime Housing & Properties trust highlights"
      className="full-width-section bg-[#FFF8F1] border-b border-[#E7E0D8] pt-6 sm:pt-8 pb-8 sm:pb-10"
    >
      <div className="page-container">
        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#E7E0D8]">
          {TRUST_INDICATORS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <FadeUp key={item.label} delay={idx * 90} duration={500}>
                <div className="flex items-center justify-center gap-3.5 py-4 sm:py-2 px-4 sm:px-6 text-left">
                  <span className="size-10 rounded-full bg-[#FEF3E9] text-[#F47C1C] border border-[#F47C1C]/25 grid place-items-center shrink-0">
                    <Icon className="w-5 h-5" strokeWidth={1.85} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-xl sm:text-2xl font-semibold text-[#0C2D6B] leading-tight tabular-nums">
                      {item.staticValue !== undefined ? (
                        item.staticValue
                      ) : (
                        <AnimatedCounter
                          value={item.numericValue ?? 0}
                          suffix={item.suffix}
                          duration={item.duration}
                        />
                      )}
                    </p>
                    <p className="text-xs sm:text-sm font-medium text-[#0C2D6B]/85 leading-snug">
                      {item.label}
                    </p>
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
