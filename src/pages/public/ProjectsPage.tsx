import { useEffect, useState } from 'react';
import { PROJECTS_UPDATED_EVENT, getPublishedProjects } from '../../services/projectService';
import type { Project } from '../../types/realEstate';
import { Modal } from '../../components/Modal';
import { ProjectCard } from '../../components/ProjectCard';
import { Breadcrumb, CtaBanner, Eyebrow } from '../../components/SectionPrimitives';
import { SiteVisitForm } from '../../components/SiteVisitForm';

export function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [visitProject, setVisitProject] = useState<Project | null>(null);

  useEffect(() => {
    document.title = 'Projects — PRIME HOUSING & PROPERTIES';
  }, []);

  useEffect(() => {
    let active = true;
    const load = () => {
      setLoading(true);
      getPublishedProjects()
        .then((list) => {
          if (active) {
            setProjects(list);
            setError('');
          }
        })
        .catch((err) => {
          if (active) {
            setError(err instanceof Error ? err.message : 'Unable to load published projects.');
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };

    load();
    window.addEventListener(PROJECTS_UPDATED_EVENT, load);
    return () => {
      active = false;
      window.removeEventListener(PROJECTS_UPDATED_EVENT, load);
    };
  }, []);

  return (
    <div className="w-full min-w-0">
      <section className="full-width-section bg-white border-b border-[#E7E0D8]">
        <div className="page-container py-10 lg:py-14">
          <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Projects' }]} />
          <div className="max-w-3xl">
            <Eyebrow>Approved Developments</Eyebrow>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-medium text-[#0C2D6B] tracking-tight">
              Plotted Layouts &amp; Residential Projects
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-[#4B5563] leading-relaxed">
              Explore DTCP/CMDA approved plotted communities and residential developments backed by clear legal title documentation and escorted site inspections.
            </p>
          </div>
        </div>
      </section>

      <section className="full-width-section py-12 lg:py-16">
        <div className="page-container">
          {error ? (
            <div className="p-8 bg-red-50 border border-red-200 rounded-xl text-center text-sm text-red-700">
              {error}
            </div>
          ) : loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {Array.from({ length: 2 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-[430px] rounded-2xl bg-white border border-[#E7E0D8] animate-pulse"
                />
              ))}
            </div>
          ) : projects.length === 0 ? (
            <div className="p-12 bg-white border border-[#E7E0D8] rounded-xl text-center max-w-xl mx-auto">
              <h2 className="font-display text-2xl font-medium text-[#0C2D6B] mb-2">
                No Published Projects Right Now
              </h2>
              <p className="text-sm text-[#4B5563]">
                New plotted developments are being verified and will appear here shortly.
              </p>
            </div>
          ) : (
            <div
              className={`grid gap-6 ${
                projects.length === 1
                  ? 'grid-cols-1 max-w-2xl'
                  : projects.length === 2
                    ? 'grid-cols-1 md:grid-cols-2'
                    : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
              }`}
            >
              {projects.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  onBookSiteVisit={setVisitProject}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <CtaBanner />

      <Modal
        open={Boolean(visitProject)}
        onClose={() => setVisitProject(null)}
        titleId="projects-page-visit-title"
      >
        {visitProject && (
          <>
            <div className="px-6 py-4 pr-14 border-b border-[#E7E0D8]">
              <p className="text-xs font-medium text-[#0F766E]">{visitProject.location}</p>
              <h2 id="projects-page-visit-title" className="font-display text-xl font-medium text-[#0C2D6B]">
                Book Site Visit — {visitProject.name}
              </h2>
            </div>
            <div className="p-6">
              <SiteVisitForm project={visitProject} compact />
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
