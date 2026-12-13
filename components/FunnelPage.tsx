import { Nav, StickyCta } from "@/components/ui/Nav";
import { Footer } from "@/components/ui/Footer";
import { Announcement, Credibility, Effectuation, EPlus, Hero, Mentor, Mindset, Podcasts, Problem, ProductReveal, Roadblock } from "@/components/sections/Top";
import { Endorsements, Journey, LogoStrip } from "@/components/sections/Authority";
import { Popups } from "@/components/ui/Popups";
import { Wall } from "@/components/sections/Wall";
import { Community, CurriculumSection, Experience, Faq, FinalClose, Pricing, Recognition, Stories, WhoFor } from "@/components/sections/Bottom";

/**
 * The long-form GCE Batch 10 sales page. Funnel A ("/") and funnel B ("/b") render exactly the
 * same page; the only difference is the popup: A = Apply, B = Apply + pay Phase 1 by bank transfer.
 */
export function FunnelPage({ variant }: { variant: "A" | "B" }) {
  return (
    <>
      <Announcement />
      <Nav />
      <main id="top">
        <Hero />
        <Credibility />
        <LogoStrip />
        <Wall />
        <Journey />
        <Endorsements />
        <Problem />
        <Roadblock />
        <Mindset />
        <Effectuation />
        <EPlus />
        <ProductReveal />
        <Mentor />
        <Podcasts />
        <Recognition />
        <Community />
        <Stories />
        <WhoFor />
        <CurriculumSection />
        <Experience />
        <Pricing />
        <Faq />
        <FinalClose />
      </main>
      <Footer />
      <StickyCta />
      <Popups variant={variant} />
    </>
  );
}
