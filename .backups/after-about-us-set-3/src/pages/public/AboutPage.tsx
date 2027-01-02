import { useEffect, useState } from 'react';
import { EMPTY_WEBSITE_CONTENT, getPublicSiteContent } from '../../services/publicSiteContent';
import { PROJECTS_UPDATED_EVENT, getPublishedProjects } from '../../services/projectService';
import type { Project, WebsiteContent } from '../../types/realEstate';
import { BuyerFaqSection } from '../../components/BuyerFaqSection';
import { FeaturedProjects } from '../../components/FeaturedProjects';
import { TrustIndicatorsSection } from '../../components/TrustIndicatorsSection';
import {
  AboutFinalCtaSection,
  AboutHeroSection,
  BusinessVerticalsSection,
  DueDiligenceSection,
  LeadershipAlternatingSection,
  OurApproachSection,
  StoryAndJourneySection,
  VisionMissionValuesSection,
  WhyChooseAboutSection,
} from '../../components/about/AboutSections';

export function AboutPage() {
  const [content, setContent] = useState<WebsiteContent>(EMPTY_WEBSITE_CONTENT);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(true);

  useEffect(() => {
    document.title = 'About Us — PRIME HOUSING & PROPERTIES';
  }, []);

  useEffect(() => {
    let active = true;
    getPublicSiteContent()
      .then((data) => {
        if (active) setContent(data);
      })
      .catch((err) => {
        console.error('[AboutPage:siteContent]', err);
      });

    const loadProjects = () => {
      getPublishedProjects()
        .then((list) => {
          if (active) setProjects(list);
        })
        .catch((err) => {
          console.error('[AboutPage:projects]', err);
        })
        .finally(() => {
          if (active) setProjectsLoading(false);
        });
    };

    loadProjects();
    window.addEventListener(PROJECTS_UPDATED_EVENT, loadProjects);

    return () => {
      active = false;
      window.removeEventListener(PROJECTS_UPDATED_EVENT, loadProjects);
    };
  }, []);

  return (
    <div className="ph-home-motion w-full min-w-0">
      {/* 1. About Us Split Hero with Fixed Orange Curved Divider */}
      <AboutHeroSection />

      {/* 2. Compact Trust Indicators Strip (reuses static 2013 + animated 700+ & 3 counters) */}
      <TrustIndicatorsSection />

      {/* 3 & 4. Our Story & Our Journey / Milestones */}
      <StoryAndJourneySection
        aboutIntro={content.aboutIntro}
        aboutBackground={content.aboutBackground}
      />

      {/* 5 & 6. Leadership — Alternating Founder & Co-Founder Profiles */}
      <LeadershipAlternatingSection />

      {/* 7 & 8. Vision, Mission & Core Values */}
      <VisionMissionValuesSection cmsValues={content.aboutValues} />

      {/* 9. Core Business Verticals */}
      <BusinessVerticalsSection cmsServices={content.aboutServices} />

      {/* 10. Our Approach (4-step informational process) */}
      <OurApproachSection />

      {/* 11. Our Plotted Developments (live admin-managed projects with split reveal) */}
      <FeaturedProjects
        projects={projects}
        loading={projectsLoading}
        eyebrow="Development Track Record"
        title="Our Plotted Developments"
        description="Explore our planned residential layouts and property development opportunities."
        enableScrollAnimations
        featuredSplit
      />

      {/* 12. Approvals & Title Due Diligence */}
      <DueDiligenceSection />

      {/* 13. Why Choose Prime Housing */}
      <WhyChooseAboutSection cmsWhyChoose={content.whyChooseUs} />

      {/* 14. Frequently Asked Questions */}
      <BuyerFaqSection enableScrollAnimations />

      {/* 15. Final CTA & Connect With Us */}
      <AboutFinalCtaSection />
    </div>
  );
}
