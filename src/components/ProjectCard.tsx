import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, MapPin, ShieldCheck } from 'lucide-react';
import { ASSET_IMAGES } from '../assets/media';
import type { Project } from '../types/realEstate';
import { ResilientImage } from './ResilientImage';

interface ProjectCardProps {
  project: Project;
  onBookSiteVisit?: (project: Project) => void;
}

export function ProjectCard({ project, onBookSiteVisit }: ProjectCardProps) {
  const coverUrl =
    project.images.heroImage?.url ||
    project.images.entranceImage?.url ||
    project.images.siteImage1?.url ||
    ASSET_IMAGES.heroPlotsSunset;

  const approvalLabel = [project.approvalType, project.approvalNumber].filter(Boolean).join(' · ');

  return (
    <article className="group flex flex-col bg-white border border-[#E7E0D8] rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0C2D6B]/45 hover:shadow-md">
      <div className="relative aspect-[16/10] bg-[#EEF3FA] overflow-hidden">
        <Link to={`/projects/${project.slug}`} className="block w-full h-full">
          <ResilientImage
            src={coverUrl}
            alt={project.name}
            fallbackTitle={project.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </Link>
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
          {project.projectStatusLabel && (
            <span className="px-2.5 py-1 rounded-md bg-[#F47C1C] text-[#1F2937] text-[11px] font-semibold shadow-sm">
              {project.projectStatusLabel}
            </span>
          )}
          {project.approvalType && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/95 text-[#0F766E] text-[11px] font-semibold shadow-sm">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{project.approvalType}</span>
            </span>
          )}
        </div>
      </div>

      <div className="p-6 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs text-[#0F766E] font-medium">
            <span className="truncate">{project.category || 'Plotted Development'}</span>
            {project.startingPrice && (
              <span className="px-2 py-0.5 rounded bg-[#FEF3E9] text-[#9A3412] font-semibold shrink-0 tabular-nums">
                {project.startingPrice}
              </span>
            )}
          </div>

          <Link to={`/projects/${project.slug}`} className="block">
            <h3 className="font-display text-xl font-medium text-[#0C2D6B] group-hover:text-[#092252] leading-snug">
              {project.name}
            </h3>
          </Link>

          <p className="flex items-center gap-1.5 text-xs sm:text-sm text-[#4B5563]">
            <MapPin className="w-4 h-4 text-[#0F766E] shrink-0" aria-hidden="true" />
            <span className="truncate">{project.location}</span>
          </p>

          {project.shortDescription && (
            <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed line-clamp-2">
              {project.shortDescription}
            </p>
          )}

          <div className="pt-2 grid grid-cols-2 gap-2.5 text-xs">
            {project.totalPlots && (
              <div className="px-3 py-2 rounded-lg bg-[#FFF8F1] border border-[#E7E0D8]">
                <span className="block text-[10px] uppercase tracking-wider text-[#4B5563]">
                  Total Plots
                </span>
                <span className="font-semibold text-[#0C2D6B] tabular-nums">{project.totalPlots}</span>
              </div>
            )}
            {project.plotSizes && (
              <div className="px-3 py-2 rounded-lg bg-[#FFF8F1] border border-[#E7E0D8]">
                <span className="block text-[10px] uppercase tracking-wider text-[#4B5563]">
                  Plot Sizes
                </span>
                <span className="font-semibold text-[#0C2D6B] truncate block">
                  {project.plotSizes}
                </span>
              </div>
            )}
          </div>

          {approvalLabel && (
            <p className="text-[11px] font-mono text-[#0F766E] truncate">{approvalLabel}</p>
          )}
        </div>

        <div className="pt-3.5 border-t border-[#E7E0D8] flex flex-wrap items-center gap-2.5">
          <Link
            to={`/projects/${project.slug}`}
            className="flex-1 inline-flex items-center justify-center gap-1.5 h-10 px-4 text-xs font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] rounded-lg transition-colors whitespace-nowrap"
          >
            <span>Explore Project</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
          {onBookSiteVisit && (
            <button
              type="button"
              onClick={() => onBookSiteVisit(project)}
              className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 text-xs font-semibold text-[#1F2937] bg-[#F47C1C] hover:bg-[#DF6B0E] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Site Visit</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
