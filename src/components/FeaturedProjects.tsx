import { useEffect, useState } from 'react';
import { PROJECTS_UPDATED_EVENT, getPublishedProjects } from '../services/projectService';
import type { Project } from '../types/realEstate';
import { Modal } from './Modal';
import { ProjectCard } from './ProjectCard';
import { SectionHeading } from './SectionPrimitives';
import { SiteVisitForm } from './SiteVisitForm';

interface FeaturedProjectsProps {
  projects?: Project[];
  loading?: boolean;
  eyebrow?: string;
  title?: string;
  description?: string;
  showViewAll?: boolean;
  limit?: number;
}

export function FeaturedProjects({
  projects: externalProjects,
  loading: externalLoading,
  eyebrow = 'Approved Layouts & Developments',
  title = 'Featured Projects',
  description = 'Explore plotted residential layouts and developments verified for clear title deeds, black-top roads, and essential infrastructure.',
  showViewAll = true,
  limit,
}: FeaturedProjectsProps) {
  const [internalProjects, setInternalProjects] = useState<Project[]>([]);
  const [internalLoading, setInternalLoading] = useState(externalProjects === undefined);
  const [visitProject, setVisitProject] = useState<Project | null>(null);

  useEffect(() => {
    if (externalProjects !== undefined) {
      setInternalLoading(false);
      return;
    }

    let active = true;
    const load = () => {
      getPublishedProjects()
        .then((list) => {
          if (active) setInternalProjects(list);
        })
        .catch((err) => {
          console.error('[FeaturedProjects:load]', err);
        })
        .finally(() => {
          if (active) setInternalLoading(false);
        });
    };

    load();
    window.addEventListener(PROJECTS_UPDATED_EVENT, load);
    return () => {
      active = false;
      window.removeEventListener(PROJECTS_UPDATED_EVENT, load);
    };
  }, [externalProjects]);

  const list = externalProjects ?? internalProjects;
  const isLoading = externalLoading ?? internalLoading;
  const displayed = typeof limit === 'number' ? list.slice(0, limit) : list;

  if (!isLoading && displayed.length === 0) {
    return null;
  }

  const gridCols =
    displayed.length === 1
      ? 'grid-cols-1 max-w-2xl'
      : displayed.length === 2
        ? 'grid-cols-1 md:grid-cols-2'
        : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';

  return (
    <section className="full-width-section bg-white border-y border-[#E7E0D8] py-16 lg:py-20">
      <div className="page-container">
        <SectionHeading
          eyebrow={eyebrow}
          title={title}
          description={description}
          action={showViewAll ? { label: 'View all projects', to: '/projects' } : undefined}
        />

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {Array.from({ length: 2 }).map((_, idx) => (
              <div
                key={idx}
                className="h-[420px] rounded-2xl bg-[#FFF8F1] border border-[#E7E0D8] animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className={`grid ${gridCols} gap-6`}>
            {displayed.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onBookSiteVisit={setVisitProject}
              />
            ))}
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
              <h2 id="project-visit-modal-title" className="font-display text-xl font-medium text-[#0C2D6B]">
                Book Site Visit — {visitProject.name}
              </h2>
            </div>
            <div className="p-6">
              <SiteVisitForm project={visitProject} compact />
            </div>
          </>
        )}
      </Modal>
    </section>
  );
}
