'use client';

// ============================================================
// SKILLIZEE ARCADE — 3D Interactive Retro Arcade Lobby Dashboard
// Seamless Three.js 3D Arcade Arena with:
// - Physical 3D Cabinets in rich custom activity themes & colors
// - Multi-Wing Support (Wing 1: 01-04, Wing 2: 05-08, Wing 3: 09-12, Wing 4: 13)
// - Top Quick Wing Switchers + All 13 Games Catalog Modal
// - Central Question Bank & Management System for Teachers
// - Pre-Game Question Setup Modal (5 / 10 / 15 questions with Teacher Priority)
// - Floating Left & Right Navigation Arrows with Machine Counters
// - Direct 3D Click-to-Play interaction
// - Clean unified bottom dock bar with wing switchers & audio controls
// ============================================================

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Gamepad2,
  Maximize,
  Minimize,
  Volume2,
  VolumeX,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  LayoutGrid,
  BookOpen,
  ArrowLeft,
  Sparkles,
  Footprints,
  Eye,
} from 'lucide-react';
import {
  ArcadeLobbyScene,
  ARCADE_CABINET_DATA,
  MACHINES_PER_PAGE,
  buildPositionedCabinets,
  LobbyViewMode,
} from './ArcadeLobbyScene';
import { AllGamesCatalogModal } from './AllGamesCatalogModal';
import { QuestionBankModal } from './question-bank/QuestionBankModal';
import { GameQuestionSetupModal } from './question-bank/GameQuestionSetupModal';
import { SubjectSelectorPortal } from './SubjectSelectorPortal';
import { soundManager } from '@/utils/audio';
import { useRouter } from 'next/navigation';
import { GameSessionSetup } from '@/types/questionBank';
import {
  SubjectId,
  SUBJECTS,
  SST_RAW_CABINET_DATA,
  SCIENCE_RAW_CABINET_DATA,
} from '@/data/subjectCatalog';

export const ArcadeHubDashboard: React.FC<{ initialSubject?: SubjectId | null }> = ({
  initialSubject = null,
}) => {
  const router = useRouter();
  const [selectedSubject, setSelectedSubject] = useState<SubjectId | null>(initialSubject);
  const [activePage, setActivePage] = useState<number>(0);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMuted, setIsMuted] = useState(soundManager.getMuted());
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [comingSoonBanner, setComingSoonBanner] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<LobbyViewMode>('wing');
  const [walkedIn, setWalkedIn] = useState(false);

  // Question Management & Activity Setup Modals (Math)
  const [isQuestionBankOpen, setIsQuestionBankOpen] = useState<boolean>(false);
  const [setupActivityId, setSetupActivityId] = useState<string | null>(null);

  // Read ?subject= from URL on mount if initialSubject not passed
  useEffect(() => {
    if (initialSubject) return;
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const subj = params.get('subject');
      if (subj === 'math' || subj === 'sst' || subj === 'science') {
        setSelectedSubject(subj);
      }
    }
  }, [initialSubject]);

  const handleChooseSubject = useCallback((subj: SubjectId | null) => {
    setSelectedSubject(subj);
    setActivePage(0);
    setSelectedCategory('all');
    setComingSoonBanner(null);
    if (typeof window !== 'undefined') {
      const url = subj ? `/?subject=${subj}` : '/';
      window.history.replaceState(null, '', url);
    }
  }, []);

  const currentSubject: SubjectId = selectedSubject || 'math';

  const activeCabinets = useMemo(() => {
    if (currentSubject === 'sst') {
      return buildPositionedCabinets(SST_RAW_CABINET_DATA);
    }
    if (currentSubject === 'science') {
      return buildPositionedCabinets(SCIENCE_RAW_CABINET_DATA);
    }
    return ARCADE_CABINET_DATA;
  }, [currentSubject]);

  const totalPages = Math.ceil(activeCabinets.length / MACHINES_PER_PAGE);

  const wingLabels = useMemo(() => {
    const wings: { name: string; range: string; desc: string }[] = [];
    for (let i = 0; i < totalPages; i++) {
      const slice = activeCabinets.slice(i * MACHINES_PER_PAGE, (i + 1) * MACHINES_PER_PAGE);
      const firstNum = slice[0]?.number || '';
      const lastNum = slice[slice.length - 1]?.number || '';
      const range = firstNum === lastNum ? `#${firstNum}` : `#${firstNum} - #${lastNum}`;
      const desc = slice.map((c) => c.title).join(' • ');
      wings.push({ name: `WING ${i + 1}`, range, desc });
    }
    return wings;
  }, [activeCabinets, totalPages]);

  const goToNextPage = useCallback(() => {
    soundManager.playClick();
    setActivePage((prev) => {
      const next = Math.min(prev + 1, totalPages - 1);
      setSelectedCategory('all');
      return next;
    });
  }, [totalPages]);

  const goToPrevPage = useCallback(() => {
    soundManager.playClick();
    setActivePage((prev) => {
      const prevPage = Math.max(prev - 1, 0);
      setSelectedCategory('all');
      return prevPage;
    });
  }, []);

  // Keyboard Navigation: Left/Right arrow keys & Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isCatalogOpen || isQuestionBankOpen || setupActivityId) {
        if (e.key === 'Escape') {
          setIsCatalogOpen(false);
          setIsQuestionBankOpen(false);
          setSetupActivityId(null);
        }
        return;
      }
      if (viewMode === 'fp') return; // arrows walk in first-person mode
      if (e.key === 'ArrowRight') {
        goToNextPage();
      } else if (e.key === 'ArrowLeft') {
        goToPrevPage();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [goToNextPage, goToPrevPage, isCatalogOpen, isQuestionBankOpen, setupActivityId, viewMode]);

  // Fullscreen Listener
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      soundManager.stopBgm();
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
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

  const handleSelectCabinetIn3D = (cabId: string, wingIndex: number) => {
    setActivePage(wingIndex);
    const cab = activeCabinets.find((c) => c.id === cabId);
    if (cab) {
      setSelectedCategory(`#${cab.number}`);
    }
  };

  const handleOpenGameSetup = (activityId: string) => {
    const target = activeCabinets.find((c) => c.id === activityId);
    if (!target) return;

    if (target.status !== 'active' || target.route === '#') {
      soundManager.playClick();
      setComingSoonBanner(`${target.title} — Activity link not provided yet (Coming Soon)`);
      setTimeout(() => setComingSoonBanner(null), 3500);
      return;
    }

    if (currentSubject === 'sst' || currentSubject === 'science') {
      soundManager.playArcadeGameStart();
      setTimeout(() => {
        router.push(target.route);
      }, 180);
      return;
    }

    soundManager.playClick();
    setSetupActivityId(activityId);
  };

  const handleLaunchGameFromSetup = (sessionSetup: GameSessionSetup) => {
    const cab = activeCabinets.find((c) => c.id === sessionSetup.activityId);
    const targetRoute = cab ? cab.route : `/${sessionSetup.activityId}`;
    soundManager.playArcadeGameStart();
    setTimeout(() => {
      router.push(targetRoute);
    }, 200);
  };

  if (!selectedSubject) {
    return (
      <SubjectSelectorPortal
        onSelectSubject={(subj) => {
          handleChooseSubject(subj);
          setViewMode('fp');
          setWalkedIn(true);
        }}
      />
    );
  }

  const subjectInfo = SUBJECTS[currentSubject];

  return (
    <main
      className="relative w-screen h-screen overflow-hidden select-none text-slate-800 flex flex-col justify-between"
      style={{ backgroundColor: subjectInfo.roomBgHex }}
    >
      {/* ── 3D RETRO ARCADE ARENA WITH MULTI-WING SUPPORT ── */}
      <ArcadeLobbyScene
        activePage={activePage}
        selectedCategory={selectedCategory}
        cabinets={activeCabinets}
        subject={currentSubject}
        viewMode={viewMode}
        onSelectCabinet={(id) => {
          const target = activeCabinets.find((c) => c.id === id);
          if (target) {
            handleOpenGameSetup(target.id);
          } else {
            soundManager.playClick();
          }
        }}
      />

      {/* Fade in from the walk-in cutscene's white-out */}
      {walkedIn && (
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 z-[60] bg-white"
          style={{ animation: 'arcade-fade-out 0.8s ease-out forwards' }}
        />
      )}

      {/* First-person controls hint */}
      {viewMode === 'fp' && (
        <div className="pointer-events-none absolute bottom-24 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-2xl bg-slate-950/80 text-white text-[11px] font-black font-game uppercase tracking-wider whitespace-nowrap">
          <span className="text-amber-300">W A S D / ARROWS / PAD</span> walk • <span className="text-amber-300">DRAG</span>{' '}
          look around • <span className="text-amber-300">TAP</span> a cabinet to play
        </div>
      )}

      {/* Touch walk pad (touch-screen TVs have no keyboard): hold a button to walk */}
      {viewMode === 'fp' && (
        <div className="absolute left-4 sm:left-6 bottom-28 z-30 grid grid-cols-3 gap-1.5 select-none" style={{ touchAction: 'none' }}>
          {([
            ['w', 'Walk forward', <ChevronUp key="w" className="w-7 h-7" />, 'col-start-2'],
            ['a', 'Step left', <ChevronLeft key="a" className="w-7 h-7" />, 'col-start-1 row-start-2'],
            ['s', 'Walk back', <ChevronDown key="s" className="w-7 h-7" />, 'col-start-2 row-start-2'],
            ['d', 'Step right', <ChevronRight key="d" className="w-7 h-7" />, 'col-start-3 row-start-2'],
          ] as const).map(([key, label, icon, pos]) => {
            const send = (type: 'keydown' | 'keyup') => window.dispatchEvent(new KeyboardEvent(type, { key }));
            return (
              <button
                key={key}
                aria-label={label}
                onPointerDown={(e) => {
                  send('keydown');
                  e.currentTarget.setPointerCapture(e.pointerId); // keep walking if the finger slides off
                }}
                onPointerUp={() => send('keyup')}
                onPointerCancel={() => send('keyup')}
                onLostPointerCapture={() => send('keyup')}
                onContextMenu={(e) => e.preventDefault()}
                className={`${pos} w-16 h-16 rounded-2xl bg-white/90 active:bg-amber-300 border-3 border-slate-950 text-slate-950 shadow-[3px_3px_0px_0px_#0f172a] flex items-center justify-center cursor-pointer`}
              >
                {icon}
              </button>
            );
          })}
        </div>
      )}

      {/* Coming Soon Notification Toast */}
      {comingSoonBanner && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-2xl bg-slate-950 text-amber-300 border-2 border-amber-400 shadow-[4px_4px_0px_0px_#0f172a] text-xs font-black font-game uppercase tracking-wider flex items-center gap-2 animate-bounce">
          <Sparkles className="w-4 h-4" />
          <span>{comingSoonBanner}</span>
        </div>
      )}

      {/* ── TOP FLOATING ARCADE STATUS & ALL-GAMES LAUNCHER BAR ── */}
      <header className="relative z-30 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-3 flex flex-wrap items-center justify-between gap-2.5 pointer-events-auto">
        
        {/* Left: Back to Subjects + Subject Switcher Pills */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => {
              soundManager.playClick();
              handleChooseSubject(null);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-white/95 hover:bg-slate-100 border-2 border-slate-950 shadow-[3px_3px_0px_0px_#0f172a] text-xs font-black font-game uppercase tracking-wider text-slate-950 cursor-pointer transition"
            title="Back to Subject Selection"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>SUBJECTS</span>
          </button>

          <div className="flex items-center gap-1 p-1 rounded-2xl bg-white/95 border-2 border-slate-950 shadow-[3px_3px_0px_0px_#0f172a] backdrop-blur-md">
            {(['math', 'sst', 'science'] as SubjectId[]).map((sId) => {
              const info = SUBJECTS[sId];
              const isActive = currentSubject === sId;
              return (
                <button
                  key={sId}
                  onClick={() => {
                    soundManager.playClick();
                    handleChooseSubject(sId);
                  }}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-black font-game uppercase tracking-wider transition cursor-pointer flex items-center gap-1 ${
                    isActive
                      ? 'bg-slate-950 text-amber-300 shadow-sm'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span>{info.emoji}</span>
                  <span>{info.shortName}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Center: Wing Switcher Quick Pills */}
        <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-white/90 border-2 border-slate-950 shadow-[3px_3px_0px_0px_#0f172a] backdrop-blur-md">
          {wingLabels.map((wing, idx) => {
            const isActive = activePage === idx;
            return (
              <button
                key={wing.name}
                onClick={() => {
                  soundManager.playClick();
                  setActivePage(idx);
                  setSelectedCategory('all');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-black font-game uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-slate-950 text-amber-400 shadow-sm scale-[1.02]'
                    : 'text-slate-700 hover:bg-amber-100 hover:text-slate-950'
                }`}
                title={`${wing.name} (${wing.range}): ${wing.desc}`}
              >
                <span>{wing.name}</span>
                <span
                  className={`text-[9.5px] px-1.5 py-0.5 rounded-md font-bold ${
                    isActive ? 'bg-amber-400 text-slate-950' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {wing.range}
                </span>
              </button>
            );
          })}
        </div>

        {/* Right: QUESTION BANK (Math) & ALL GAMES GRID BUTTONS */}
        <div className="flex items-center gap-2">
          {currentSubject === 'math' && (
            <button
              onClick={() => {
                soundManager.playClick();
                setIsQuestionBankOpen(true);
              }}
              className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white hover:bg-slate-50 border-2 border-slate-950 text-slate-950 shadow-[3px_3px_0px_0px_#0f172a] hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[1px_1px_0px_0px_#0f172a] transition-all cursor-pointer font-black font-game text-xs uppercase tracking-wider group"
              title="Open Central Question Manager (Teacher Questions, Excel Import)"
            >
              <BookOpen className="w-4 h-4 text-blue-600 group-hover:scale-110 transition-transform" />
              <span>QUESTION BANK</span>
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            </button>
          )}

          {/* All Games Catalog */}
          <button
            onClick={() => {
              soundManager.playClick();
              setIsCatalogOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-amber-400 hover:bg-amber-300 border-2 border-slate-950 text-slate-950 shadow-[3px_3px_0px_0px_#0f172a] hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[1px_1px_0px_0px_#0f172a] transition-all cursor-pointer font-black font-game text-xs uppercase tracking-wider group"
            title={`Open Complete ${activeCabinets.length}-Game ${subjectInfo.name} Grid Catalog`}
          >
            <LayoutGrid className="w-4 h-4 group-hover:scale-110 transition-transform" />
            <span>ALL {activeCabinets.length} GAMES</span>
            <span className="px-1.5 py-0.5 rounded-md bg-slate-950 text-amber-300 text-[10px]">
              {activeCabinets.length}
            </span>
          </button>
        </div>

      </header>

      {/* ── FLOATING LEFT NAVIGATION ARROW (PREVIOUS WING) ── */}
      {activePage > 0 && (
        <button
          onClick={goToPrevPage}
          className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 z-20 group flex items-center gap-2.5 p-2 sm:p-3 rounded-2xl bg-white/95 hover:bg-white backdrop-blur-md border-3 border-slate-950 text-slate-900 shadow-[5px_5px_0px_0px_#0f172a] transition-all duration-200 transform hover:scale-105 hover:-translate-x-1 cursor-pointer"
          title={`Go to ${wingLabels[activePage - 1].name} (${wingLabels[activePage - 1].range})`}
        >
          <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center border-2 border-slate-950 shadow-sm group-hover:bg-amber-300 transition-colors">
            <ChevronLeft className="w-6 h-6 stroke-[3]" />
          </div>
          <div className="text-left hidden md:block pr-2">
            <div className="text-[9px] font-black font-game text-amber-800 uppercase tracking-widest leading-none">
              PREVIOUS WING
            </div>
            <div className="text-xs font-black font-bank uppercase tracking-wider text-slate-950 leading-tight mt-0.5">
              {wingLabels[activePage - 1].name}{' '}
              <span className="text-[10px] text-slate-600 font-game">
                ({wingLabels[activePage - 1].range})
              </span>
            </div>
          </div>
        </button>
      )}

      {/* ── FLOATING RIGHT NAVIGATION ARROW (NEXT WING) ── */}
      {activePage < totalPages - 1 && (
        <button
          onClick={goToNextPage}
          className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 z-20 group flex items-center gap-2.5 p-2 sm:p-3 rounded-2xl bg-white/95 hover:bg-white backdrop-blur-md border-3 border-slate-950 text-slate-900 shadow-[5px_5px_0px_0px_#0f172a] transition-all duration-200 transform hover:scale-105 hover:translate-x-1 cursor-pointer"
          title={`Go to ${wingLabels[activePage + 1].name} (${wingLabels[activePage + 1].range})`}
        >
          <div className="text-right hidden md:block pl-2">
            <div className="text-[9px] font-black font-game text-amber-800 uppercase tracking-widest leading-none">
              NEXT WING
            </div>
            <div className="text-xs font-black font-bank uppercase tracking-wider text-slate-950 leading-tight mt-0.5">
              {wingLabels[activePage + 1].name}{' '}
              <span className="text-[10px] text-slate-600 font-game">
                ({wingLabels[activePage + 1].range})
              </span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center border-2 border-slate-950 shadow-sm group-hover:bg-amber-300 transition-colors">
            <ChevronRight className="w-6 h-6 stroke-[3]" />
          </div>
        </button>
      )}

      {/* ── TOP OPEN VIEWPORT SPACER ── */}
      <div className="flex-1 pointer-events-none" />

      {/* ── UNIFIED BOTTOM NAVIGATION DOCK ── */}
      <footer className="relative z-30 w-full max-w-7xl mx-auto px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 border-t-3 border-slate-950 bg-white/95 backdrop-blur-md rounded-t-3xl text-xs font-game tracking-wider text-slate-700 shadow-[0_-8px_25px_rgba(0,0,0,0.12)] pointer-events-auto mb-1">
        
        {/* Left: Quick Launchers */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => {
              soundManager.playClick();
              setIsCatalogOpen(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950 text-amber-400 hover:bg-slate-800 border-2 border-slate-950 font-black text-xs uppercase tracking-wider transition cursor-pointer shadow-sm"
          >
            <LayoutGrid className="w-4 h-4" />
            <span>GRID</span>
          </button>

          {currentSubject === 'math' && (
            <button
              onClick={() => {
                soundManager.playClick();
                setIsQuestionBankOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 hover:bg-amber-300 border-2 border-slate-950 font-black text-xs uppercase tracking-wider transition cursor-pointer shadow-sm"
              title="Central Question Bank"
            >
              <BookOpen className="w-4 h-4" />
              <span>QUESTIONS</span>
            </button>
          )}
        </div>

        {/* Center: All Arcade Games with Full Titles & Proper Topics */}
        <div className="flex-1 flex items-center gap-1.5 bg-amber-50/90 p-1.5 rounded-2xl border-2 border-slate-950 shadow-inner overflow-x-auto scrollbar-thin min-w-0">
          
          {/* Wing Selector Tabs */}
          <div className="flex items-center gap-1 border-r-2 border-amber-300 pr-2 mr-1 shrink-0">
            {wingLabels.map((wing, pIdx) => (
              <button
                key={`dock-wing-${pIdx}`}
                onClick={() => {
                  soundManager.playClick();
                  setActivePage(pIdx);
                  setSelectedCategory('all');
                }}
                className={`px-2 py-1 rounded-lg text-[10px] font-black font-game uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap ${
                  activePage === pIdx
                    ? 'bg-slate-950 text-amber-400 shadow-sm'
                    : 'bg-white text-slate-600 hover:bg-white hover:text-slate-950 border border-slate-200'
                }`}
              >
                {wing.name}
              </button>
            ))}
          </div>

          {/* ALL Overview Button */}
          <button
            onClick={() => {
              soundManager.playClick();
              setSelectedCategory('all');
            }}
            className={`px-2.5 py-1.5 rounded-xl text-[10px] font-black font-game uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1 ${
              selectedCategory === 'all'
                ? 'bg-amber-500 text-slate-950 shadow-md font-extrabold border-2 border-slate-950'
                : 'bg-white text-slate-700 hover:bg-white hover:text-slate-950 border border-slate-300'
            }`}
          >
            <span>{subjectInfo.emoji}</span> ALL
          </button>

          {/* ALL Subject Arcade Games with Proper Names & Topics */}
          {activeCabinets.map((cab, idx) => {
            const isSelected = selectedCategory === `#${cab.number}`;
            const targetWing = Math.floor(idx / MACHINES_PER_PAGE);

            return (
              <button
                key={`${currentSubject}-${cab.id}`}
                onClick={() => {
                  if (isSelected && cab.status === 'active' && cab.route !== '#') {
                    handleOpenGameSetup(cab.id);
                  } else {
                    soundManager.playClick();
                    setActivePage(targetWing);
                    setSelectedCategory(`#${cab.number}`);
                  }
                }}
                title={cab.status === 'active' ? `Play ${cab.title} (${cab.topic})` : `${cab.title} (Coming Soon)`}
                className={`px-2.5 py-1.5 rounded-xl text-[10.5px] font-black font-game transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 border-2 ${
                  isSelected
                    ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 text-slate-950 border-slate-950 shadow-[2px_2px_0px_0px_#0f172a] scale-[1.02]'
                    : 'bg-white text-slate-800 border-slate-300 hover:bg-white hover:border-slate-950 hover:text-slate-950'
                }`}
              >
                {/* Cabinet Number Badge */}
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[9px] font-black ${
                    isSelected
                      ? 'bg-slate-950 text-amber-300'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  #{cab.number}
                </span>

                {/* Game Full Name */}
                <span className="font-extrabold uppercase tracking-tight">
                  {cab.title}
                </span>

                {/* Topic Pill */}
                <span
                  className={`px-2 py-0.5 rounded-full text-[8.5px] font-bold uppercase tracking-wider ${
                    isSelected
                      ? 'bg-slate-900/15 text-slate-950 border border-slate-900/20'
                      : 'bg-amber-100 text-amber-950 border border-amber-300'
                  }`}
                >
                  {cab.topic}
                </span>

                {/* Active Play Indicator */}
                {cab.status === 'active' && isSelected && (
                  <span className="text-[8.5px] font-black text-emerald-950 bg-emerald-300 px-1.5 py-0.5 rounded-md ml-0.5 animate-pulse">
                    {currentSubject === 'math' ? 'SETUP & PLAY →' : 'LAUNCH →'}
                  </span>
                )}
                {cab.status !== 'active' && isSelected && (
                  <span className="text-[8.5px] font-black text-purple-900 bg-purple-200 px-1.5 py-0.5 rounded-md ml-0.5">
                    COMING SOON
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Right: View Mode, Sound & Fullscreen Controls */}
        <div className="flex items-center gap-2">
          <div role="group" aria-label="Camera mode" className="flex items-center p-0.5 rounded-xl border-2 border-slate-950 bg-white shadow-[2px_2px_0px_0px_#0f172a]">
            {([
              ['fp', 'First-Person Walk', <Footprints key="fp" className="w-4 h-4" />],
              ['wing', 'Wing View', <Eye key="wing" className="w-4 h-4" />],
            ] as const).map(([mode, label, icon]) => (
              <button
                key={mode}
                onClick={() => {
                  soundManager.playClick();
                  setViewMode(mode);
                }}
                aria-pressed={viewMode === mode}
                title={label}
                className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-black font-game uppercase tracking-wider whitespace-nowrap transition cursor-pointer ${
                  viewMode === mode ? 'bg-slate-950 text-amber-300' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {icon}
                <span className="hidden xl:inline">{label}</span>
              </button>
            ))}
          </div>

          <button
            onClick={toggleSound}
            title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
            className="p-2 rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-950 text-slate-800 transition shadow-[2px_2px_0px_0px_#0f172a] cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-500" /> : <Volume2 className="w-4 h-4 text-amber-600" />}
          </button>

          <button
            onClick={toggleFullscreen}
            title="Toggle Fullscreen"
            className="p-2 rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-950 text-slate-800 transition shadow-[2px_2px_0px_0px_#0f172a] cursor-pointer"
          >
            {isFullscreen ? <Minimize className="w-4 h-4 text-purple-600" /> : <Maximize className="w-4 h-4 text-purple-600" />}
          </button>
        </div>

      </footer>

      {/* ── ALL GAMES CATALOG MODAL ── */}
      <AllGamesCatalogModal
        isOpen={isCatalogOpen}
        onClose={() => setIsCatalogOpen(false)}
        cabinets={activeCabinets}
        subject={currentSubject}
        onSelectCabinetIn3D={handleSelectCabinetIn3D}
        onOpenSetup={handleOpenGameSetup}
        onOpenQuestionBank={() => setIsQuestionBankOpen(true)}
      />

      {/* ── CENTRAL QUESTION BANK MODAL ── */}
      <QuestionBankModal
        isOpen={isQuestionBankOpen}
        onClose={() => setIsQuestionBankOpen(false)}
        onStartActivitySetup={(actId) => {
          setIsQuestionBankOpen(false);
          setSetupActivityId(actId);
        }}
      />

      {/* ── PRE-GAME QUESTION SETUP MODAL (5 / 10 / 15 QS WITH TEACHER PRIORITY) ── */}
      {setupActivityId && (
        <GameQuestionSetupModal
          isOpen={Boolean(setupActivityId)}
          activityId={setupActivityId}
          onClose={() => setSetupActivityId(null)}
          onLaunchGame={handleLaunchGameFromSetup}
          onOpenQuestionManager={() => {
            setSetupActivityId(null);
            setIsQuestionBankOpen(true);
          }}
        />
      )}

    </main>
  );
};
