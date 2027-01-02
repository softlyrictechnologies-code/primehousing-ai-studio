import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { BRAND_NAME, OFFICIAL_LOGO_URL } from '../constants/brand';
import {
  getPublicMaintenanceStatus,
  subscribePublicMaintenanceStatus,
} from '../services/maintenanceService';
import { EMPTY_WEBSITE_CONTENT, getPublicSiteContent } from '../services/publicSiteContent';
import { PROJECTS_UPDATED_EVENT, getPublishedProjects } from '../services/projectService';
import type { Project, WebsiteContent } from '../types/realEstate';
import { EnquiryForm } from './EnquiryForm';
import { Footer } from './Footer';
import { Header } from './Header';
import { MaintenancePage } from './MaintenancePage';
import { Modal } from './Modal';
import { SocialSidebar } from './SocialSidebar';

export interface PublicLayoutOutletContext {
  onEnquireNow: () => void;
}

type PublicGateStatus = 'checking' | 'maintenance' | 'live' | 'error';

export function PublicLayout() {
  const [gateStatus, setGateStatus] = useState<PublicGateStatus>('checking');
  const [content, setContent] = useState<WebsiteContent>(EMPTY_WEBSITE_CONTENT);
  const [publishedProjects, setPublishedProjects] = useState<Project[]>([]);
  const [quickEnquiryOpen, setQuickEnquiryOpen] = useState(false);

  // Step 1: Verify maintenance mode status from Firestore BEFORE mounting any public page
  useEffect(() => {
    let active = true;
    let unsubscribe: () => void = () => {};

    getPublicMaintenanceStatus()
      .then((status) => {
        if (!active) return;
        setGateStatus(status.enabled ? 'maintenance' : 'live');
        unsubscribe = subscribePublicMaintenanceStatus(
          (nextStatus) => {
            if (!active) return;
            setGateStatus(nextStatus.enabled ? 'maintenance' : 'live');
          },
          () => {
            // Keep existing verified state unless initial check failed
          }
        );
      })
      .catch((err) => {
        console.error('[PublicLayout:maintenanceGate]', err);
        if (active) {
          setGateStatus('error');
        }
      });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Step 2: Load public catalog & site content ONLY after verifying the site is live
  useEffect(() => {
    if (gateStatus !== 'live') return;

    let active = true;
    getPublicSiteContent()
      .then((data) => {
        if (active) setContent(data);
      })
      .catch((err) => {
        console.error('[PublicLayout:siteContent]', err);
      });

    const loadProjects = () => {
      getPublishedProjects()
        .then((list) => {
          if (active) setPublishedProjects(list);
        })
        .catch((err) => {
          console.error('[PublicLayout:projects]', err);
        });
    };

    loadProjects();
    window.addEventListener(PROJECTS_UPDATED_EVENT, loadProjects);

    return () => {
      active = false;
      window.removeEventListener(PROJECTS_UPDATED_EVENT, loadProjects);
    };
  }, [gateStatus]);

  if (gateStatus === 'checking') {
    return (
      <div
        role="status"
        aria-label="Loading website"
        className="min-h-screen w-full bg-white flex items-center justify-center px-6"
      >
        <div
          aria-hidden="true"
          className="w-7 h-7 rounded-full border-2 border-[#E5E7EB] border-t-[#0C2D6B] animate-spin"
        />
      </div>
    );
  }

  if (gateStatus === 'maintenance') {
    return <MaintenancePage />;
  }

  if (gateStatus === 'error') {
    return (
      <main className="min-h-screen w-full bg-white flex flex-col items-center justify-center px-6 py-12 text-center">
        <div className="w-full max-w-md mx-auto flex flex-col items-center">
          <img
            src={OFFICIAL_LOGO_URL}
            alt={BRAND_NAME}
            referrerPolicy="no-referrer"
            className="h-14 sm:h-16 w-auto object-contain mb-8"
          />
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#0C2D6B] text-balance">
            Temporarily unavailable
          </h1>
          <p className="mt-3 text-base text-[#374151] leading-relaxed">
            We are unable to verify website availability right now.
          </p>
          <p className="mt-2 text-sm text-[#6B7280]">
            Please check back later.
          </p>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen w-full flex flex-col bg-[#FFF8F1] text-[#1F2937]">
      <Header
        publishedProjects={publishedProjects}
        contactPhone={content.contactPhone}
        onEnquireNow={() => setQuickEnquiryOpen(true)}
      />

      <main className="flex-1 w-full min-w-0">
        <Outlet context={{ onEnquireNow: () => setQuickEnquiryOpen(true) } satisfies PublicLayoutOutletContext} />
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
