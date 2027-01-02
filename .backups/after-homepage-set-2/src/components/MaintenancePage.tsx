import { useEffect } from 'react';
import { BRAND_NAME, OFFICIAL_LOGO_URL } from '../constants/brand';

interface MaintenancePageProps {
  updateTitle?: boolean;
}

export function MaintenancePage({ updateTitle = true }: MaintenancePageProps) {
  useEffect(() => {
    if (!updateTitle) return;
    document.title = `Offline for maintenance — ${BRAND_NAME}`;
  }, [updateTitle]);

  return (
    <main
      aria-labelledby="maintenance-heading"
      className="min-h-screen w-full bg-white flex flex-col items-center justify-center px-6 py-12 text-center"
    >
      <div className="w-full max-w-md mx-auto flex flex-col items-center">
        <img
          src={OFFICIAL_LOGO_URL}
          alt={BRAND_NAME}
          referrerPolicy="no-referrer"
          className="h-14 sm:h-16 w-auto object-contain mb-8"
        />

        <div className="mb-7" aria-hidden="true">
          <svg
            viewBox="0 0 120 100"
            className="w-24 h-20 sm:w-28 sm:h-24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Large Primary Settings Gear */}
            <g transform="translate(46 54)">
              <circle cx="0" cy="0" r="24" fill="#EEF3FA" />
              <path
                d="M-4.2-30h8.4l1.4 5.5c1.7.4 3.3 1.1 4.8 2l4.8-3 5.9 5.9-3 4.8c.9 1.5 1.6 3.1 2 4.8l5.5 1.4v8.4l-5.5 1.4c-.4 1.7-1.1 3.3-2 4.8l3 4.8-5.9 5.9-4.8-3c-1.5.9-3.1 1.6-4.8 2L4.2 30h-8.4l-1.4-5.5c-1.7-.4-3.3-1.1-4.8-2l-4.8 3-5.9-5.9 3-4.8c-.9-1.5-1.6-3.1-2-4.8l-5.5-1.4v-8.4l5.5-1.4c.4-1.7 1.1-3.3 2-4.8l-3-4.8 5.9-5.9 4.8 3c1.5-.9 3.1-1.6 4.8-2L-4.2-30Z"
                fill="#0C2D6B"
              />
              <circle cx="0" cy="0" r="13.5" fill="#FFFFFF" />
              <circle cx="0" cy="0" r="6.5" fill="#0C2D6B" />
            </g>

            {/* Secondary Interlocked Gear */}
            <g transform="translate(86 30)">
              <path
                d="M-2.8-18h5.6l1 3.5c1.1.3 2.1.7 3 1.3l3.1-1.9 4 4-1.9 3.1c.6.9 1 1.9 1.3 3l3.5 1v5.6l-3.5 1c-.3 1.1-.7 2.1-1.3 3l1.9 3.1-4 4-3.1-1.9c-.9.6-1.9 1-3 1.3l-1 3.5h-5.6l-1-3.5c-1.1-.3-2.1-.7-3-1.3l-3.1 1.9-4-4 1.9-3.1c-.6-.9-1-1.9-1.3-3l-3.5-1v-5.6l3.5-1c.3-1.1.7-2.1 1.3-3l-1.9-3.1 4-4 3.1 1.9c.9-.6 1.9-1 3-1.3l1-3.5Z"
                fill="#64748B"
              />
              <circle cx="0" cy="0" r="7.5" fill="#FFFFFF" />
              <circle cx="0" cy="0" r="3.5" fill="#F47C1C" />
            </g>
          </svg>
        </div>

        <h1
          id="maintenance-heading"
          className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#0C2D6B] text-balance"
        >
          Offline for maintenance
        </h1>

        <p className="mt-3 text-base sm:text-lg text-[#374151] leading-relaxed">
          This website is currently undergoing scheduled maintenance.
        </p>

        <p className="mt-2 text-sm sm:text-base text-[#6B7280]">
          Please check back later.
        </p>
      </div>
    </main>
  );
}
