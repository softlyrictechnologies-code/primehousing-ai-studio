import { useState } from 'react';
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
  projects = [],
  loading = false,
  eyebrow = 'Plotted Developments',
  title = 'Featured Approved Projects',
  description = 'Explore DTCP and RERA approved gated layouts featuring blacktop roads, drinking water, street lights, and clear titles.',
  showViewAll = true,
  limit,
}: FeaturedProjectsProps) {
  const [visitProject, setVisitProject] = useState<Project | null>(null);
  const visibleProjects = limit ? projects.slice(0, limit) : projects;

  if (!loading && visibleProjects.length === 0) {
    return null;
  }

  return (
    <section className="full-width-section bg-white border-y border-[#E7E0D8] py-16 lg:py-20">
      <div className="page-container">
        <SectionHeading
          eyebrow={eyebrow}
          title={title}
          description={description}
          action={showViewAll ? { label: 'View all projects', to: '/projects' } : undefined}
        />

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
          <div
            className={`grid grid-cols-1 md:grid-cols-2 ${
              visibleProjects.length === 1 ? 'lg:grid-cols-2 max-w-4xl' : 'lg:grid-cols-3'
            } gap-6`}
          >
            {visibleProjects.map((project) => (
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
