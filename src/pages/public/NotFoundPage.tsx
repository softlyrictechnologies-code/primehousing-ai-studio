import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export function NotFoundPage() {
  useEffect(() => {
    document.title = 'Page Not Found — PRIME HOUSING';
  }, []);

  return (
    <section className="page-container py-24 lg:py-32 text-center">
      <div className="max-w-lg mx-auto">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#0F766E] font-mono">
          404 · Not Found
        </p>
        <h1 className="mt-3 font-display text-4xl sm:text-5xl font-semibold text-[#0C2D6B] tracking-tight">
          This page could not be found.
        </h1>
        <p className="mt-4 text-sm sm:text-base text-[#4B5563] leading-relaxed">
          The listing or page you requested may have moved, expired, or been archived.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] rounded-lg transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to home</span>
          </Link>
          <Link
            to="/properties"
            className="inline-flex items-center px-5 py-2.5 text-sm font-semibold text-[#0C2D6B] bg-white border border-[#0C2D6B] hover:bg-[#EEF3FA] rounded-lg transition-colors"
          >
            Browse properties
          </Link>
        </div>
      </div>
    </section>
  );
}
