'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Gamepad2,
  ArrowRight,
  Compass,
  Atom,
  Calculator,
  Maximize,
  Minimize,
  Volume2,
  VolumeX,
  Store,
} from 'lucide-react';
import { SubjectId } from '@/data/subjectCatalog';
import { ArcadeExteriorScene3D, PlazaControl, WALK_SECONDS } from './ArcadeExteriorScene3D';
import { soundManager } from '@/utils/audio';

interface SubjectSelectorPortalProps {
  onSelectSubject: (subject: SubjectId) => void;
}

export const SubjectSelectorPortal: React.FC<SubjectSelectorPortalProps> = ({
  onSelectSubject,
}) => {
  // Hover lives in a ref read by the 3D scene each frame: no React re-render on mouse move.
  const ctrl = useRef<PlazaControl>({ hover: null, entering: null });
  const [entering, setEntering] = useState<SubjectId | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMuted, setIsMuted] = useState(soundManager.getMuted());
  const selectRef = useRef(onSelectSubject);

  useEffect(() => {
    selectRef.current = onSelectSubject;
  }, [onSelectSubject]);

  useEffect(() => {
    const handleFs = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFs);
    return () => document.removeEventListener('fullscreenchange', handleFs);
  }, []);

  const toggleFullscreen = () => {
    soundManager.playClick();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const toggleSound = () => {
    const muted = soundManager.toggleMute();
    setIsMuted(muted);
  };

  // Click on a shop or its card: lock input and start the walk-in cutscene.
  const enterShop = useCallback((id: SubjectId) => {
    if (ctrl.current.entering) return;
    soundManager.playArcadeGameStart();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      ctrl.current.entering = id;
      selectRef.current(id);
      return;
    }
    ctrl.current.hover = id;
    ctrl.current.entering = id;
    setEntering(id);
  }, []);

  const handleEntered = useCallback((id: SubjectId) => selectRef.current(id), []);

  const setHover = (id: SubjectId | null) => {
    if (!ctrl.current.entering) ctrl.current.hover = id;
  };

  const shops: {
    id: SubjectId;
    title: string;
    icon: React.ReactNode;
    accentBg: string;
    ctaClass: string;
  }[] = [
    {
      id: 'math',
      title: 'MATHEMATICS',
      icon: <Calculator className="w-5 h-5" />,
      accentBg: 'bg-amber-400 text-slate-950',
      ctaClass: 'bg-amber-400 hover:bg-amber-300 text-slate-950',
    },
    {
      id: 'sst',
      title: 'SST',
      icon: <Compass className="w-5 h-5" />,
      accentBg: 'bg-teal-500 text-white',
      ctaClass: 'bg-teal-500 hover:bg-teal-400 text-white',
    },
    {
      id: 'science',
      title: 'SCIENCE',
      icon: <Atom className="w-5 h-5" />,
      accentBg: 'bg-sky-500 text-white',
      ctaClass: 'bg-sky-500 hover:bg-sky-400 text-white',
    },
  ];

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#dbeafe] text-slate-950 flex flex-col justify-between p-3 sm:p-5 select-none">
      {/* ── FULLSCREEN LIGHT-THEME 3D GAMING SHOPS STREET ── */}
      <ArcadeExteriorScene3D ctrl={ctrl} onSelectSubject={enterShop} onEntered={handleEntered} />

      {/* White-out timed to the end of the walk-in, handing over to the arcade interior */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-40 bg-white transition-opacity duration-500"
        style={{ opacity: entering ? 1 : 0, transitionDelay: entering ? `${WALK_SECONDS - 0.45}s` : '0s' }}
      />

      {/* ── TOP LIGHT-THEME BAR ── */}
      <header className="relative z-20 max-w-7xl w-full mx-auto flex flex-wrap items-center justify-between gap-2.5 pointer-events-auto">
        <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-white/95 backdrop-blur-md border-2 border-slate-950 shadow-[3px_3px_0px_0px_#0f172a]">
          <div className="w-8 h-8 rounded-xl bg-amber-400 border-2 border-slate-950 text-slate-950 flex items-center justify-center">
            <Gamepad2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs sm:text-sm font-black font-bank uppercase tracking-wider leading-none text-slate-950">
              SKILLIZEE <span className="text-amber-600">ARCADE</span>
            </div>
            <div className="text-[9.5px] font-bold font-game text-slate-500 uppercase tracking-widest mt-0.5">
              Gaming Arcade Street
            </div>
          </div>
        </div>

        {/* Center Heading Pill */}
        <div className="hidden lg:flex items-center gap-2 px-5 py-2 rounded-2xl bg-white/95 backdrop-blur-md border-2 border-slate-950 shadow-[3px_3px_0px_0px_#0f172a]">
          <Store className="w-4 h-4 text-amber-600" />
          <span className="text-sm font-black font-bank uppercase tracking-wider text-slate-950">
            {entering ? 'WALKING IN…' : 'CHOOSE A SUBJECT SHOP TO ENTER'}
          </span>
        </div>

        {/* Right Controls: Sound + Fullscreen */}
        <div className="flex items-center gap-2">
          <button
            onClick={toggleSound}
            title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
            className="p-2.5 rounded-xl bg-white/95 hover:bg-slate-50 border-2 border-slate-950 text-slate-900 shadow-[3px_3px_0px_0px_#0f172a] transition cursor-pointer"
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-rose-500" />
            ) : (
              <Volume2 className="w-4 h-4 text-amber-600" />
            )}
          </button>

          <button
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/95 hover:bg-amber-50 border-2 border-slate-950 text-slate-950 text-xs font-black font-game uppercase tracking-wider shadow-[3px_3px_0px_0px_#0f172a] transition cursor-pointer"
          >
            {isFullscreen ? (
              <>
                <Minimize className="w-4 h-4 text-purple-600" />
                <span className="hidden sm:inline">EXIT FULL</span>
              </>
            ) : (
              <>
                <Maximize className="w-4 h-4 text-purple-600" />
                <span className="hidden sm:inline">FULLSCREEN</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* ── OPEN VIEWPORT SPACER SHOWCASING THE 3 GAMING SHOPS ── */}
      <div className="flex-1 pointer-events-none" />

      {/* ── SUBJECT SHOP ENTRY CARDS (SUBJECT NAME ONLY) ── */}
      <section
        className={`relative z-20 max-w-6xl w-full mx-auto grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-5 transition-all duration-500 ${
          entering ? 'opacity-0 translate-y-6 pointer-events-none' : 'pointer-events-auto'
        }`}
      >
        {shops.map((shop) => (
          // The button is a stationary hit box; only the inner card lifts, so hover can't oscillate at the edge.
          <button
            key={shop.id}
            onMouseEnter={() => setHover(shop.id)}
            onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(shop.id)}
            onBlur={() => setHover(null)}
            onClick={() => enterShop(shop.id)}
            disabled={!!entering}
            aria-label={`Enter the ${shop.title} shop`}
            className="group text-left rounded-2xl cursor-pointer focus:outline-none"
          >
            <div className="rounded-2xl bg-white/95 backdrop-blur-md border-3 border-slate-950 p-3.5 shadow-[4px_4px_0px_0px_#0f172a] transition-[transform,box-shadow] duration-200 group-hover:-translate-y-1.5 group-hover:shadow-[6px_6px_0px_0px_#0f172a] group-focus-visible:-translate-y-1.5 group-focus-visible:ring-4 group-focus-visible:ring-amber-400 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-11 h-11 rounded-xl border-2 border-slate-950 flex items-center justify-center shrink-0 ${shop.accentBg}`}
                >
                  {shop.icon}
                </div>
                <h2 className="text-lg font-black font-bank uppercase tracking-wider text-slate-950 leading-none truncate">
                  {shop.title}
                </h2>
              </div>
              <div
                className={`px-3.5 py-2 rounded-xl border-2 border-slate-950 font-black font-game text-[11px] uppercase tracking-wider flex items-center gap-1.5 shrink-0 shadow-[2px_2px_0px_0px_#0f172a] ${shop.ctaClass}`}
              >
                <span>ENTER</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </div>
          </button>
        ))}
      </section>
    </main>
  );
};
