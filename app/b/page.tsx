import type { Metadata } from "next";
import { Nav, StickyCta } from "@/components/ui/Nav";
import { Footer } from "@/components/ui/Footer";
import { Announcement, Credibility, Effectuation, EPlus, Hero, Mentor, Mindset, Podcasts, Problem, ProductReveal, Roadblock } from "@/components/sections/Top";
import { Endorsements, Journey, LogoStrip } from "@/components/sections/Authority";
import { Popups } from "@/components/ui/Popups";
import { Wall } from "@/components/sections/Wall";
import { Bonuses, Community, CurriculumSection, Experience, Faq, FinalClose, Pricing, Recognition, Stories, WhoFor } from "@/components/sections/Bottom";

/** Paid traffic lands here for the A/B test; keep it out of search so it can't compete with "/". */
export const metadata: Metadata = { robots: { index: false, follow: false }, alternates: { canonical: "/" } };

/**
 * Funnel B: same long-form VSL page as "/", but every Apply / Enroll CTA opens the
 * "Pay Now" popup (contact + pathway) which goes straight to online checkout,
 * instead of the Apply-then-WhatsApp flow of funnel A.
 */
export default function FunnelB() {
  return (
    <>
      <Announcement />
      <Nav />
      <main id="top">
        <Hero />
        <Credibility />
        <LogoStrip />
        <Wall />
        <Problem />
        <Roadblock />
        <Mindset />
        <Effectuation />
        <EPlus />
        <ProductReveal />
        <Mentor />
        <Podcasts />
        <Recognition />
        <Journey />
        <Endorsements />
        <Community />
        <Stories />
        <WhoFor />
        <CurriculumSection />
        <Experience />
        <Bonuses />
        <Pricing />
        <Faq />
        <FinalClose />
      </main>
      <Footer />
      <StickyCta />
      <Popups variant="B" />
    </>
  );
}
