'use client';

import { useState, useEffect, useCallback } from 'react';

interface Slide {
  title: string;
  subtitle: string;
  bullets: string[];
  color: string;
}

const SLIDES: Slide[] = [
  {
    title: 'Track Every Referral, Zero Leakage',
    subtitle: 'Real-time tracking that captures every opportunity',
    bullets: ['Automated referral attribution', 'Multi-tier partner support', 'Instant referral notifications'],
    color: '#0C5CAB', // Primary blue
  },
  {
    title: 'Automate Your Rebate Calculations',
    subtitle: 'Rule-based tiers that eliminate manual work',
    bullets: ['Customizable rebate tiers', 'Instant adjustments', 'Full audit trail'],
    color: '#10b981', // Success green
  },
  {
    title: 'Insights That Drive Growth',
    subtitle: 'Analytics that help you scale smarter',
    bullets: ['Performance dashboards', 'Trend analysis', 'Export-ready reports'],
    color: '#f59e0b', // Warning orange
  },
  {
    title: 'Built for Teams That Move Fast',
    subtitle: 'Collaboration tools that keep everyone aligned',
    bullets: ['Role-based access control', 'Team activity feed', 'Slack & email alerts'],
    color: '#8b5cf6', // Purple
  },
];

export function LoginHero() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isShuffling, setIsShuffling] = useState(false);
  const [direction, setDirection] = useState(1);

  const handleNext = useCallback(() => {
    if (isShuffling) return;
    setIsShuffling(true);
    setDirection(1);
    setTimeout(() => {
      setCurrentIndex((prev) => (prev + 1) % SLIDES.length);
      setIsShuffling(false);
    }, 400);
  }, [isShuffling]);

  const handlePrev = useCallback(() => {
    if (isShuffling) return;
    setIsShuffling(true);
    setDirection(-1);
    setTimeout(() => {
      setCurrentIndex((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
      setIsShuffling(false);
    }, 400);
  }, [isShuffling]);

  useEffect(() => {
    const interval = setInterval(handleNext, 6000);
    return () => clearInterval(interval);
  }, [handleNext]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#fbfaf8] flex flex-col items-center justify-center p-8 lg:p-12">
      {/* Background Effects (Subtle for light mode) */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <div
          className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full opacity-[0.03] animate-blob-drift"
          style={{ background: 'radial-gradient(circle, #0C5CAB 0%, transparent 70%)' }}
        />
        <div
          className="absolute bottom-[-10%] right-[-5%] w-[40%] h-[40%] rounded-full opacity-[0.03] animate-blob-drift"
          style={{ background: 'radial-gradient(circle, #10b981 0%, transparent 70%)', animationDelay: '-7s' }}
        />
      </div>

      {/* Grid Pattern */}
      <div
        className="absolute inset-0 z-10 opacity-[0.01]"
        style={{
          backgroundImage: `linear-gradient(#000 1px, transparent 1px), linear-gradient(90deg, #000 1px, transparent 1px)`,
          backgroundSize: '40px 40px',
        }}
      />

      {/* 3D Stacked Cards Container */}
      <div className="relative z-30 w-full max-w-sm h-[380px] perspective-[1200px]">
        {SLIDES.map((slide, index) => {
          let offset = (index - currentIndex + SLIDES.length) % SLIDES.length;
          
          const isTop = offset === 0;
          const isBeingShuffled = isTop && isShuffling;
          
          const zIndex = SLIDES.length - offset;
          const scale = 1 - offset * 0.04;
          const translateX = offset * 12; 
          const translateY = offset * -12; 
          const translateZ = offset * -30; 
          const opacity = 1 - offset * 0.15;

          return (
            <div
              key={index}
              className={`absolute inset-0 w-full h-full rounded-3xl border border-[#d2d2d7]/50 bg-white p-8 shadow-[0_8px_40px_rgba(0,0,0,0.04)] transition-all duration-500 ease-out flex flex-col justify-between
                ${isBeingShuffled ? (direction > 0 ? 'translate-x-[110%] rotate-[15deg] opacity-0' : 'translate-x-[-110%] rotate-[-15deg] opacity-0') : ''}
              `}
              style={{
                zIndex,
                transform: `translate3d(${translateX}px, ${translateY}px, ${translateZ}px) scale(${scale})`,
                opacity: opacity < 0 ? 0 : opacity,
                pointerEvents: isTop ? 'auto' : 'none',
                borderColor: isTop ? `${slide.color}33` : '#d2d2d733',
              }}
            >
              <div>
                <div className="flex items-center gap-2 mb-6">
                  <div 
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-base font-bold"
                    style={{ backgroundColor: `${slide.color}11`, color: slide.color }}
                  >
                    {index + 1}
                  </div>
                  <div className="h-px flex-1 bg-[#d2d2d7]/30" />
                </div>

                <h3 className="text-2xl font-bold text-[#1d1d1f] mb-3 leading-tight tracking-tight">
                  {slide.title}
                </h3>
                <p className="text-[#6e6e73] text-sm mb-6 leading-relaxed">
                  {slide.subtitle}
                </p>

                <ul className="space-y-3">
                  {slide.bullets.map((bullet, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm text-[#86868b]">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: slide.color }} />
                      {bullet}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-auto pt-6 flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-[0.15em] text-[#86868b] font-bold">
                  Zentrix Onboarding
                </span>
                <div className="flex gap-1">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="w-1 h-1 rounded-full bg-[#d2d2d7]" />
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Controls & Slider */}
      <div className="relative z-40 mt-12 w-full max-w-sm flex flex-col items-center gap-6">
        {/* Custom Slider */}
        <div className="relative w-full h-1 bg-[#d2d2d7]/40 rounded-full group cursor-pointer overflow-hidden">
          <div 
            className="absolute h-full bg-primary rounded-full transition-all duration-500 ease-out"
            style={{ width: `${((currentIndex + 1) / SLIDES.length) * 100}%` }}
          />
          <input 
            type="range"
            min="0"
            max={SLIDES.length - 1}
            value={currentIndex}
            onChange={(e) => {
              const nextVal = parseInt(e.target.value);
              if (nextVal !== currentIndex) {
                setDirection(nextVal > currentIndex ? 1 : -1);
                setCurrentIndex(nextVal);
              }
            }}
            className="absolute inset-0 w-full opacity-0 cursor-pointer h-4 -top-1.5"
          />
        </div>

        {/* Navigation Dots */}
        <div className="flex gap-2.5">
          {SLIDES.map((_, i) => (
            <button
              key={i}
              onClick={() => {
                setDirection(i > currentIndex ? 1 : -1);
                setCurrentIndex(i);
              }}
              className={`h-1.5 rounded-full transition-all duration-500 ${
                i === currentIndex ? 'bg-[#1d1d1f] w-8' : 'bg-[#d2d2d7] w-1.5 hover:bg-[#86868b]'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}