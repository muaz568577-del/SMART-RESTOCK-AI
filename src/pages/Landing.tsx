import { useEffect, useRef, useState } from 'react';
import { SmoothScrollProvider } from '../landing/context/SmoothScrollProvider';
import { SpaceScrollCanvas } from '../landing/components/SpaceScrollCanvas';
import { NavBar } from '../landing/components/NavBar';
import { MenuOverlay } from '../landing/components/MenuOverlay';
import { LoadingIntro } from '../landing/components/LoadingIntro';
import {
  HeroSection,
  ManifestoSection,
  SolutionsSection,
  ServicesSection,
  ShowcaseSection,
  WorkSection,
} from '../landing/components/Sections';
import { ContactCTA } from '../landing/components/ContactCTA';
import { Footer } from '../landing/components/Footer';
import { BusinessModelSection } from '../landing/components/BusinessModelSection';

/** Marketing landing page (from the demandiq-website repo). */
export default function Landing() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    document.title = 'Smart Restock AI — Demand forecast';
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  return (
    <SmoothScrollProvider>
      <div className="lnd relative min-h-screen bg-[#06070c] text-[#f5f6fa]">
        <LoadingIntro ready={canvasReady} />

        {/* Fixed scroll-driven frame sequence canvas */}
        <SpaceScrollCanvas onReady={() => setCanvasReady(true)} />

        {/* Fixed minimal navigation and accessible overlay */}
        <NavBar
          menuOpen={menuOpen}
          onToggleMenu={() => setMenuOpen((prev) => !prev)}
          menuButtonRef={menuButtonRef}
        />
        <MenuOverlay
          open={menuOpen}
          onClose={() => setMenuOpen(false)}
          returnFocusRef={menuButtonRef}
        />

        {/* Scroll-driven sections */}
        <main id="main-content" className="relative z-10">
          <HeroSection />
          <ManifestoSection />
          <SolutionsSection />
          <ServicesSection />
          <BusinessModelSection />
          <ShowcaseSection />
          <WorkSection />
          <ContactCTA />
        </main>

        <Footer />
      </div>
    </SmoothScrollProvider>
  );
}
