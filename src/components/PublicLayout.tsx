import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { EMPTY_WEBSITE_CONTENT, getPublicSiteContent } from '../services/publicSiteContent';
import { MAINTENANCE_UPDATED_EVENT } from '../services/maintenanceService';
import { PROJECTS_UPDATED_EVENT, getPublishedProjects } from '../services/projectService';
import type { Project, WebsiteContent } from '../types/realEstate';
import { EnquiryForm } from './EnquiryForm';
import { Footer } from './Footer';
import { Header } from './Header';
import { Modal } from './Modal';
import { SiteMaintenanceScreen } from './SiteMaintenanceScreen';
import { SocialSidebar } from './SocialSidebar';

export function PublicLayout() {
  const [content, setContent] = useState<WebsiteContent>(EMPTY_WEBSITE_CONTENT);
  const [publishedProjects, setPublishedProjects] = useState<Project[]>([]);
  const [quickEnquiryOpen, setQuickEnquiryOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const loadSiteContent = () => {
      getPublicSiteContent()
        .then((data) => {
          if (active) setContent(data);
        })
        .catch((err) => {
          console.error('[PublicLayout:siteContent]', err);
        });
    };

    const loadProjects = () => {
      getPublishedProjects()
        .then((list) => {
          if (active) setPublishedProjects(list);
        })
        .catch((err) => {
          console.error('[PublicLayout:projects]', err);
        });
    };

    loadSiteContent();
    loadProjects();
    window.addEventListener(PROJECTS_UPDATED_EVENT, loadProjects);
    window.addEventListener(MAINTENANCE_UPDATED_EVENT, loadSiteContent);

    return () => {
      active = false;
      window.removeEventListener(PROJECTS_UPDATED_EVENT, loadProjects);
      window.removeEventListener(MAINTENANCE_UPDATED_EVENT, loadSiteContent);
    };
  }, []);

  if (content.siteMaintenance?.activeMode === 'maintenance') {
    return <SiteMaintenanceScreen content={content} />;
  }

  return (
    <div className="min-h-screen w-full flex flex-col bg-[#FFF8F1] text-[#1F2937]">
      <Header
        publishedProjects={publishedProjects}
        contactPhone={content.contactPhone}
        onEnquireNow={() => setQuickEnquiryOpen(true)}
      />

      <main className="flex-1 w-full min-w-0">
        <Outlet />
      </main>

      <SocialSidebar contactPhone={content.contactPhone} />

      <Footer content={content} />

      <Modal
        open={quickEnquiryOpen}
        onClose={() => setQuickEnquiryOpen(false)}
        titleId="quick-enquiry-modal-title"
      >
        <div className="px-6 py-4 pr-14 border-b border-[#E7E0D8]">
          <p className="text-xs font-medium text-[#0F766E]">PRIME Advisory Desk</p>
          <h2 id="quick-enquiry-modal-title" className="font-display text-xl font-medium text-[#0C2D6B]">
            Enquire About Plots &amp; Projects
          </h2>
        </div>
        <div className="p-6">
          <EnquiryForm
            mode="general"
            source="header-enquiry"
            showCategorySelect
            onCancel={() => setQuickEnquiryOpen(false)}
          />
        </div>
      </Modal>
    </div>
  );
}
