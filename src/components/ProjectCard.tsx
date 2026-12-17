import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Layers, MapPin, Ruler } from 'lucide-react';
import { ASSET_IMAGES } from '../assets/media';
import type { Project } from '../types/realEstate';
import { ApprovalBadge } from './ApprovalBadge';
import { ResilientImage } from './ResilientImage';

interface ProjectCardProps {
  project: Project;
  onBookSiteVisit?: (project: Project) => void;
}

export function ProjectCard({ project, onBookSiteVisit }: ProjectCardProps) {
  const coverImage =
    project.images.heroImage?.url ||
    project.images.entranceImage?.url ||
    project.images.siteImage1?.url ||
    project.images.gallery[0]?.url ||
    ASSET_IMAGES.heroEstateImg;

  const amenitiesSummary = project.amenities
    .map((a) => a.name)
    .filter(Boolean)
    .slice(0, 4);

  return (
    <article className="group flex flex-col bg-white border border-[#E7E0D8] rounded-2xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0C2D6B]/45 hover:shadow-md">
      <div className="relative aspect-[16/10] overflow-hidden bg-[#EEF3FA]">
        <Link to={`/projects/${project.slug}`} className="block w-full h-full">
          <ResilientImage
            src={coverImage}
            alt={project.name}
            fallbackTitle={project.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </Link>

        <div className="absolute top-3 left-3 flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-md bg-[#0C2D6B]/92 text-white text-[11px] font-semibold tracking-wide shadow-sm">
            {project.projectStatusLabel || 'Available'}
          </span>
        </div>

        <div className="absolute top-3 right-3">
          <ApprovalBadge
            approvalText={project.approvalType}
            approvalNumber={project.approvalNumber}
            reraNumber={project.reraNumber}
            compact
          />
        </div>
      </div>

      <div className="flex flex-col flex-1 p-6">
        <div className="flex items-center justify-between gap-2 text-xs text-[#0F766E] font-medium mb-1.5">
          <span className="truncate">{project.propertyType || project.category}</span>
          {project.startingPrice && (
            <span className="px-2 py-0.5 rounded bg-[#FEF3E9] border border-[#F47C1C]/35 text-[#9A3412] font-bold tabular-nums shrink-0">
              {project.startingPrice}
            </span>
          )}
        </div>

        <Link to={`/projects/${project.slug}`} className="block">
          <h3 className="font-display text-xl sm:text-2xl font-medium text-[#0C2D6B] leading-snug group-hover:text-[#092252] transition-colors">
            {project.name}
          </h3>
        </Link>

        {project.location && (
          <p className="mt-1.5 flex items-center gap-1.5 text-xs sm:text-sm text-[#4B5563]">
            <MapPin className="w-4 h-4 text-[#0F766E] shrink-0" aria-hidden="true" />
            <span className="truncate">{project.location}</span>
          </p>
        )}

        {project.shortDescription && (
          <p className="mt-3 text-sm text-[#374151] leading-relaxed line-clamp-2">
            {project.shortDescription}
          </p>
        )}

        {(project.totalPlots || project.availablePlots || project.plotSizes) && (
          <div className="mt-4 grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-[#FFF8F1] border border-[#E7E0D8] text-xs">
            {(project.availablePlots || project.totalPlots) && (
              <div className="flex items-start gap-2 min-w-0">
                <Layers className="w-3.5 h-3.5 text-[#0F766E] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-[11px] text-[#4B5563]">Plots</p>
                  <p className="font-semibold text-[#0C2D6B] tabular-nums truncate">
                    {project.availablePlots
                      ? `${project.availablePlots}${project.totalPlots ? ` / ${project.totalPlots}` : ' Available'}`
                      : project.totalPlots}
                  </p>
                </div>
              </div>
            )}

            {project.plotSizes && (
              <div className="flex items-start gap-2 min-w-0">
                <Ruler className="w-3.5 h-3.5 text-[#0F766E] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-[11px] text-[#4B5563]">Plot Sizes</p>
                  <p className="font-semibold text-[#0C2D6B] tabular-nums truncate">
                    {project.plotSizes}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {amenitiesSummary.length > 0 && (
          <p className="mt-3 text-xs text-[#4B5563] line-clamp-2">
            <span className="font-semibold text-[#0C2D6B]">Amenities:</span>{' '}
            {amenitiesSummary.join(' · ')}
          </p>
        )}

        <div className="pt-5 mt-auto border-t border-[#E7E0D8] flex flex-wrap items-center gap-2.5">
          <Link
            to={`/projects/${project.slug}`}
            className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 h-10 px-4 text-xs font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] rounded-lg transition-colors whitespace-nowrap"
          >
            <span>Explore Project</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>

          {onBookSiteVisit && (
            <button
              type="button"
              onClick={() => onBookSiteVisit(project)}
              className="inline-flex items-center justify-center gap-1.5 h-10 px-4 text-xs font-semibold text-[#1F2937] bg-[#F47C1C] hover:bg-[#DF6B0E] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Book a Site Visit</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
