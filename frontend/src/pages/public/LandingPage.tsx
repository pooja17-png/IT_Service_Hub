import {
  BenefitsSection,
  CtaSection,
  FeaturesSection,
  HeroSection,
  LandingFooter,
  LandingNav,
  OverviewSection,
} from './landing';

/**
 * LandingPage — the public product introduction (Blueprint §S1, §18.3).
 *
 * The first screen users see before logging in. Its job is to build
 * confidence that this is a premium, trustworthy enterprise product. It is
 * composed entirely from small, focused section components in `./landing`,
 * which in turn reuse the Sprint-1 design system (tokens, Button, Logo,
 * ThemeToggle, motion variants) — no design-system changes, no duplicated UI.
 *
 * Structure: Nav → Hero → Features → Benefits → Product overview → CTA → Footer.
 * Sections reveal on scroll (Framer Motion), the page is fully responsive, and
 * all motion honors `prefers-reduced-motion` (globals.css).
 */
export function LandingPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <LandingNav />
      <main id="main" className="flex-1">
        <HeroSection />
        <FeaturesSection />
        <BenefitsSection />
        <OverviewSection />
        <CtaSection />
      </main>
      <LandingFooter />
    </div>
  );
}
