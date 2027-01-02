import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, MapPin, ShieldCheck } from 'lucide-react';
import { ASSET_IMAGES } from '../assets/media';
import type { Project } from '../types/realEstate';
import { Modal } from './Modal';
import { ProjectCard } from './ProjectCard';
import { ResilientImage } from './ResilientImage';
import { SectionHeading } from './SectionPrimitives';
import { SiteVisitForm } from './SiteVisitForm';
import { FadeUp, SlideLeft, SlideRight, StaggerContainer } from './home/ScrollMotion';

interface FeaturedProjectsProps {
  projects?: Project[];
  loading?: boolean;
  eyebrow?: string;
  title?: string;
  description?: string;
  showViewAll?: boolean;
  limit?: number;
  enableScrollAnimations?: boolean;
  featuredSplit?: boolean;
}

export function FeaturedProjects({
  projects = [],
  loading = false,
  eyebrow = 'Plotted Developments',
  title = 'Featured Approved Projects',
  description = 'Explore DTCP and RERA approved gated layouts featuring blacktop roads, drinking water, street lights, and clear titles.',
  showViewAll = true,
  limit,
  enableScrollAnimations = false,
  featuredSplit = false,
}: FeaturedProjectsProps) {
  const [visitProject, setVisitProject] = useState<Project | null>(null);
  const visibleProjects = limit ? projects.slice(0, limit) : projects;

  if (!loading && visibleProjects.length === 0) {
    return null;
  }

  const leadProject = featuredSplit ? visibleProjects[0] : null;
  const secondaryProjects = featuredSplit ? visibleProjects.slice(1) : visibleProjects;

  return (
    <section className="full-width-section bg-white border-y border-[#E7E0D8] py-16 lg:py-20 overflow-x-clip">
      <div className="page-container">
        <FadeUp disabled={!enableScrollAnimations} duration={550}>
          <SectionHeading
            eyebrow={eyebrow}
            title={title}
            description={description}
            action={showViewAll ? { label: 'View all projects', to: '/projects' } : undefined}
          />
        </FadeUp>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-[420px] rounded-xl bg-[#FFF8F1] border border-[#E7E0D8] animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="space-y-8">
            {leadProject && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center rounded-2xl border border-[#E7E0D8] bg-[#FFF8F1] overflow-hidden p-4 sm:p-6 lg:p-8">
                <SlideLeft disabled={!enableScrollAnimations} duration={650} className="lg:col-span-6">
                  <Link
                    to={`/projects/${leadProject.slug}`}
                    className="group block relative aspect-[16/10] rounded-xl overflow-hidden bg-[#EEF3FA]"
                  >
                    <ResilientImage
                      src={
                        leadProject.images.heroImage?.url ||
                        leadProject.images.entranceImage?.url ||
                        leadProject.images.siteImage1?.url ||
                        ASSET_IMAGES.heroPlotsSunset
                      }
                      alt={leadProject.name}
                      fallbackTitle={leadProject.name}
                      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                    <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
                      {leadProject.projectStatusLabel && (
                        <span className="px-2.5 py-1 rounded-md bg-[#F47C1C] text-[#1F2937] text-[11px] font-semibold shadow-sm">
                          {leadProject.projectStatusLabel}
                        </span>
                      )}
                      {leadProject.approvalType && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/95 text-[#0F766E] text-[11px] font-semibold shadow-sm">
                          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{leadProject.approvalType}</span>
                        </span>
                      )}
                    </div>
                  </Link>
                </SlideLeft>

                <SlideRight
                  disabled={!enableScrollAnimations}
                  duration={650}
                  delay={80}
                  className="lg:col-span-6 space-y-4"
                >
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
                      {leadProject.category || 'Plotted Development'}
                    </p>
                    <Link to={`/projects/${leadProject.slug}`} className="block mt-1">
                      <h3 className="font-display text-2xl sm:text-3xl font-medium text-[#0C2D6B] hover:text-[#092252] tracking-tight leading-snug transition-colors">
                        {leadProject.name}
                      </h3>
                    </Link>
                    {leadProject.location && (
                      <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-[#4B5563]">
                        <MapPin className="w-4 h-4 text-[#0F766E] shrink-0" aria-hidden="true" />
                        <span>{leadProject.location}</span>
                      </p>
                    )}
                  </div>

                  {(leadProject.shortDescription || leadProject.fullDescription) && (
                    <p className="text-sm sm:text-base text-[#374151] leading-relaxed line-clamp-3">
                      {leadProject.shortDescription || leadProject.fullDescription}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="px-4 py-2.5 rounded-lg bg-[#FEF3E9] border border-[#F47C1C]/35">
                      <span className="block text-[10px] uppercase tracking-wider font-semibold text-[#9A3412]">
                        Starting Price
                      </span>
                      <span className="text-sm sm:text-base font-bold text-[#9A3412] tabular-nums">
                        {leadProject.startingPrice || leadProject.pricePerSqFt || 'Price on Request'}
                      </span>
                    </div>
                    {leadProject.startingPrice && leadProject.pricePerSqFt && (
                      <div className="px-4 py-2.5 rounded-lg bg-white border border-[#E7E0D8]">
                        <span className="block text-[10px] uppercase tracking-wider font-semibold text-[#4B5563]">
                          Price / Sq. Ft.
                        </span>
                        <span className="text-sm sm:text-base font-semibold text-[#0C2D6B] tabular-nums">
                          {leadProject.pricePerSqFt}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <Link
                      to={`/projects/${leadProject.slug}`}
                      className="group inline-flex items-center justify-center gap-2 h-11 px-5 text-sm font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] active:scale-[0.98] rounded-lg transition-all whitespace-nowrap"
                    >
                      <span>View Project</span>
                      <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setVisitProject(leadProject)}
                      className="inline-flex items-center justify-center gap-2 h-11 px-5 text-sm font-semibold text-[#1F2937] bg-[#F47C1C] hover:bg-[#DF6B0E] active:scale-[0.98] rounded-lg transition-all cursor-pointer whitespace-nowrap"
                    >
                      <Calendar className="w-4 h-4" aria-hidden="true" />
                      <span>Book Site Visit</span>
                    </button>
                  </div>
                </SlideRight>
              </div>
            )}

            {secondaryProjects.length > 0 && (
              <StaggerContainer
                className={`grid grid-cols-1 md:grid-cols-2 ${
                  secondaryProjects.length === 1 ? 'lg:grid-cols-2 max-w-4xl' : 'lg:grid-cols-3'
                } gap-6`}
              >
                {secondaryProjects.map((project, idx) => (
                  <FadeUp
                    key={project.id}
                    disabled={!enableScrollAnimations}
                    delay={(idx % 3) * 100}
                    duration={550}
                    className="h-full"
                  >
                    <ProjectCard project={project} onBookSiteVisit={setVisitProject} />
                  </FadeUp>
                ))}
              </StaggerContainer>
            )}
          </div>
        )}
      </div>

      <Modal
        open={Boolean(visitProject)}
        onClose={() => setVisitProject(null)}
        titleId="project-visit-modal-title"
      >
        {visitProject && (
          <>
            <div className="px-6 py-4 pr-14 border-b border-[#E7E0D8]">
              <p className="text-xs font-medium text-[#0F766E]">{visitProject.location}</p>
              <h2
                id="project-visit-modal-title"
                className="font-display text-xl font-medium text-[#0C2D6B]"
              >
                Book Site Visit — {visitProject.name}
              </h2>
            </div>
            <div className="p-6">
              <SiteVisitForm project={visitProject} />
            </div>
          </>
        )}
      </Modal>
    </section>
  );
}
