/**
 * HeroBackground — the layered, premium ambient backdrop for the landing hero
 * (Blueprint §18.3 "cinematic hero, soft gradient mesh, abstract geometry,
 * layered depth"). Purely decorative and non-interactive: it sits behind the
 * hero content, is `aria-hidden`, and all motion is slow and honors
 * `prefers-reduced-motion` (handled globally in globals.css).
 *
 * Composition, back-to-front:
 *   1. Base mesh tint (.bg-hero-glow) — luminous top glow.
 *   2. Faint geometric grid (.bg-grid) — abstract enterprise texture, masked.
 *   3. Slow-drifting aurora blobs — soft brand/accent light.
 *   4. Very subtle floating particles.
 *   5. Blur/soften layer + fade-to-canvas at the bottom for readability.
 */

// Deterministic particle field (no Math.random → stable across renders/SSR).
const PARTICLES = [
  { left: '12%', top: '30%', size: 6, delay: '0s' },
  { left: '24%', top: '62%', size: 4, delay: '3s' },
  { left: '40%', top: '20%', size: 5, delay: '6s' },
  { left: '58%', top: '52%', size: 4, delay: '2s' },
  { left: '72%', top: '28%', size: 6, delay: '5s' },
  { left: '86%', top: '58%', size: 5, delay: '8s' },
  { left: '50%', top: '74%', size: 4, delay: '4s' },
] as const;

export function HeroBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden>
      {/* 1. Luminous glow + 2. geometric grid */}
      <div className="bg-hero-glow absolute inset-0" />
      <div className="bg-grid absolute inset-0" />

      {/* 3. Aurora blobs — soft, slow, layered depth */}
      <div className="aurora-blob left-[-8%] top-[-6%] size-[38rem] bg-brand-500/40" />
      <div
        className="aurora-blob right-[-10%] top-[4%] size-[32rem] bg-accent-500/35"
        style={{ animationDelay: '-8s' }}
      />
      <div
        className="aurora-blob bottom-[-14%] left-1/3 size-[34rem] bg-brand-400/30"
        style={{ animationDelay: '-14s' }}
      />

      {/* 4. Subtle floating particles */}
      {PARTICLES.map((p, i) => (
        <span
          key={i}
          className="particle"
          style={{
            left: p.left,
            top: p.top,
            width: p.size,
            height: p.size,
            animationDelay: p.delay,
          }}
        />
      ))}

      {/* 5. Fade the whole field into the canvas at the bottom edge. */}
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-canvas" />
    </div>
  );
}
