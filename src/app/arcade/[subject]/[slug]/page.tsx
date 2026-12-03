'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  ExternalLink,
  RotateCw,
  Maximize,
  Minimize,
  Gamepad2,
  BookOpen,
} from 'lucide-react';
import { findExternalActivity, SUBJECTS, SubjectId } from '@/data/subjectCatalog';

export default function ExternalArcadeActivityPage() {
  const params = useParams<{ subject: string; slug: string }>();
  const subject = (params?.subject || 'sst') as SubjectId;
  const slug = params?.slug || '';

  const activity = findExternalActivity(subject, slug);
  const subjectInfo = SUBJECTS[subject] || SUBJECTS.sst;

  const [iframeKey, setIframeKey] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  if (!activity) {
    return (
      <main className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md bg-slate-900 border-3 border-amber-400 rounded-3xl p-8 shadow-2xl">
          <div className="text-5xl mb-4">🕹️</div>
          <h1 className="text-2xl font-black font-bank uppercase tracking-wider text-amber-300">
            Arcade Machine Not Found
          </h1>
          <p className="text-sm text-slate-300 font-game mt-2 mb-6">
            We could not find that activity cabinet. Return to the arcade hall to choose another game.
          </p>
          <Link
            href={`/?subject=${subject === 'science' ? 'science' : 'sst'}`}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-amber-400 text-slate-950 font-black font-game text-xs uppercase tracking-wider border-2 border-slate-950 hover:bg-amber-300 transition"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Arcade
          </Link>
        </div>
      </main>
    );
  }

  if (activity.status !== 'active' || !activity.externalUrl) {
    return (
      <main className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-lg bg-slate-900 border-4 border-amber-400 rounded-3xl p-8 shadow-2xl">
          <div className="text-5xl mb-3">{activity.logoEmoji || subjectInfo.emoji}</div>
          <div className="inline-block px-3 py-1 rounded-full bg-purple-600 text-white text-[10px] font-black font-game uppercase tracking-widest mb-3">
            CABINET #{activity.number} • COMING SOON
          </div>
          <h1 className="text-2xl font-black font-bank uppercase tracking-wider text-white">
            {activity.title}
          </h1>
          <p className="text-xs font-bold text-amber-300 font-game mt-2">{activity.subtitle}</p>
          {activity.chapters && activity.chapters.length > 0 && (
            <div className="mt-4 flex flex-wrap justify-center gap-1.5">
              {activity.chapters.map((ch) => (
                <span
                  key={ch}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-200"
                >
                  {ch}
                </span>
              ))}
            </div>
          )}
          <p className="text-xs text-slate-400 font-game mt-5 mb-6">
            The activity link for this machine has not been added yet.
          </p>
          <Link
            href={`/?subject=${subject}`}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-amber-400 text-slate-950 font-black font-game text-xs uppercase tracking-wider border-2 border-slate-950 hover:bg-amber-300 transition"
          >
            <ArrowLeft className="w-4 h-4" /> Return to {subjectInfo.shortName} Arcade
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="w-screen h-screen flex flex-col bg-slate-950 overflow-hidden select-none">
      {/* Slim Arcade Machine Bezel Header */}
      <header className="shrink-0 bg-slate-950 border-b-2 border-slate-800 px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2 text-white z-20">
        <div className="flex items-center gap-2 min-w-0">
          <Link
            href={`/?subject=${subject}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black font-game text-[11px] uppercase tracking-wider border border-slate-950 transition shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{subjectInfo.shortName} ARCADE</span>
          </Link>

          <Link
            href="/"
            className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold font-game text-[10px] uppercase tracking-wider border border-slate-700 transition shrink-0"
            title="Switch Subject"
          >
            <Gamepad2 className="w-3.5 h-3.5 text-amber-400" />
            <span>Subjects</span>
          </Link>

          <div className="flex items-center gap-2 min-w-0 pl-1">
            <span className="text-lg shrink-0">{activity.logoEmoji || subjectInfo.emoji}</span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black font-game px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 shrink-0">
                  #{activity.number}
                </span>
                <h1 className="text-xs sm:text-sm font-black font-bank uppercase tracking-wider text-white truncate">
                  {activity.title}
                </h1>
              </div>
              <p className="text-[10px] font-bold text-slate-400 font-game truncate hidden md:block">
                {activity.subtitle}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {activity.chapters && activity.chapters.length > 0 && (
            <div
              className="hidden lg:flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-900 border border-slate-800 text-[10px] font-bold text-slate-300"
              title={activity.chapters.join(' • ')}
            >
              <BookOpen className="w-3.5 h-3.5 text-sky-400" />
              <span>{activity.chapters.length} Chapters</span>
            </div>
          )}

          <button
            onClick={() => setIframeKey((k) => k + 1)}
            className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] font-bold font-game flex items-center gap-1 cursor-pointer transition"
            title="Reload Activity"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reload</span>
          </button>

          <button
            onClick={toggleFullscreen}
            className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer transition"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
          </button>

          <a
            href={activity.externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black font-game text-[11px] uppercase tracking-wider transition"
            title="Open Activity Directly in New Tab"
          >
            <span className="hidden sm:inline">Direct Link</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </header>

      {/* Embedded Live Activity Screen */}
      <div className="relative flex-1 w-full h-full bg-white">
        <iframe
          key={iframeKey}
          src={activity.externalUrl}
          title={activity.title}
          className="w-full h-full border-0"
          allow="autoplay; fullscreen; clipboard-read; clipboard-write; accelerometer; gyroscope"
          allowFullScreen
        />
      </div>
    </main>
  );
}
