'use client';

import { useState, useEffect, useCallback } from 'react';

interface Slide {
  title: string;
  subtitle: string;
  bullets: string[];
}

const SLIDES: Slide[] = [
  {
    title: 'Track Every Referral, Zero Leakage',
    subtitle: 'Real-time tracking that captures every opportunity',
    bullets: ['Automated referral attribution', 'Multi-tier partner support', 'Instant referral notifications'],
  },
  {
    title: 'Automate Your Rebate Calculations',
    subtitle: 'Rule-based tiers that eliminate manual work',
    bullets: ['Customizable rebate tiers', 'Instant adjustments', 'Full audit trail'],
  },
  {
    title: 'Insights That Drive Growth',
    subtitle: 'Analytics that help you scale smarter',
    bullets: ['Performance dashboards', 'Trend analysis', 'Export-ready reports'],
  },
  {
    title: 'Built for Teams That Move Fast',
    subtitle: 'Collaboration tools that keep everyone aligned',
    bullets: ['Role-based access control', 'Team activity feed', 'Slack & email alerts'],
  },
];

function useSlideCycle(autoAdvanceMs = 5000) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const next = useCallback(() => {
    setIsTransitioning(true);
    setTimeout(() => {
      setCurrentIndex((i) => (i + 1) % SLIDES.length);
      setIsTransitioning(false);
    }, 300);
  }, []);

  const prev = useCallback(() => {
    setIsTransitioning(true);
    setTimeout(() => {
      setCurrentIndex((i) => (i - 1 + SLIDES.length) % SLIDES.length);
      setIsTransitioning(false);
    }, 300);
  }, []);

  useEffect(() => {
    const interval = setInterval(next, autoAdvanceMs);
    return () => clearInterval(interval);
  }, [next, autoAdvanceMs]);

  return { currentIndex, isTransitioning, next, prev };
}

export function LoginHero() {
  const { currentIndex, isTransitioning, next } = useSlideCycle(5000);
  const slide = SLIDES[currentIndex];

  return (
    <div className="relative w-full h-full overflow-hidden bg-surface">
      {/* Layer 0: Background gradient blobs */}
      <div className="absolute inset-0 z-0">
        <div
          className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] rounded-full opacity-10 animate-blob-drift"
          style={{
            background: 'radial-gradient(circle, rgba(12,92,171,0.4) 0%, transparent 70%)',
          }}
        />
        <div
          className="absolute bottom-[-10%] right-[-5%] w-[50%] h-[50%] rounded-full opacity-10 animate-blob-drift"
          style={{
            background: 'radial-gradient(circle, rgba(16,185,129,0.3) 0%, transparent 70%)',
            animationDelay: '-7s',
          }}
        />
        <div
          className="absolute top-[40%] left-[20%] w-[40%] h-[40%] rounded-full opacity-5 animate-blob-drift"
          style={{
            background: 'radial-gradient(circle, rgba(245,158,11,0.4) 0%, transparent 70%)',
            animationDelay: '-14s',
          }}
        />
      </div>

      {/* Layer 1: Subtle grid pattern */}
      <div
        className="absolute inset-0 z-10 opacity-[0.03] animate-grid-fade"
        style={{
          backgroundImage: `
            linear-gradient(rgba(250,250,250,0.1) 1px, transparent 1px),
            linear-gradient(90deg, rgba(250,250,250,0.1) 1px, transparent 1px)
          `,
          backgroundSize: '40px 40px',
        }}
      />

      {/* Layer 2: Floating decorative shapes */}
      <div className="absolute inset-0 z-20 pointer-events-none">
        {/* Circle top-right */}
        <div
          className="absolute top-[15%] right-[15%] w-32 h-32 rounded-full border border-primary/10 animate-float-slow"
          style={{ animationDelay: '0s' }}
        />
        {/* Square mid-left */}
        <div
          className="absolute top-[35%] left-[8%] w-20 h-20 rounded-lg border border-success/10 rotate-45 animate-float-medium"
          style={{ animationDelay: '-2s' }}
        />
        {/* Small circle bottom */}
        <div
          className="absolute bottom-[25%] right-[25%] w-16 h-16 rounded-full bg-warning/5 animate-float-fast"
          style={{ animationDelay: '-1s' }}
        />
        {/* Ring */}
        <div
          className="absolute top-[60%] left-[15%] w-24 h-24 rounded-full border border-primary/5 animate-float-slow"
          style={{ animationDelay: '-4s' }}
        />
        {/* Dot cluster */}
        <div className="absolute top-[20%] left-[30%] flex gap-2 animate-float-medium">
          <div className="w-2 h-2 rounded-full bg-primary/20" />
          <div className="w-2 h-2 rounded-full bg-success/20" />
          <div className="w-2 h-2 rounded-full bg-warning/20" />
        </div>
      </div>

      {/* Layer 3: Content area */}
      <div className="relative z-30 flex flex-col justify-center h-full px-12 lg:px-16 max-w-xl">
        {/* Slide content */}
        <div
          className={`transition-all duration-300 ${
            isTransitioning ? 'opacity-0 translate-x-[-24px]' : 'opacity-100 translate-x-0'
          }`}
        >
          {/* Slide number indicator */}
          <div className="text-xs font-medium text-text-subtle mb-4 tracking-widest uppercase">
            {String(currentIndex + 1).padStart(2, '0')} / {String(SLIDES.length).padStart(2, '0')}
          </div>

          {/* Title */}
          <h2 className="text-3xl lg:text-4xl font-bold text-text leading-tight mb-3">
            {slide.title}
          </h2>

          {/* Subtitle */}
          <p className="text-base text-text-muted mb-6">{slide.subtitle}</p>

          {/* Bullets */}
          <ul className="space-y-3">
            {slide.bullets.map((bullet, i) => (
              <li key={i} className="flex items-center gap-3 text-sm text-text-muted">
                <span className="w-1.5 h-1.5 rounded-full bg-primary flex-shrink-0" />
                {bullet}
              </li>
            ))}
          </ul>
        </div>

        {/* Dot indicators */}
        <div className="flex items-center gap-2 mt-10">
          {SLIDES.map((_, i) => (
            <button
              key={i}
              onClick={() => next()}
              className={`w-2 h-2 rounded-full transition-all duration-300 ${
                i === currentIndex
                  ? 'bg-primary w-6 animate-dot-pulse'
                  : 'bg-text-subtle/40 hover:bg-text-subtle/60'
              }`}
              aria-label={`Go to slide ${i + 1}`}
            />
          ))}
        </div>

        {/* Bottom tagline */}
        <div className="absolute bottom-8 left-12 lg:left-16">
          <p className="text-xs text-text-subtle">
            Zentrix CRM — Cloud-based referral & rebate management
          </p>
        </div>
      </div>
    </div>
  );
}