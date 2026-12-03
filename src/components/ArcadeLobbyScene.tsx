'use client';

// ============================================================
// SKILLIZEE RETRO ARCADE LOBBY — 3D Three.js Immersive Environment
// Full-window 3D Arcade Arena with:
// - Physical 3D Arcade Cabinets in Bright, Vibrant Activity Colors
// - Well-Spaced, Compact Overhead Name & Topic Floating Cards
// - Clear, Simple Font Marquees with High Visibility
// - Polished Honey-Wood & Neon Reflective Flooring
// - Themed Dynamic Spotlights focused on each machine
// - Smooth Parallax Camera Rig with Responsive Layout & Interactive Selection
// ============================================================

import React, { useRef, useState, useEffect, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ArcadeCabinet3D, ArcadeCabinetConfig } from './ArcadeCabinet3D';
import { SubjectId, SUBJECTS, RawCabinetEntry } from '@/data/subjectCatalog';

export const PAGE_SPACING = 13.6;
export const MACHINES_PER_PAGE = 4;

export function buildPositionedCabinets(rawList: RawCabinetEntry[]): ArcadeCabinetConfig[] {
  const offsets = [-4.6, -1.55, 1.55, 4.6];
  const rotations: [number, number, number][] = [
    [0, 0.22, 0],
    [0, 0.07, 0],
    [0, -0.07, 0],
    [0, -0.22, 0],
  ];
  const zOffsets = [-0.1, 0.15, 0.15, -0.1];

  return rawList.map((cab, idx) => {
    const pageIndex = Math.floor(idx / MACHINES_PER_PAGE);
    const slot = idx % MACHINES_PER_PAGE;
    return {
      ...cab,
      position: [pageIndex * PAGE_SPACING + offsets[slot], 0, zOffsets[slot]] as [number, number, number],
      rotation: rotations[slot],
    };
  });
}

export const RAW_ARCADE_CABINET_DATA: Omit<ArcadeCabinetConfig, 'position' | 'rotation'>[] = [
  // ── WING 1 (MACHINES #01 - #04) ──
  {
    id: 'math-escape-vault',
    number: '01',
    title: 'MATH ESCAPE VAULT',
    subtitle: 'Grade 6 Mental Math Heist',
    topic: 'Place Value & Decimals',
    grade: 'Grade 6',
    category: 'Heist & Escape',
    status: 'active',
    image: '/images/math-vault-card.jpg',
    route: '/math-vault',
    theme: {
      cabinetColor: '#1d4ed8',
      secondaryColor: '#3b82f6',
      tMoldingColor: '#fbbf24',
      tMoldingEmissive: '#f59e0b',
      marqueeBg: '#f59e0b',
      marqueeTextColor: '#ffffff',
      marqueeGlow: '#fbbf24',
      screenBezelColor: '#1e40af',
      screenGlowColor: '#fbbf24',
      deckColor: '#d97706',
      joystickBallColor: '#ef4444',
      joystickBallEmissive: '#dc2626',
      buttonColors: ['#fbbf24', '#38bdf8', '#3b82f6', '#f59e0b'],
      coinDoorColor: '#b45309',
      sideArtAccent: '#fbbf24',
      floorGlowColor: '#f59e0b',
      topicBadgeBg: '#fef3c7',
      topicBadgeText: '#92400e',
      cardBorderColor: '#f59e0b',
    },
  },
  {
    id: 'number-railway',
    number: '02',
    title: 'THE GREAT NUMBER RAILWAY',
    subtitle: 'Place Value & Operations',
    topic: 'Operations & Rounding',
    grade: 'Grade 6',
    category: 'Adventure & Strategy',
    status: 'active',
    image: '/images/number-railway-card.jpg',
    route: '/number-railway',
    theme: {
      cabinetColor: '#0284c7',
      secondaryColor: '#0ea5e9',
      tMoldingColor: '#38bdf8',
      tMoldingEmissive: '#0284c7',
      marqueeBg: '#0284c7',
      marqueeTextColor: '#ffffff',
      marqueeGlow: '#38bdf8',
      screenBezelColor: '#0369a1',
      screenGlowColor: '#38bdf8',
      deckColor: '#c2410c',
      joystickBallColor: '#38bdf8',
      joystickBallEmissive: '#0284c7',
      buttonColors: ['#38bdf8', '#2dd4bf', '#fbbf24', '#f43f5e'],
      coinDoorColor: '#0284c7',
      sideArtAccent: '#ffffff',
      floorGlowColor: '#38bdf8',
      topicBadgeBg: '#e0f2fe',
      topicBadgeText: '#0369a1',
      cardBorderColor: '#38bdf8',
    },
  },
  {
    id: 'carnival-of-chance',
    number: '03',
    title: 'CARNIVAL OF CHANCE',
    subtitle: 'Probability Arena',
    topic: 'Probability',
    grade: 'Grade 6',
    category: 'Theme Park & Chance',
    status: 'active',
    image: '/images/carnival-card.jpg',
    route: '/carnival-of-chance',
    theme: {
      cabinetColor: '#dc2626',
      secondaryColor: '#ef4444',
      tMoldingColor: '#fbbf24',
      tMoldingEmissive: '#f59e0b',
      marqueeBg: '#ef4444',
      marqueeTextColor: '#ffffff',
      marqueeGlow: '#fbbf24',
      screenBezelColor: '#b91c1c',
      screenGlowColor: '#fbbf24',
      deckColor: '#b91c1c',
      joystickBallColor: '#fbbf24',
      joystickBallEmissive: '#f59e0b',
      buttonColors: ['#fbbf24', '#e11d48', '#34d399', '#38bdf8'],
      coinDoorColor: '#d97706',
      sideArtAccent: '#fbbf24',
      floorGlowColor: '#ef4444',
      topicBadgeBg: '#fee2e2',
      topicBadgeText: '#991b1b',
      cardBorderColor: '#ef4444',
    },
  },
  {
    id: 'blueprint-blitz',
    number: '04',
    title: 'BLUEPRINT BLITZ',
    subtitle: 'Build It • Measure It • Beat the Clock',
    topic: 'Shapes, Area & Volume',
    grade: 'Grade 6',
    category: '3D Construction',
    status: 'active',
    image: '/images/blueprint-blitz-card.jpg',
    route: '/blueprint-blitz',
    theme: {
      cabinetColor: '#0369a1',
      secondaryColor: '#0284c7',
      tMoldingColor: '#f59e0b',
      tMoldingEmissive: '#d97706',
      marqueeBg: '#0284c7',
      marqueeTextColor: '#ffffff',
      marqueeGlow: '#38bdf8',
      screenBezelColor: '#0c4a6e',
      screenGlowColor: '#38bdf8',
      deckColor: '#b45309',
      joystickBallColor: '#f59e0b',
      joystickBallEmissive: '#d97706',
      buttonColors: ['#f59e0b', '#38bdf8', '#10b981', '#ef4444'],
      coinDoorColor: '#0369a1',
      sideArtAccent: '#facc15',
      floorGlowColor: '#0284c7',
      topicBadgeBg: '#e0f2fe',
      topicBadgeText: '#0369a1',
      cardBorderColor: '#0284c7',
    },
  },

  // ── WING 2 (MACHINES #05 - #08: COMING SOON SLOTS) ──
  {
    id: 'equation-mission-control',
    number: '05',
    title: 'EQUATION MISSION CONTROL',
    subtitle: 'Expressions • Formulae • 3D Space Launch',
    topic: 'Expressions & Equations',
    grade: 'Grade 6',
    category: '3D Aerospace Launch',
    status: 'active',
    image: '/images/equation-mission-control-card.jpg',
    route: '/equation-mission-control',
    theme: {
      cabinetColor: '#1e3a8a',
      secondaryColor: '#2563eb',
      tMoldingColor: '#f59e0b',
      tMoldingEmissive: '#d97706',
      marqueeBg: '#1e3a8a',
      marqueeTextColor: '#ffffff',
      marqueeGlow: '#60a5fa',
      screenBezelColor: '#0f172a',
      screenGlowColor: '#38bdf8',
      deckColor: '#1d4ed8',
      joystickBallColor: '#f59e0b',
      joystickBallEmissive: '#d97706',
      buttonColors: ['#f59e0b', '#ef4444', '#3b82f6', '#10b981'],
      coinDoorColor: '#1e3a8a',
      sideArtAccent: '#fde047',
      floorGlowColor: '#3b82f6',
      topicBadgeBg: '#dbeafe',
      topicBadgeText: '#1e40af',
      cardBorderColor: '#2563eb',
    },
  },
  {
    id: 'pattern-racers',
    number: '06',
    title: 'PATTERN RACERS',
    subtitle: 'Sequence & Function Grand Prix',
    topic: 'Sequences & Functions',
    grade: 'Grade 6',
    category: 'Grand Prix & Racing',
    status: 'active',
    image: '/images/pattern-racers-card.jpg',
    route: '/pattern-racers',
    theme: {
      cabinetColor: '#ea580c',
      secondaryColor: '#f97316',
      tMoldingColor: '#fbbf24',
      tMoldingEmissive: '#f59e0b',
      marqueeBg: '#ea580c',
      marqueeTextColor: '#ffffff',
      marqueeGlow: '#fbbf24',
      screenBezelColor: '#c2410c',
      screenGlowColor: '#fbbf24',
      deckColor: '#9a3412',
      joystickBallColor: '#fbbf24',
      joystickBallEmissive: '#f59e0b',
      buttonColors: ['#fbbf24', '#f97316', '#38bdf8', '#22c55e'],
      coinDoorColor: '#c2410c',
      sideArtAccent: '#fed7aa',
      floorGlowColor: '#ea580c',
      topicBadgeBg: '#ffedd5',
      topicBadgeText: '#9a3412',
      cardBorderColor: '#f97316',
    },
  },
  {
    id: 'decimal-delivery',
    number: '07',
    title: 'DECIMAL DELIVERY',
    subtitle: 'The Decimal Delivery Network',
    topic: 'Decimals',
    grade: 'Grade 6',
    category: 'Logistics & Dispatch',
    status: 'active',
    image: '/images/decimal-delivery-card.jpg',
    route: '/decimal-delivery',
    theme: {
      cabinetColor: '#4f46e5',
      secondaryColor: '#6366f1',
      tMoldingColor: '#06b6d4',
      tMoldingEmissive: '#0891b2',
      marqueeBg: '#4f46e5',
      marqueeTextColor: '#ffffff',
      marqueeGlow: '#06b6d4',
      screenBezelColor: '#3730a3',
      screenGlowColor: '#06b6d4',
      deckColor: '#312e81',
      joystickBallColor: '#06b6d4',
      joystickBallEmissive: '#0891b2',
      buttonColors: ['#06b6d4', '#818cf8', '#fbbf24', '#f43f5e'],
      coinDoorColor: '#3730a3',
      sideArtAccent: '#c7d2fe',
      floorGlowColor: '#4f46e5',
      topicBadgeBg: '#e0e7ff',
      topicBadgeText: '#312e81',
      cardBorderColor: '#6366f1',
    },
  },
  {
    id: 'solar-forge',
    number: '08',
    title: 'THE SOLAR FORGE',
    subtitle: 'The Great Angle Energy Challenge',
    topic: 'Angles, Protractor & Constructions',
    grade: 'Grade 6',
    category: '3D Solar Engineering',
    status: 'active',
    image: '/images/solar-forge-card.jpg',
    route: '/solar-forge',
    theme: {
      cabinetColor: '#d97706',
      secondaryColor: '#f59e0b',
      tMoldingColor: '#fbbf24',
      tMoldingEmissive: '#f59e0b',
      marqueeBg: '#b45309',
      marqueeTextColor: '#ffffff',
      marqueeGlow: '#fde047',
      screenBezelColor: '#78350f',
      screenGlowColor: '#fbbf24',
      deckColor: '#92400e',
      joystickBallColor: '#facc15',
      joystickBallEmissive: '#f59e0b',
      buttonColors: ['#fbbf24', '#f97316', '#38bdf8', '#ef4444'],
      coinDoorColor: '#b45309',
      sideArtAccent: '#fef3c7',
      floorGlowColor: '#f59e0b',
      topicBadgeBg: '#fef3c7',
      topicBadgeText: '#0369a1',
      cardBorderColor: '#0ea5e9',
    },
  },
  // ── WING 3 (MACHINES #09 - #12) ──
  {
    id: 'chocolate-factory',
    number: '09',
    title: 'THE CHOCOLATE FACTORY',
    subtitle: 'The Great Chocolate Production Challenge',
    topic: 'Fractions',
    grade: 'Grade 6',
    category: '3D Chocolate Production',
    status: 'active',
    image: '/images/chocolate-factory-card.jpg',
    route: '/chocolate-factory',
    theme: {
      cabinetColor: '#7c3f12',
      secondaryColor: '#a9763f',
      tMoldingColor: '#f0b429',
      tMoldingEmissive: '#d97706',
      marqueeBg: '#5b2d12',
      marqueeTextColor: '#fdf6ec',
      marqueeGlow: '#f8b500',
      screenBezelColor: '#4a2410',
      screenGlowColor: '#f0b429',
      deckColor: '#84562b',
      joystickBallColor: '#f8b500',
      joystickBallEmissive: '#d97706',
      buttonColors: ['#f0b429', '#2563eb', '#dc2626', '#e8d3ae'],
      coinDoorColor: '#5b2d12',
      sideArtAccent: '#f8e3c0',
      floorGlowColor: '#d97706',
      topicBadgeBg: '#fdf0d5',
      topicBadgeText: '#7c3f12',
      cardBorderColor: '#c67c3e',
    },
  },
  {
    id: 'graphworks',
    number: '10',
    title: 'GRAPHWORKS',
    subtitle: 'The Data City • Power Your City',
    topic: 'Data Handling & Graphs',
    grade: 'Grade 6',
    category: '3D City Simulation',
    status: 'active',
    image: '/images/graphworks-card.jpg',
    route: '/graphworks',
    theme: {
      cabinetColor: '#0284c7',
      secondaryColor: '#0ea5e9',
      tMoldingColor: '#38bdf8',
      tMoldingEmissive: '#0284c7',
      marqueeBg: '#0369a1',
      marqueeTextColor: '#ffffff',
      marqueeGlow: '#38bdf8',
      screenBezelColor: '#0c4a6e',
      screenGlowColor: '#38bdf8',
      deckColor: '#0284c7',
      joystickBallColor: '#ef4444',
      joystickBallEmissive: '#dc2626',
      buttonColors: ['#38bdf8', '#ef4444', '#22c55e', '#fbbf24'],
      coinDoorColor: '#0369a1',
      sideArtAccent: '#e0f2fe',
      floorGlowColor: '#0284c7',
      topicBadgeBg: '#e0f2fe',
      topicBadgeText: '#0369a1',
      cardBorderColor: '#0284c7',
    },
  },
  {
    id: 'percentage-harvest',
    number: '11',
    title: 'PERCENTAGE HARVEST',
    subtitle: 'The Smart Farm • Agricultural Percentage Duel',
    topic: 'Percentages',
    grade: 'Grade 6',
    category: '3D Smart Farm Simulation',
    status: 'active',
    image: '/images/percentage-harvest-card.jpg',
    route: '/percentage-harvest',
    theme: {
      cabinetColor: '#15803d',
      secondaryColor: '#22c55e',
      tMoldingColor: '#facc15',
      tMoldingEmissive: '#eab308',
      marqueeBg: '#14532d',
      marqueeTextColor: '#fef08a',
      marqueeGlow: '#facc15',
      screenBezelColor: '#052e16',
      screenGlowColor: '#22c55e',
      deckColor: '#166534',
      joystickBallColor: '#facc15',
      joystickBallEmissive: '#eab308',
      buttonColors: ['#22c55e', '#3b82f6', '#ef4444', '#facc15'],
      coinDoorColor: '#14532d',
      sideArtAccent: '#fef08a',
      floorGlowColor: '#22c55e',
      topicBadgeBg: '#dcfce7',
      topicBadgeText: '#14532d',
      cardBorderColor: '#22c55e',
    },
  },
  {
    id: 'park-planner',
    number: '12',
    title: 'PARK PLANNER',
    subtitle: 'The Four-Quadrant City Park • Cartesian Coordinate Duel',
    topic: 'Position & Transformation',
    grade: 'Grade 6',
    category: '3D City Park Simulation',
    status: 'active',
    image: '/images/park-planner-card.jpg',
    route: '/park-planner',
    theme: {
      cabinetColor: '#047857',
      secondaryColor: '#10b981',
      tMoldingColor: '#f59e0b',
      tMoldingEmissive: '#d97706',
      marqueeBg: '#065f46',
      marqueeTextColor: '#fef3c7',
      marqueeGlow: '#34d399',
      screenBezelColor: '#064e3b',
      screenGlowColor: '#10b981',
      deckColor: '#0f766e',
      joystickBallColor: '#f59e0b',
      joystickBallEmissive: '#d97706',
      buttonColors: ['#10b981', '#3b82f6', '#ef4444', '#f59e0b'],
      coinDoorColor: '#064e3b',
      sideArtAccent: '#a7f3d0',
      floorGlowColor: '#10b981',
      topicBadgeBg: '#d1fae5',
      topicBadgeText: '#065f46',
      cardBorderColor: '#10b981',
    },
  },
  // ── WING 4 (MACHINE #13 ONLY: RATIO RUSH) ──
  {
    id: 'ratio-rush',
    number: '13',
    title: 'RATIO RUSH',
    subtitle: 'Movie Production House • Studio Film Shoot Duel',
    topic: 'Ratios, Rates & Proportions',
    grade: 'Grade 6',
    category: '3D Film Studio Simulation',
    status: 'active',
    image: '/images/ratio-rush-card.jpg',
    route: '/ratio-rush',
    theme: {
      cabinetColor: '#b91c1c',
      secondaryColor: '#dc2626',
      tMoldingColor: '#f59e0b',
      tMoldingEmissive: '#d97706',
      marqueeBg: '#7f1d1d',
      marqueeTextColor: '#fef08a',
      marqueeGlow: '#f59e0b',
      screenBezelColor: '#450a0a',
      screenGlowColor: '#f59e0b',
      deckColor: '#991b1b',
      joystickBallColor: '#f59e0b',
      joystickBallEmissive: '#d97706',
      buttonColors: ['#f59e0b', '#3b82f6', '#ef4444', '#10b981'],
      coinDoorColor: '#7f1d1d',
      sideArtAccent: '#fef08a',
      floorGlowColor: '#b91c1c',
      topicBadgeBg: '#fee2e2',
      topicBadgeText: '#7f1d1d',
      cardBorderColor: '#b91c1c',
    },
  },
];

// Computed list with dynamic 3D continuous corridor positions (Math default)
export const ARCADE_CABINET_DATA: ArcadeCabinetConfig[] = buildPositionedCabinets(
  RAW_ARCADE_CABINET_DATA.map((c) => ({ ...c, subject: 'math' as const }))
);

// ============================================================
// CAMERA RIG: Soft Parallax, Wing Panning & Smooth Machine Focusing
// ============================================================
const ArcadeCameraRig: React.FC<{
  activePage: number;
  selectedCategory: string;
  cabinets: ArcadeCabinetConfig[];
}> = ({ activePage, selectedCategory, cabinets }) => {
  const { camera, pointer } = useThree();
  const targetPos = useRef(new THREE.Vector3(0, 2.15, 9.2));
  const lookAtPos = useRef(new THREE.Vector3(0, 1.85, 0));

  useFrame(() => {
    const pageBaseX = activePage * PAGE_SPACING;
    let focusX = pageBaseX;
    let focusZ = 9.2;
    let targetLookX = pageBaseX;

    // Match any selected cabinet by #number or category
    const matchedIdx = cabinets.findIndex(
      (c) =>
        selectedCategory.includes(`#${c.number}`) ||
        (selectedCategory !== 'all' && c.category === selectedCategory)
    );

    if (matchedIdx >= 0) {
      const pageIdx = Math.floor(matchedIdx / MACHINES_PER_PAGE);
      const slot = matchedIdx % MACHINES_PER_PAGE;
      const offsets = [-4.6, -1.55, 1.55, 4.6];
      const camOffsets = [-4.0, -1.3, 1.3, 4.0];
      focusX = pageIdx * PAGE_SPACING + camOffsets[slot];
      focusZ = slot === 0 || slot === 3 ? 6.8 : 6.6;
      targetLookX = pageIdx * PAGE_SPACING + offsets[slot];
    }

    const parallaxX = pointer.x * 0.45;
    const parallaxY = pointer.y * 0.16;

    targetPos.current.set(focusX + parallaxX, 2.1 + parallaxY, focusZ);
    lookAtPos.current.set(targetLookX + parallaxX * 0.18, 1.85 + parallaxY * 0.12, 0);

    camera.position.lerp(targetPos.current, 0.055);
    camera.lookAt(lookAtPos.current);
  });

  return null;
};

// ============================================================
// FIRST-PERSON WALK: WASD / Arrows to move, drag to look, eye level 1.7
// ============================================================
export type LobbyViewMode = 'fp' | 'wing';

const EYE_HEIGHT = 1.7;
const WALK_SPEED = 3.6;
const MOVE_KEYS = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);

const FirstPersonController: React.FC<{ activePage: number; totalWings: number }> = ({ activePage, totalWings }) => {
  const { camera, gl } = useThree();
  const keys = useRef(new Set<string>());
  const look = useRef({ yaw: 0, pitch: 0 });
  const vel = useRef({ x: 0, z: 0, phase: 0 });
  const glideX = useRef<number | null>(null);

  // Start from wherever the camera is, looking the same way (seamless toggle from Wing View)
  useEffect(() => {
    const dir = camera.getWorldDirection(new THREE.Vector3());
    look.current = { yaw: Math.atan2(-dir.x, -dir.z), pitch: 0 };
    camera.rotation.order = 'YXZ';
  }, [camera]);

  // Wing buttons / arrows glide the walker to that wing; any movement key cancels the glide
  useEffect(() => {
    glideX.current = activePage * PAGE_SPACING;
  }, [activePage]);

  useEffect(() => {
    const typing = (t: EventTarget | null) =>
      t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (!MOVE_KEYS.has(k) || typing(e.target)) return;
      e.preventDefault();
      keys.current.add(k);
      glideX.current = null;
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase());
    const clear = () => keys.current.clear();

    // Drag-to-look (not pointer lock) so normal clicks still reach the cabinets
    const el = gl.domElement;
    let drag: { id: number; x: number; y: number } | null = null;
    const onDown = (e: PointerEvent) => {
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    };
    const onMove = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return; // ignore other fingers (e.g. one holding the walk pad)
      const l = look.current;
      l.yaw -= (e.clientX - drag.x) * 0.0042;
      l.pitch = THREE.MathUtils.clamp(l.pitch - (e.clientY - drag.y) * 0.0042, -1.1, 1.1);
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      glideX.current = null;
    };
    const onUp = (e: PointerEvent) => {
      if (drag?.id === e.pointerId) drag = null;
    };

    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clear);
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear);
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [gl]);

  useFrame((_, delta) => {
    const d = Math.min(delta, 0.1);
    const { damp, clamp } = THREE.MathUtils;
    const k = keys.current;
    const l = look.current;
    const v = vel.current;
    const fwd = (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0);
    const side = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0);
    const norm = fwd && side ? Math.SQRT1_2 : 1;
    const sin = Math.sin(l.yaw);
    const cos = Math.cos(l.yaw);
    v.x = damp(v.x, (-sin * fwd + cos * side) * norm * WALK_SPEED, 10, d);
    v.z = damp(v.z, (-cos * fwd - sin * side) * norm * WALK_SPEED, 10, d);

    const p = camera.position;
    p.x += v.x * d;
    p.z += v.z * d;

    if (glideX.current !== null) {
      l.yaw = Math.atan2(Math.sin(l.yaw), Math.cos(l.yaw)); // unwrap before easing back to 0
      p.x = damp(p.x, glideX.current, 2.5, d);
      p.z = damp(p.z, 7, 2.5, d);
      l.yaw = damp(l.yaw, 0, 3, d);
      l.pitch = damp(l.pitch, -0.06, 3, d);
      if (Math.abs(p.x - glideX.current) < 0.02) glideX.current = null;
    }

    p.x = clamp(p.x, -7, (totalWings - 1) * PAGE_SPACING + 7);
    p.z = clamp(p.z, 1.7, 10);
    const speed = Math.hypot(v.x, v.z);
    v.phase += speed * d * 2.4;
    p.y = damp(p.y, EYE_HEIGHT + Math.sin(v.phase) * 0.035 * Math.min(1, speed / WALK_SPEED), 8, d);
    camera.rotation.set(l.pitch, l.yaw, 0);
  });

  return null;
};

// ============================================================
// 3D ENVIRONMENT: Room Walls, Ceiling, Neon Sign & Honey Wood Floor
// ============================================================
const ArcadeRoomEnvironment: React.FC<{
  cabinets: ArcadeCabinetConfig[];
  subject: SubjectId;
}> = ({ cabinets, subject }) => {
  const subjectTheme = SUBJECTS[subject];
  const totalWings = Math.max(1, Math.ceil(cabinets.length / MACHINES_PER_PAGE));
  const hallCenterX = ((totalWings - 1) * PAGE_SPACING) / 2;
  const hallWidth = Math.max(40, totalWings * PAGE_SPACING + 38);

  const woodFloorTexture = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#d97706';
    ctx.fillRect(0, 0, 1024, 1024);

    for (let x = 0; x < 1024; x += 128) {
      ctx.fillStyle = x % 256 === 0 ? '#b45309' : '#f59e0b';
      ctx.fillRect(x, 0, 126, 1024);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(x + 126, 0, 2, 1024);
    }

    for (let y = 0; y < 1024; y += 256) {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(0, y, 1024, 3);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(24, 6);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  const trussPositions = useMemo(() => {
    const arr: number[] = [];
    const startX = -8;
    const endX = totalWings * PAGE_SPACING + 8;
    for (let x = startX; x <= endX; x += 4) {
      arr.push(x);
    }
    return arr;
  }, [totalWings]);

  return (
    <group>
      {/* ── AMBIENT & RETRO LIGHTING ── */}
      <ambientLight color={subjectTheme.roomBgHex} intensity={1.5} />
      <hemisphereLight color={subjectTheme.wallColorHex} groundColor="#0f172a" intensity={1.1} />
      <directionalLight
        position={[7, 9, 7]}
        intensity={1.6}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />

      {/* ── INDIVIDUAL SPOTLIGHTS OVER EVERY CABINET ── */}
      {cabinets.map((cab) => (
        <spotLight
          key={`spot-${subject}-${cab.id}`}
          position={[cab.position[0], 7, 2]}
          target-position={[cab.position[0], 0, 0]}
          color={cab.theme.tMoldingColor}
          intensity={2.6}
          angle={0.5}
          penumbra={0.6}
          castShadow
        />
      ))}

      {/* ── CONTINUOUS BACK ARCADE ACCENT WALL (`z = -2.2`) ── */}
      <group position={[hallCenterX, 3.5, -2.2]}>
        <mesh receiveShadow>
          <planeGeometry args={[hallWidth, 10]} />
          <meshStandardMaterial color={subjectTheme.wallColorHex} roughness={0.7} />
        </mesh>

        <mesh position={[0, -2.6, 0.05]} receiveShadow>
          <boxGeometry args={[hallWidth, 2.2, 0.1]} />
          <meshStandardMaterial color={subjectTheme.wainscotHex} roughness={0.4} />
        </mesh>

        <mesh position={[0, -1.48, 0.12]}>
          <boxGeometry args={[hallWidth, 0.08, 0.05]} />
          <meshStandardMaterial color={subjectTheme.trimHex} emissive={subjectTheme.trimHex} emissiveIntensity={0.6} metalness={0.8} />
        </mesh>

        {/* Neon Accent Trim along the Hall */}
        {cabinets.map((cab, idx) => (
          <group key={`neon-wall-${subject}-${idx}`} position={[cab.position[0] - hallCenterX, 1.8, 0.08]}>
            <mesh>
              <boxGeometry args={[2.4, 0.06, 0.04]} />
              <meshStandardMaterial
                color={cab.theme.tMoldingColor}
                emissive={cab.theme.tMoldingEmissive}
                emissiveIntensity={1.2}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* ── CEILING STEEL TRUSSES ── */}
      <group position={[0, 6.8, 0]}>
        {trussPositions.map((tx, idx) => (
          <mesh key={`truss-${idx}`} position={[tx, 0, 0]}>
            <boxGeometry args={[0.08, 0.4, 12]} />
            <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} />
          </mesh>
        ))}
      </group>

      {/* ── CONTINUOUS POLISHED HONEY WOOD FLOOR PLANE (`y = 0`) ── */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[hallCenterX, 0, 0]} receiveShadow>
        <planeGeometry args={[hallWidth + 4, 22]} />
        <meshStandardMaterial
          map={woodFloorTexture || undefined}
          color={woodFloorTexture ? '#ffffff' : '#d97706'}
          roughness={0.25}
          metalness={0.15}
        />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[hallCenterX, 0.01, -1.9]}>
        <planeGeometry args={[hallWidth, 0.08]} />
        <meshBasicMaterial color={subjectTheme.trimHex} />
      </mesh>
    </group>
  );
};

// ============================================================
// MAIN EXPORTED 3D ARCADE LOBBY SCENE COMPONENT
// ============================================================
export const ArcadeLobbyScene: React.FC<{
  activePage?: number;
  selectedCategory?: string;
  cabinets?: ArcadeCabinetConfig[];
  subject?: SubjectId;
  viewMode?: LobbyViewMode;
  onSelectCabinet?: (id: string) => void;
}> = ({
  activePage = 0,
  selectedCategory = 'all',
  cabinets = ARCADE_CABINET_DATA,
  subject = 'math',
  viewMode = 'wing',
  onSelectCabinet,
}) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    // Eagerly preload arcade machine card images in browser cache
    if (typeof window !== 'undefined') {
      cabinets.forEach((cab) => {
        if (cab.image) {
          const img = new window.Image();
          img.src = cab.image;
        }
      });
    }
  }, [cabinets]);

  if (!mounted) {
    return (
      <div className="absolute inset-0 bg-[#fffbeb] flex items-center justify-center">
        <div className="text-amber-800 font-game font-bold text-sm tracking-widest animate-pulse">
          INITIALIZING 3D RETRO ARCADE ARENA...
        </div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 w-full h-full z-0">
      <Canvas
        shadows
        camera={{ position: [0, 2.15, 9.2], fov: 42 }}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        dpr={[1, 1.5]} // 4K touch TVs: 2x DPR quadruples fill cost and drops frames
        style={{ touchAction: 'none' }}
      >
        <color attach="background" args={[SUBJECTS[subject].roomBgHex]} />
        {viewMode === 'fp' ? (
          <FirstPersonController
            activePage={activePage}
            totalWings={Math.max(1, Math.ceil(cabinets.length / MACHINES_PER_PAGE))}
          />
        ) : (
          <ArcadeCameraRig activePage={activePage} selectedCategory={selectedCategory} cabinets={cabinets} />
        )}
        <ArcadeRoomEnvironment cabinets={cabinets} subject={subject} />

        {/* Physical 3D Arcade Machines across continuous wings */}
        <group position={[0, 0, 0]}>
          {cabinets.map((config) => (
            <ArcadeCabinet3D
              key={`${subject}-${config.id}`}
              config={config}
              onSelect={onSelectCabinet}
            />
          ))}
        </group>
      </Canvas>
    </div>
  );
};
