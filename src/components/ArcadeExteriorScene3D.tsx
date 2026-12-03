'use client';

import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SubjectId } from '@/data/subjectCatalog';

/**
 * Mutable plaza state shared by the HTML HUD and the 3D scene.
 * Hover/enter are written here (never React state) and read inside useFrame,
 * so moving the mouse never re-renders the <Canvas> tree.
 */
export interface PlazaControl {
  hover: SubjectId | null;
  entering: SubjectId | null;
}

/** Length of the walk-in cutscene; the HUD fades to white in sync with it. */
export const WALK_SECONDS = 3.4;

const { damp, clamp, lerp, smoothstep } = THREE.MathUtils;
type V3 = [number, number, number];

interface ShopConfig {
  id: SubjectId;
  x: number;
  label: string;
  facade: string;
  trim: string;
  roof: string;
  awning: [string, string];
  signBg: string;
  signText: string;
  floor: [string, string];
  light: string;
  cabinets: { body: string; screen: string }[];
}

const SHOPS: ShopConfig[] = [
  {
    id: 'math',
    x: -4.45,
    label: 'MATHEMATICS',
    facade: '#fff7db',
    trim: '#1d4ed8',
    roof: '#f59e0b',
    awning: ['#f59e0b', '#ffffff'],
    signBg: '#1e3a8a',
    signText: '#fde047',
    floor: ['#1e3a8a', '#fbbf24'],
    light: '#fde68a',
    cabinets: [
      { body: '#1d4ed8', screen: '#fde047' },
      { body: '#f59e0b', screen: '#67e8f9' },
      { body: '#dc2626', screen: '#fef08a' },
      { body: '#2563eb', screen: '#86efac' },
    ],
  },
  {
    id: 'sst',
    x: 0,
    label: 'SST',
    facade: '#fde5d4',
    trim: '#0f766e',
    roof: '#c2410c',
    awning: ['#0d9488', '#fed7aa'],
    signBg: '#134e4a',
    signText: '#fef3c7',
    floor: ['#115e59', '#fdba74'],
    light: '#fed7aa',
    cabinets: [
      { body: '#0f766e', screen: '#fdba74' },
      { body: '#c2410c', screen: '#5eead4' },
      { body: '#0e7490', screen: '#fde68a' },
      { body: '#b45309', screen: '#99f6e4' },
    ],
  },
  {
    id: 'science',
    x: 4.45,
    label: 'SCIENCE',
    facade: '#eef9ff',
    trim: '#0284c7',
    roof: '#34d399',
    awning: ['#38bdf8', '#d1fae5'],
    signBg: '#0c4a6e',
    signText: '#a7f3d0',
    floor: ['#0c4a6e', '#a7f3d0'],
    light: '#bae6fd',
    cabinets: [
      { body: '#0284c7', screen: '#6ee7b7' },
      { body: '#10b981', screen: '#7dd3fc' },
      { body: '#7c3aed', screen: '#a7f3d0' },
      { body: '#0891b2', screen: '#f0abfc' },
    ],
  },
];

const SHOP_X: Record<SubjectId, number> = { math: -4.45, sst: 0, science: 4.45 };
const SHOP_Z = -0.5; // shop group origin; facade sits at local z = 1 → world z = 0.5
const DOOR_Z = SHOP_Z + 1;
const CUSTOMER_START = new THREE.Vector3(0, 0, 3.6);

// ─────────────────────────────────────────────────────────────
// Canvas textures: built once per key, disposed only on unmount
// ─────────────────────────────────────────────────────────────
type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

function useCanvasTexture(key: string, w: number, h: number, draw: Draw, repeat?: [number, number]) {
  const tex = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext('2d')!, w, h);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    if (repeat) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repeat[0], repeat[1]);
    }
    return t;
    // `key` encodes every input of `draw`
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

const FONT = '"Impact", "Arial Black", Arial, sans-serif';

const drawSign = (label: string, bg: string, fg: string, border: string): Draw => (ctx, w, h) => {
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = border;
  ctx.lineWidth = 16;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 6;
  ctx.strokeRect(30, 30, w - 60, h - 60);
  ctx.fillStyle = fg;
  ctx.font = `900 108px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, w / 2, h / 2 + 6, w - 120);
};

const drawStripes = (a: string, b: string): Draw => (ctx, w, h) => {
  const n = 8;
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = i % 2 ? b : a;
    ctx.fillRect((i * w) / n, 0, w / n, h);
  }
};

const drawChecker = (a: string, b: string): Draw => (ctx, w, h) => {
  ctx.fillStyle = a;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = b;
  ctx.fillRect(0, 0, w / 2, h / 2);
  ctx.fillRect(w / 2, h / 2, w / 2, h / 2);
};

const drawPaving: Draw = (ctx, w, h) => {
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(6, 6, w / 2 - 12, h / 2 - 12);
  ctx.fillRect(w / 2 + 6, h / 2 + 6, w / 2 - 12, h / 2 - 12);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 4;
  ctx.strokeRect(0, 0, w, h);
  ctx.beginPath();
  ctx.moveTo(w / 2, 0);
  ctx.lineTo(w / 2, h);
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();
};

const drawGraphPaper: Draw = (ctx, w, h) => {
  ctx.fillStyle = '#eff6ff';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#bfdbfe';
  ctx.lineWidth = 2;
  for (let x = 0; x < w; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#1d4ed8';
  ctx.font = `bold 64px ${FONT}`;
  const glyphs = ['π', 'Σ', 'x²', '√9', '%', '½', 'a²+b²', '∞', '÷', '3.14'];
  glyphs.forEach((g, i) => ctx.fillText(g, 40 + (i % 5) * 200, 120 + Math.floor(i / 5) * 230));
};

// Simplified equirectangular world map (used on the SST globe and its interior wall)
const drawWorldMap: Draw = (ctx, w, h) => {
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo((i * w) / 8, 0);
    ctx.lineTo((i * w) / 8, h);
    ctx.stroke();
  }
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(0, (i * h) / 4);
    ctx.lineTo(w, (i * h) / 4);
    ctx.stroke();
  }
  const sx = w / 512;
  const sy = h / 256;
  const land: [number, number, number, number, number, string][] = [
    [110, 75, 55, 35, -0.3, '#4ade80'], // North America
    [150, 112, 18, 12, 0, '#4ade80'],
    [200, 32, 18, 11, 0, '#f8fafc'], // Greenland
    [168, 170, 24, 46, 0.3, '#a3e635'], // South America
    [270, 66, 26, 17, 0, '#86efac'], // Europe
    [282, 142, 32, 48, 0, '#facc15'], // Africa
    [362, 72, 82, 38, 0, '#4ade80'], // Asia
    [345, 116, 13, 20, 0, '#a3e635'], // India
    [402, 122, 20, 11, 0.4, '#86efac'], // SE Asia
    [422, 180, 30, 18, 0, '#fb923c'], // Australia
  ];
  land.forEach(([x, y, rx, ry, rot, c]) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(x * sx, y * sy, rx * sx, ry * sy, rot, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, h - 16 * sy, w, 16 * sy);
};

const drawPeriodic: Draw = (ctx, w, h) => {
  ctx.fillStyle = '#ecfeff';
  ctx.fillRect(0, 0, w, h);
  const symbols = ['H', 'He', 'Li', 'C', 'N', 'O', 'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'K', 'Ca', 'Fe', 'Cu', 'Zn', 'Ag', 'Au'];
  const colors = ['#a7f3d0', '#bae6fd', '#fde68a', '#fbcfe8', '#ddd6fe'];
  const cols = 10;
  const cw = w / cols;
  const ch = h / 2;
  symbols.forEach((s, i) => {
    const x = (i % cols) * cw;
    const y = Math.floor(i / cols) * ch;
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(x + 6, y + 6, cw - 12, ch - 12);
    ctx.strokeStyle = '#0c4a6e';
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 6, y + 6, cw - 12, ch - 12);
    ctx.fillStyle = '#0c4a6e';
    ctx.font = `bold ${Math.round(ch * 0.4)}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x + cw / 2, y + ch / 2);
  });
};

const drawEmblem = (glyph: string, bg: string, fg: string): Draw => (ctx, w, h) => {
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, w / 2 - 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = fg;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, w / 2 - 20, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.font = `bold ${Math.round(h * 0.55)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(glyph, w / 2, h / 2 + 6);
};

const drawRuler: Draw = (ctx, w, h) => {
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#1e293b';
  ctx.font = `bold 22px Arial`;
  for (let i = 0; i <= 40; i++) {
    const y = h - (i * h) / 40;
    const major = i % 5 === 0;
    ctx.fillRect(0, y - 1, major ? w * 0.5 : w * 0.25, 3);
    if (major && i > 0 && i < 40) ctx.fillText(String(i / 5), w * 0.58, y + 8);
  }
};

const drawCompassRose: Draw = (ctx, w, h) => {
  const c = w / 2;
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(c, c, c - 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0f766e';
  ctx.lineWidth = 12;
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const len = i % 2 ? c * 0.48 : c * 0.78;
    ctx.fillStyle = i % 2 ? '#14b8a6' : i === 0 ? '#c2410c' : '#0f766e';
    ctx.beginPath();
    ctx.moveTo(c + Math.sin(a) * len, c - Math.cos(a) * len);
    ctx.lineTo(c + Math.sin(a + 0.32) * c * 0.16, c - Math.cos(a + 0.32) * c * 0.16);
    ctx.lineTo(c + Math.sin(a - 0.32) * c * 0.16, c - Math.cos(a - 0.32) * c * 0.16);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#134e4a';
  ctx.font = `bold ${Math.round(c * 0.2)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  [['N', 0], ['E', 1], ['S', 2], ['W', 3]].forEach(([l, i]) => {
    const a = ((i as number) * Math.PI) / 2;
    ctx.fillText(l as string, c + Math.sin(a) * c * 0.88, c - Math.cos(a) * c * 0.88);
  });
};

const drawCrt: Draw = (ctx, w, h) => {
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#ffffff';
  const px = w / 32;
  const invader = ['00100100', '00011000', '00111100', '01011010', '11111111', '10111101', '10100101', '00011000'];
  [4, 13, 22].forEach((ox) =>
    invader.forEach((row, ry) =>
      [...row].forEach((bit, rx) => bit === '1' && ctx.fillRect((ox + rx) * px, (3 + ry) * px, px, px))
    )
  );
  ctx.fillRect(14 * px, 19 * px, 4 * px, 2 * px); // player ship
  ctx.fillRect(2 * px, 22 * px, 28 * px, px * 0.5); // ground line
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 2);
};

const drawWindows: Draw = (ctx, w, h) => {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#bae6fd';
  for (let y = 12; y < h; y += 40) for (let x = 12; x < w; x += 32) ctx.fillRect(x, y, 18, 24);
};

const WALL_ART: Record<SubjectId, { key: string; draw: Draw }> = {
  math: { key: 'graph', draw: drawGraphPaper },
  sst: { key: 'map', draw: drawWorldMap },
  science: { key: 'periodic', draw: drawPeriodic },
};

// ─────────────────────────────────────────────────────────────
// Small building blocks
// ─────────────────────────────────────────────────────────────
const Glass: React.FC<{ opacity?: number }> = ({ opacity = 0.2 }) => (
  <meshStandardMaterial
    color="#e0f2fe"
    transparent
    opacity={opacity}
    roughness={0.05}
    metalness={0.3}
    depthWrite={false}
  />
);

const MiniCabinet: React.FC<{ body: string; screen: string; crt: THREE.Texture; position: V3; rotY?: number }> = ({
  body,
  screen,
  crt,
  position,
  rotY = 0,
}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.66, 0]}>
      <boxGeometry args={[0.52, 1.32, 0.46]} />
      <meshStandardMaterial color={body} roughness={0.45} />
    </mesh>
    <mesh position={[0, 1.24, 0.2]}>
      <boxGeometry args={[0.48, 0.14, 0.08]} />
      <meshBasicMaterial color={screen} toneMapped={false} />
    </mesh>
    <mesh position={[0, 0.94, 0.234]} rotation={[-0.12, 0, 0]}>
      <planeGeometry args={[0.4, 0.32]} />
      <meshBasicMaterial map={crt} color={screen} toneMapped={false} />
    </mesh>
    <mesh position={[0, 0.66, 0.3]} rotation={[0.35, 0, 0]}>
      <boxGeometry args={[0.52, 0.05, 0.22]} />
      <meshStandardMaterial color="#0f172a" />
    </mesh>
    <mesh position={[-0.12, 0.72, 0.33]}>
      <sphereGeometry args={[0.03, 10, 10]} />
      <meshStandardMaterial color="#ef4444" />
    </mesh>
    {[0.04, 0.12, 0.2].map((bx) => (
      <mesh key={bx} position={[bx, 0.7, 0.34]}>
        <cylinderGeometry args={[0.02, 0.02, 0.02, 10]} />
        <meshBasicMaterial color={screen} />
      </mesh>
    ))}
  </group>
);

/** Slowly self-rotating group (rooftop sculptures). */
const Spin: React.FC<{ speed: number; axis?: 'x' | 'y' | 'z'; position?: V3; rotation?: V3; children: React.ReactNode }> = ({
  speed,
  axis = 'y',
  position,
  rotation,
  children,
}) => {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, d) => {
    if (ref.current) ref.current.rotation[axis] += speed * Math.min(d, 0.1);
  });
  return (
    <group position={position} rotation={rotation}>
      <group ref={ref}>{children}</group>
    </group>
  );
};

const Emblem: React.FC<{ glyph: string; bg: string; fg: string; position: V3 }> = ({ glyph, bg, fg, position }) => {
  const tex = useCanvasTexture(`emblem-${glyph}-${bg}-${fg}`, 256, 256, drawEmblem(glyph, bg, fg));
  return (
    <group position={position}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.28, 0.28, 0.06, 32]} />
        <meshStandardMaterial color={fg} />
      </mesh>
      <mesh position={[0, 0, 0.035]}>
        <circleGeometry args={[0.27, 32]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
    </group>
  );
};

// ── MATHEMATICS rooftop: polyhedron, ruler, set-square, compass, π Σ % ──
const MathProps: React.FC = () => {
  const ruler = useCanvasTexture('ruler', 64, 512, drawRuler);
  const setSquare = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(1.1, 0);
    s.lineTo(0, 1.1);
    s.closePath();
    const hole = new THREE.Path();
    hole.moveTo(0.18, 0.18);
    hole.lineTo(0.62, 0.18);
    hole.lineTo(0.18, 0.62);
    hole.closePath();
    s.holes.push(hole);
    return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false });
  }, []);
  const ico = useMemo(() => new THREE.IcosahedronGeometry(0.5, 0), []);
  const icoEdges = useMemo(() => new THREE.EdgesGeometry(ico), [ico]);
  useEffect(() => () => [setSquare, ico, icoEdges].forEach((g) => g.dispose()), [setSquare, ico, icoEdges]);

  return (
    <group>
      <mesh position={[0, 4.36, -0.2]} castShadow>
        <cylinderGeometry args={[0.24, 0.32, 0.6, 20]} />
        <meshStandardMaterial color="#1d4ed8" />
      </mesh>
      <Spin speed={0.6} position={[0, 5.2, -0.2]}>
        <Spin speed={0.35} axis="x">
          <mesh geometry={ico} castShadow>
            <meshStandardMaterial color="#fbbf24" flatShading roughness={0.35} metalness={0.15} />
          </mesh>
          <lineSegments geometry={icoEdges}>
            <lineBasicMaterial color="#1e3a8a" />
          </lineSegments>
        </Spin>
      </Spin>
      <mesh position={[-1.3, 5.0, -0.45]} rotation={[0, 0.3, 0.22]} castShadow>
        <boxGeometry args={[0.26, 1.9, 0.05]} />
        <meshStandardMaterial map={ruler} />
      </mesh>
      <mesh geometry={setSquare} position={[0.55, 4.07, -0.7]} rotation={[0, -0.25, 0]} castShadow>
        <meshStandardMaterial color="#3b82f6" transparent opacity={0.85} />
      </mesh>
      {/* Drafting compass */}
      <group position={[1.35, 5.25, 0.05]}>
        <mesh>
          <sphereGeometry args={[0.07, 12, 12]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.14, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.22, 8]} />
          <meshStandardMaterial color="#1d4ed8" />
        </mesh>
        {[-0.32, 0.32].map((a) => (
          <mesh key={a} rotation={[0, 0, a]} position={[Math.sin(a) * 0.55, -0.55 * Math.cos(a), 0]} castShadow>
            <cylinderGeometry args={[0.025, 0.012, 1.1, 8]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.2} />
          </mesh>
        ))}
      </group>
      <Emblem glyph="π" bg="#fef3c7" fg="#1d4ed8" position={[-1.35, 4.42, 0.95]} />
      <Emblem glyph="Σ" bg="#dbeafe" fg="#b45309" position={[0, 4.42, 0.95]} />
      <Emblem glyph="%" bg="#fef3c7" fg="#1d4ed8" position={[1.35, 4.42, 0.95]} />
    </group>
  );
};

// ── SST rooftop: spinning globe, compass rose, classical pediment ──
const SstProps: React.FC = () => {
  const map = useCanvasTexture('globe-map', 1024, 512, drawWorldMap);
  const rose = useCanvasTexture('compass-rose', 512, 512, drawCompassRose);
  const pediment = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-2.0, 0);
    s.lineTo(2.0, 0);
    s.lineTo(0, 0.7);
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false });
  }, []);
  useEffect(() => () => pediment.dispose(), [pediment]);
  const rosePivot = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (rosePivot.current) rosePivot.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.6) * 0.2;
  });

  return (
    <group>
      <mesh geometry={pediment} position={[0, 4.06, 0.78]} castShadow>
        <meshStandardMaterial color="#fff7ed" roughness={0.6} />
      </mesh>
      <mesh position={[0, 4.36, 1.09]}>
        <circleGeometry args={[0.2, 24]} />
        <meshStandardMaterial color="#0f766e" />
      </mesh>
      {/* Globe on stand */}
      <group position={[0.55, 4.06, -0.4]}>
        <mesh position={[0, 0.08, 0]} castShadow>
          <cylinderGeometry args={[0.3, 0.38, 0.16, 24]} />
          <meshStandardMaterial color="#c2410c" />
        </mesh>
        <mesh position={[0, 0.4, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.5, 10]} />
          <meshStandardMaterial color="#b45309" metalness={0.5} roughness={0.3} />
        </mesh>
        <group position={[0, 1.25, 0]} rotation={[0, 0, 0.41]}>
          <Spin speed={0.45}>
            <mesh castShadow>
              <sphereGeometry args={[0.62, 48, 32]} />
              <meshStandardMaterial map={map} roughness={0.55} />
            </mesh>
          </Spin>
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.7, 0.03, 10, 48, Math.PI * 1.4]} />
            <meshStandardMaterial color="#b45309" metalness={0.6} roughness={0.3} />
          </mesh>
        </group>
      </group>
      {/* Compass rose medallion */}
      <group position={[-1.05, 5.0, -0.25]}>
        <mesh position={[0, -0.6, 0]}>
          <cylinderGeometry args={[0.05, 0.08, 0.7, 10]} />
          <meshStandardMaterial color="#0f766e" />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.55, 0.55, 0.08, 40]} />
          <meshStandardMaterial color="#0f766e" />
        </mesh>
        <group ref={rosePivot} position={[0, 0, 0.045]}>
          <mesh>
            <circleGeometry args={[0.52, 40]} />
            <meshBasicMaterial map={rose} toneMapped={false} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

// ── SCIENCE rooftop: orbiting atom, flask, beaker, tesla coil + lightning ──
const ORBITS: V3[] = [
  [Math.PI / 2, 0, 0],
  [Math.PI / 2, Math.PI / 3, 0],
  [Math.PI / 2, -Math.PI / 3, 0],
];

const ScienceProps: React.FC = () => {
  const electrons = useRef<(THREE.Mesh | null)[]>([]);
  const bolt = useRef<THREE.MeshStandardMaterial>(null);
  const flask = useMemo(() => {
    const pts = [
      [0, 0], [0.32, 0], [0.34, 0.03], [0.12, 0.52], [0.1, 0.56], [0.1, 0.82], [0.13, 0.86],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 32);
  }, []);
  const flaskLiquid = useMemo(() => {
    const pts = [[0, 0.02], [0.3, 0.02], [0.31, 0.04], [0.19, 0.32], [0, 0.32]].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 32);
  }, []);
  const boltGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0.05, 0.6);
    s.lineTo(-0.18, 0.02);
    s.lineTo(0.0, 0.02);
    s.lineTo(-0.1, -0.5);
    s.lineTo(0.2, 0.12);
    s.lineTo(0.02, 0.12);
    s.lineTo(0.18, 0.6);
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false });
  }, []);
  useEffect(() => () => [flask, flaskLiquid, boltGeo].forEach((g) => g.dispose()), [flask, flaskLiquid, boltGeo]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    electrons.current.forEach((m, i) => {
      if (!m) return;
      const a = t * (1.6 + i * 0.35) + i * 2;
      m.position.set(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0);
    });
    if (bolt.current) bolt.current.emissiveIntensity = 0.6 + Math.sin(t * 2.4) * 0.25;
  });

  return (
    <group>
      {/* Atom */}
      <group position={[0, 5.15, -0.2]}>
        <mesh position={[0, -0.75, 0]}>
          <cylinderGeometry args={[0.05, 0.08, 0.6, 10]} />
          <meshStandardMaterial color="#0284c7" />
        </mesh>
        <Spin speed={0.3}>
          {[
            [0.07, 0.05, 0, '#ef4444'],
            [-0.07, 0, 0.05, '#3b82f6'],
            [0, -0.06, -0.06, '#ef4444'],
            [0.02, 0.08, -0.04, '#3b82f6'],
          ].map(([x, y, z, c], i) => (
            <mesh key={i} position={[x as number, y as number, z as number]} castShadow>
              <sphereGeometry args={[0.11, 16, 16]} />
              <meshStandardMaterial color={c as string} roughness={0.3} />
            </mesh>
          ))}
          {ORBITS.map((rot, i) => (
            <group key={i} rotation={rot}>
              <mesh>
                <torusGeometry args={[0.62, 0.018, 8, 64]} />
                <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={0.4} />
              </mesh>
              <mesh ref={(m) => { electrons.current[i] = m; }}>
                <sphereGeometry args={[0.06, 12, 12]} />
                <meshBasicMaterial color="#22d3ee" toneMapped={false} />
              </mesh>
            </group>
          ))}
        </Spin>
      </group>
      {/* Erlenmeyer flask */}
      <group position={[-1.3, 4.06, 0.3]} scale={1.1}>
        <mesh geometry={flaskLiquid}>
          <meshStandardMaterial color="#34d399" transparent opacity={0.85} />
        </mesh>
        <mesh geometry={flask}>
          <meshStandardMaterial color="#e0f2fe" transparent opacity={0.35} roughness={0.05} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      </group>
      {/* Beaker */}
      <group position={[-0.7, 4.06, 0.55]}>
        <mesh position={[0, 0.13, 0]}>
          <cylinderGeometry args={[0.17, 0.17, 0.26, 24]} />
          <meshStandardMaterial color="#f472b6" transparent opacity={0.85} />
        </mesh>
        <mesh position={[0, 0.23, 0]}>
          <cylinderGeometry args={[0.19, 0.19, 0.46, 24, 1, true]} />
          <meshStandardMaterial color="#e0f2fe" transparent opacity={0.35} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      </group>
      {/* Tesla coil */}
      <group position={[1.3, 4.06, -0.35]}>
        <mesh position={[0, 0.1, 0]} castShadow>
          <cylinderGeometry args={[0.3, 0.34, 0.2, 20]} />
          <meshStandardMaterial color="#0c4a6e" />
        </mesh>
        <mesh position={[0, 0.65, 0]}>
          <cylinderGeometry args={[0.12, 0.12, 0.9, 16]} />
          <meshStandardMaterial color="#b45309" metalness={0.6} roughness={0.3} />
        </mesh>
        {[0.3, 0.45, 0.6, 0.75, 0.9].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.13, 0.015, 6, 20]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.7} roughness={0.2} />
          </mesh>
        ))}
        <mesh position={[0, 1.18, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.22, 0.09, 12, 28]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.15} />
        </mesh>
      </group>
      <mesh geometry={boltGeo} position={[0.62, 4.75, 0.6]} rotation={[0, 0, -0.15]}>
        <meshStandardMaterial ref={bolt} color="#fde047" emissive="#facc15" emissiveIntensity={0.6} />
      </mesh>
    </group>
  );
};

// ─────────────────────────────────────────────────────────────
// A hollow, see-through gaming shop
// ─────────────────────────────────────────────────────────────
const W = 3.7;
const H = 3.8;

const GamingShop: React.FC<{
  shop: ShopConfig;
  ctrl: React.RefObject<PlazaControl>;
  crt: THREE.Texture;
  onSelect: (id: SubjectId) => void;
}> = ({ shop, ctrl, crt, onSelect }) => {
  const leftDoor = useRef<THREE.Group>(null);
  const rightDoor = useRef<THREE.Group>(null);
  const lamp = useRef<THREE.PointLight>(null);

  const signTex = useCanvasTexture(`sign-${shop.id}`, 1024, 280, drawSign(shop.label, shop.signBg, shop.signText, shop.roof));
  const awningTex = useCanvasTexture(`awning-${shop.id}`, 512, 256, drawStripes(...shop.awning));
  const floorTex = useCanvasTexture(`floor-${shop.id}`, 128, 128, drawChecker(...shop.floor), [6, 4]);
  const art = WALL_ART[shop.id];
  const wallTex = useCanvasTexture(`wall-${art.key}`, 1024, 512, art.draw);

  useFrame((_, delta) => {
    const d = Math.min(delta, 0.1);
    const { hover, entering } = ctrl.current;
    const open = entering === shop.id ? 0.62 : !entering && hover === shop.id ? 0.2 : 0;
    if (leftDoor.current && rightDoor.current) {
      leftDoor.current.position.x = damp(leftDoor.current.position.x, -0.3 - open, 6, d);
      rightDoor.current.position.x = damp(rightDoor.current.position.x, 0.3 + open, 6, d);
    }
    if (lamp.current) lamp.current.intensity = damp(lamp.current.intensity, open > 0 ? 9 : 5, 4, d);
  });

  const isSst = shop.id === 'sst';

  return (
    <group
      position={[shop.x, 0, SHOP_Z]}
      onPointerOver={(e) => {
        e.stopPropagation();
        if (ctrl.current.entering) return;
        ctrl.current.hover = shop.id;
      }}
      onPointerOut={() => {
        if (ctrl.current.hover === shop.id && !ctrl.current.entering) ctrl.current.hover = null;
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(shop.id);
      }}
    >
      {/* Welcome mat */}
      <mesh position={[0, 0.03, 1.5]} receiveShadow>
        <boxGeometry args={[1.9, 0.06, 0.8]} />
        <meshStandardMaterial color={shop.trim} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.065, 1.5]} receiveShadow>
        <boxGeometry args={[1.5, 0.02, 0.55]} />
        <meshStandardMaterial color={shop.roof} roughness={0.5} />
      </mesh>

      {/* Shell: side walls, back wall, roof slab */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (W / 2 - 0.07), H / 2, -0.25]} castShadow receiveShadow>
          <boxGeometry args={[0.14, H, 2.5]} />
          <meshStandardMaterial color={shop.facade} roughness={0.7} />
        </mesh>
      ))}
      <mesh position={[0, H / 2, -1.43]} castShadow receiveShadow>
        <boxGeometry args={[W, H, 0.14]} />
        <meshStandardMaterial color={shop.facade} roughness={0.7} />
      </mesh>
      <mesh position={[0, 3.92, -0.18]} castShadow receiveShadow>
        <boxGeometry args={[3.9, 0.28, 2.75]} />
        <meshStandardMaterial color={shop.roof} roughness={0.4} />
      </mesh>

      {/* Front facade framing the windows and door openings */}
      <mesh position={[0, 3.05, 0.97]} castShadow>
        <boxGeometry args={[W, 1.5, 0.16]} />
        <meshStandardMaterial color={shop.facade} roughness={0.6} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 0.66, 1.15, 0.97]}>
            <boxGeometry args={[0.12, 2.3, 0.16]} />
            <meshStandardMaterial color={shop.trim} roughness={0.45} />
          </mesh>
          <mesh position={[s * 1.17, 0.35, 0.97]} receiveShadow>
            <boxGeometry args={[0.9, 0.7, 0.16]} />
            <meshStandardMaterial color={shop.trim} roughness={0.5} />
          </mesh>
          <mesh position={[s * 1.17, 0.72, 1.07]}>
            <boxGeometry args={[0.96, 0.05, 0.14]} />
            <meshStandardMaterial color="#f8fafc" />
          </mesh>
          {/* Display window glass */}
          <mesh position={[s * 1.17, 1.5, 0.99]}>
            <planeGeometry args={[0.9, 1.6]} />
            <Glass opacity={0.16} />
          </mesh>
          {/* Pillars: classical columns for SST, banded piers elsewhere */}
          {isSst ? (
            <group position={[s * 1.73, 0, 1.08]}>
              <mesh position={[0, 0.1, 0]}>
                <boxGeometry args={[0.36, 0.2, 0.36]} />
                <meshStandardMaterial color="#fff7ed" />
              </mesh>
              <mesh position={[0, 1.95, 0]} castShadow>
                <cylinderGeometry args={[0.14, 0.16, 3.5, 20]} />
                <meshStandardMaterial color="#fff7ed" roughness={0.6} />
              </mesh>
              <mesh position={[0, 3.75, 0]}>
                <boxGeometry args={[0.38, 0.14, 0.38]} />
                <meshStandardMaterial color="#fff7ed" />
              </mesh>
            </group>
          ) : (
            <group position={[s * 1.73, H / 2, 1.0]}>
              <mesh castShadow>
                <boxGeometry args={[0.24, H, 0.22]} />
                <meshStandardMaterial color={shop.trim} roughness={0.45} />
              </mesh>
              {[-1.2, -0.4, 0.4, 1.2].map((y) => (
                <mesh key={y} position={[0, y, 0.115]}>
                  <boxGeometry args={[0.26, 0.05, 0.02]} />
                  <meshBasicMaterial color={shop.id === 'science' ? '#6ee7b7' : '#fde047'} toneMapped={false} />
                </mesh>
              ))}
            </group>
          )}
        </group>
      ))}

      {/* Sliding glass double doors (tucked just inside the facade) */}
      <mesh position={[0, 2.33, 1.04]}>
        <boxGeometry args={[1.34, 0.08, 0.1]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      {[leftDoor, rightDoor].map((ref, i) => (
        <group key={i} ref={ref} position={[i ? 0.3 : -0.3, 1.13, 0.86]}>
          <mesh>
            <boxGeometry args={[0.6, 2.26, 0.03]} />
            <Glass opacity={0.3} />
          </mesh>
          {[-0.285, 0.285].map((x) => (
            <mesh key={x} position={[x, 0, 0]}>
              <boxGeometry args={[0.03, 2.26, 0.05]} />
              <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.3} />
            </mesh>
          ))}
          <mesh position={[i ? -0.2 : 0.2, 0, 0.04]}>
            <boxGeometry args={[0.03, 0.5, 0.03]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.2} />
          </mesh>
        </group>
      ))}

      {/* Signboard: subject name only */}
      <group position={[0, 3.2, 1.1]}>
        <mesh castShadow>
          <boxGeometry args={[3.25, 0.86, 0.16]} />
          <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0.085]}>
          <planeGeometry args={[3.12, 0.76]} />
          <meshBasicMaterial map={signTex} toneMapped={false} />
        </mesh>
      </group>

      {/* Striped awning */}
      <mesh position={[0, 2.44, 1.4]} rotation={[0.42, 0, 0]} castShadow>
        <boxGeometry args={[3.4, 0.08, 0.95]} />
        <meshStandardMaterial map={awningTex} roughness={0.6} />
      </mesh>

      {/* ── Interior arcade visible through the glass ── */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -0.25]}>
        <planeGeometry args={[3.42, 2.36]} />
        <meshStandardMaterial map={floorTex} roughness={0.35} />
      </mesh>
      <mesh position={[0, 1.9, -1.355]}>
        <planeGeometry args={[3.42, 3.76]} />
        <meshStandardMaterial map={wallTex} roughness={0.8} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 3.77, -0.25]}>
        <planeGeometry args={[3.42, 2.36]} />
        <meshStandardMaterial color="#f8fafc" />
      </mesh>
      {[-0.8, 0, 0.8].map((x) => (
        <mesh key={x} rotation={[Math.PI / 2, 0, 0]} position={[x, 3.76, -0.4]}>
          <planeGeometry args={[0.5, 1.2]} />
          <meshBasicMaterial color={shop.light} toneMapped={false} />
        </mesh>
      ))}
      <pointLight ref={lamp} position={[0, 3.1, -0.3]} color={shop.light} intensity={5} distance={6} decay={2} />
      <MiniCabinet {...shop.cabinets[0]} crt={crt} position={[-1.2, 0, -0.95]} rotY={0.35} />
      <MiniCabinet {...shop.cabinets[1]} crt={crt} position={[-0.42, 0, -1.05]} />
      <MiniCabinet {...shop.cabinets[2]} crt={crt} position={[0.42, 0, -1.05]} />
      <MiniCabinet {...shop.cabinets[3]} crt={crt} position={[1.2, 0, -0.95]} rotY={-0.35} />

      {shop.id === 'math' && <MathProps />}
      {shop.id === 'sst' && <SstProps />}
      {shop.id === 'science' && <ScienceProps />}
    </group>
  );
};

// ─────────────────────────────────────────────────────────────
// Daylight world: sky, sun, clouds, plaza, street, trees, props
// ─────────────────────────────────────────────────────────────
const Tree: React.FC<{ position: V3; scale?: number; tint?: string }> = ({ position, scale = 1, tint = '#22c55e' }) => (
  <group position={position} scale={scale}>
    <mesh position={[0, 0.7, 0]} castShadow>
      <cylinderGeometry args={[0.1, 0.15, 1.4, 10]} />
      <meshStandardMaterial color="#92400e" roughness={0.8} />
    </mesh>
    {([[0, 1.8, 0, 0.75], [0.35, 1.5, 0.1, 0.5], [-0.32, 1.55, -0.05, 0.52], [0, 2.35, 0, 0.5]] as const).map(
      ([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} castShadow>
          <sphereGeometry args={[r, 16, 14]} />
          <meshStandardMaterial color={tint} roughness={0.85} />
        </mesh>
      )
    )}
  </group>
);

const Bush: React.FC<{ position: V3; scale?: number }> = ({ position, scale = 1 }) => (
  <group position={position} scale={scale}>
    {([[0, 0.3, 0, 0.38], [0.32, 0.24, 0.05, 0.28], [-0.3, 0.22, 0, 0.27]] as const).map(([x, y, z, r], i) => (
      <mesh key={i} position={[x, y, z]} castShadow>
        <sphereGeometry args={[r, 14, 12]} />
        <meshStandardMaterial color={i ? '#4ade80' : '#16a34a'} roughness={0.85} />
      </mesh>
    ))}
  </group>
);

const Bench: React.FC<{ position: V3; rotY?: number }> = ({ position, rotY = 0 }) => (
  <group position={position} rotation={[0, rotY, 0]}>
    {[0, 0.14, 0.28].map((z) => (
      <mesh key={z} position={[0, 0.45, z - 0.14]} castShadow>
        <boxGeometry args={[1.5, 0.05, 0.11]} />
        <meshStandardMaterial color="#d97706" roughness={0.7} />
      </mesh>
    ))}
    {[0.62, 0.8].map((y) => (
      <mesh key={y} position={[0, y, -0.22]} castShadow>
        <boxGeometry args={[1.5, 0.11, 0.04]} />
        <meshStandardMaterial color="#d97706" roughness={0.7} />
      </mesh>
    ))}
    {[-0.65, 0.65].map((x) => (
      <mesh key={x} position={[x, 0.4, -0.05]} castShadow>
        <boxGeometry args={[0.06, 0.8, 0.4]} />
        <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
      </mesh>
    ))}
  </group>
);

const StreetLamp: React.FC<{ position: V3; flip?: boolean }> = ({ position, flip }) => (
  <group position={position} rotation={[0, flip ? Math.PI : 0, 0]}>
    <mesh position={[0, 0.1, 0]}>
      <cylinderGeometry args={[0.16, 0.2, 0.2, 14]} />
      <meshStandardMaterial color="#1e3a8a" />
    </mesh>
    <mesh position={[0, 1.9, 0]} castShadow>
      <cylinderGeometry args={[0.05, 0.07, 3.8, 10]} />
      <meshStandardMaterial color="#1e3a8a" metalness={0.4} roughness={0.4} />
    </mesh>
    <mesh position={[0.3, 3.72, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.035, 0.035, 0.6, 8]} />
      <meshStandardMaterial color="#1e3a8a" />
    </mesh>
    <mesh position={[0.55, 3.6, 0]}>
      <sphereGeometry args={[0.16, 16, 12]} />
      <meshStandardMaterial color="#fef9c3" emissive="#fde68a" emissiveIntensity={0.35} />
    </mesh>
  </group>
);

const CLOUDS: { pos: V3; s: number; v: number }[] = [
  { pos: [-14, 9.5, -16], s: 1.3, v: 0.35 },
  { pos: [-4, 10.5, -20], s: 1.6, v: 0.25 },
  { pos: [6, 9.2, -14], s: 1.1, v: 0.4 },
  { pos: [16, 11, -22], s: 1.8, v: 0.22 },
  { pos: [-22, 11.5, -24], s: 1.5, v: 0.3 },
  { pos: [24, 8.8, -18], s: 1.2, v: 0.33 },
];

const Clouds: React.FC = () => {
  const refs = useRef<(THREE.Group | null)[]>([]);
  useFrame((_, delta) => {
    const d = Math.min(delta, 0.1);
    refs.current.forEach((g, i) => {
      if (!g) return;
      g.position.x += CLOUDS[i].v * d;
      if (g.position.x > 34) g.position.x = -34;
    });
  });
  return (
    <>
      {CLOUDS.map((c, i) => (
        <group key={i} ref={(g) => { refs.current[i] = g; }} position={c.pos} scale={c.s}>
          {([[0, 0, 0, 1], [1.0, -0.2, 0.1, 0.75], [-0.95, -0.25, 0, 0.7], [0.4, 0.45, -0.1, 0.65]] as const).map(
            ([x, y, z, r], j) => (
              <mesh key={j} position={[x, y, z]}>
                <sphereGeometry args={[r, 16, 12]} />
                <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.35} roughness={1} />
              </mesh>
            )
          )}
        </group>
      ))}
    </>
  );
};

const BG_BUILDINGS: { x: number; h: number; w: number; c: string }[] = [
  { x: -26, h: 7, w: 4, c: '#fde68a' },
  { x: -21.5, h: 9.5, w: 4.2, c: '#bfdbfe' },
  { x: -17, h: 6, w: 3.6, c: '#fecaca' },
  { x: -12.5, h: 8.5, w: 4.4, c: '#bbf7d0' },
  { x: -8, h: 6.5, w: 3.8, c: '#e9d5ff' },
  { x: -3.5, h: 10, w: 4.2, c: '#fed7aa' },
  { x: 1, h: 7.5, w: 3.8, c: '#bae6fd' },
  { x: 5.5, h: 9, w: 4.4, c: '#fde68a' },
  { x: 10, h: 6, w: 3.6, c: '#fbcfe8' },
  { x: 14.5, h: 8, w: 4.2, c: '#bbf7d0' },
  { x: 19, h: 10.5, w: 4, c: '#c7d2fe' },
  { x: 23.5, h: 7, w: 4, c: '#fed7aa' },
];

const DaylightWorld: React.FC = () => {
  const paving = useCanvasTexture('paving', 256, 256, drawPaving, [35, 4.1]);
  const windows = useCanvasTexture('bg-windows', 128, 256, drawWindows, [2, 3]);

  return (
    <group>
      {/* Sunlight + sky fill */}
      <hemisphereLight color="#e0f2fe" groundColor="#d9f99d" intensity={1.2} />
      <ambientLight intensity={0.55} />
      <directionalLight
        position={[9, 15, 11]}
        intensity={2.1}
        color="#fffbeb"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={14}
        shadow-camera-bottom={-10}
        shadow-camera-near={1}
        shadow-camera-far={50}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />

      {/* Sun disc with soft halo */}
      <group position={[20, 22, -48]}>
        <mesh>
          <circleGeometry args={[2.4, 40]} />
          <meshBasicMaterial color="#fde047" fog={false} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, -0.1]}>
          <circleGeometry args={[4.2, 40]} />
          <meshBasicMaterial color="#fef9c3" transparent opacity={0.45} fog={false} />
        </mesh>
      </group>
      <Clouds />

      {/* Horizon: rolling hills + pastel town skyline */}
      {[[-24, -36, 14], [0, -40, 18], [26, -36, 15]].map(([x, z, r], i) => (
        <mesh key={i} position={[x, -r * 0.55, z]} scale={[1.6, 1, 1]}>
          <sphereGeometry args={[r, 32, 16]} />
          <meshStandardMaterial color={i % 2 ? '#86efac' : '#bbf7d0'} roughness={1} />
        </mesh>
      ))}
      {BG_BUILDINGS.map((b, i) => (
        <group key={i} position={[b.x, 0, -11 - (i % 3) * 1.3]}>
          <mesh position={[0, b.h / 2, 0]}>
            <boxGeometry args={[b.w, b.h, 3]} />
            <meshStandardMaterial color={b.c} roughness={0.9} />
          </mesh>
          <mesh position={[0, b.h / 2, 1.51]}>
            <planeGeometry args={[b.w - 0.6, b.h - 1]} />
            <meshStandardMaterial map={windows} color={b.c} roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* Grass behind the shops, tiled plaza, curb, street, crosswalks */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, -24]} receiveShadow>
        <planeGeometry args={[90, 40]} />
        <meshStandardMaterial color="#86efac" roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0.1]} receiveShadow>
        <planeGeometry args={[70, 8.2]} />
        <meshStandardMaterial map={paving} roughness={0.8} />
      </mesh>
      <mesh position={[0, -0.04, 4.32]} receiveShadow>
        <boxGeometry args={[70, 0.12, 0.24]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.7} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 12]} receiveShadow>
        <planeGeometry args={[90, 15.2]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.9} />
      </mesh>
      {Array.from({ length: 16 }, (_, i) => (
        <mesh key={`lane-${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[-30 + i * 4, -0.09, 8.2]}>
          <planeGeometry args={[2, 0.14]} />
          <meshBasicMaterial color="#fde047" />
        </mesh>
      ))}
      {[-8.8, 0, 8.8].map((cx) =>
        Array.from({ length: 6 }, (_, i) => (
          <mesh key={`zebra-${cx}-${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[cx, -0.09, 4.75 + i * 0.62]}>
            <planeGeometry args={[2.4, 0.36]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        ))
      )}

      {/* Trees, bushes, planters, benches, lamps */}
      {([[-9.2, -3.6, 1.2], [-6.6, -4.4, 1], [-2.2, -4.2, 1.15], [2.2, -4.6, 1.05], [6.6, -4.2, 1.2], [9.4, -3.8, 1],
        [-13, -2.5, 1.3], [13, -2.2, 1.25]] as const).map(([x, z, s], i) => (
        <Tree key={`bt-${i}`} position={[x, 0, z]} scale={s} tint={i % 2 ? '#22c55e' : '#16a34a'} />
      ))}
      <Tree position={[-8.6, 0, 1.2]} scale={1.15} />
      <Tree position={[8.6, 0, 1.0]} scale={1.1} tint="#16a34a" />
      <Bush position={[-6.75, 0, 0.6]} />
      <Bush position={[6.75, 0, 0.6]} />
      <Bush position={[-11, 0, 0.4]} scale={1.2} />
      <Bush position={[11, 0, 0.6]} scale={1.2} />
      {[-2.225, 2.225].map((x) => (
        <group key={x} position={[x, 0, 1.25]}>
          <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.6, 0.44, 0.6]} />
            <meshStandardMaterial color="#b45309" roughness={0.7} />
          </mesh>
          <Bush position={[0, 0.3, 0]} scale={0.75} />
        </group>
      ))}
      <Bench position={[-7.1, 0, 2.6]} />
      <Bench position={[7.1, 0, 2.6]} />
      <StreetLamp position={[-6.2, 0, 3.9]} />
      <StreetLamp position={[6.2, 0, 3.9]} flip />
      <StreetLamp position={[-11.5, 0, 3.9]} />
      <StreetLamp position={[11.5, 0, 3.9]} flip />
    </group>
  );
};

// ─────────────────────────────────────────────────────────────
// Customer avatar + camera rig + walk-in cutscene
// ─────────────────────────────────────────────────────────────
const SKIN = '#f2c29b';
const HOODIE = '#f97316';

/** Model faces +z; yaw for walking along (dx, dz) with a continuous range around π. */
const headingYaw = (dx: number, dz: number) => Math.PI + Math.atan2(-dx, -dz);

interface WalkState {
  id: SubjectId;
  start: number;
  path: THREE.CatmullRomCurve3;
  done: boolean;
}

const PlazaRig: React.FC<{
  ctrl: React.RefObject<PlazaControl>;
  onEntered: (id: SubjectId) => void;
}> = ({ ctrl, onEntered }) => {
  const { camera, pointer, size, gl } = useThree();
  const root = useRef<THREE.Group>(null);
  const torso = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const legL = useRef<THREE.Group>(null);
  const legR = useRef<THREE.Group>(null);
  const look = useRef(new THREE.Vector3(0, 1.9, 0));
  const walk = useRef<WalkState | null>(null);
  const tmp = useMemo(
    () => ({ p: new THREE.Vector3(), tan: new THREE.Vector3(), cam: new THREE.Vector3(), aim: new THREE.Vector3() }),
    []
  );

  useEffect(() => {
    root.current?.traverse((o) => {
      o.castShadow = true;
    });
  }, []);

  useFrame((state, delta) => {
    const body = root.current;
    if (!body || !torso.current || !head.current || !armL.current || !armR.current || !legL.current || !legR.current) return;
    const d = Math.min(delta, 0.1);
    const t = state.clock.elapsedTime;
    const c = ctrl.current;

    // Cursor synced once per frame on the canvas only (no body/overlay ping-pong, no out→over double writes)
    const cursor = c.hover && !c.entering ? 'pointer' : '';
    if (gl.domElement.style.cursor !== cursor) gl.domElement.style.cursor = cursor;

    if (c.entering && !walk.current) {
      const sx = SHOP_X[c.entering];
      walk.current = {
        id: c.entering,
        start: t,
        done: false,
        path: new THREE.CatmullRomCurve3(
          [
            CUSTOMER_START.clone(),
            new THREE.Vector3(sx * 0.55, 0, 2.7),
            new THREE.Vector3(sx, 0, 1.75),
            new THREE.Vector3(sx, 0, DOOR_Z + 0.1),
            new THREE.Vector3(sx, 0, SHOP_Z + 0.15),
          ],
          false,
          'centripetal'
        ),
      };
    }

    const w = walk.current;
    let camLambda = 3;

    if (w) {
      const p = clamp((t - w.start) / WALK_SECONDS, 0, 1);
      const u = 0.5 - 0.5 * Math.cos(Math.PI * p);
      w.path.getPointAt(u, tmp.p);
      w.path.getTangentAt(u, tmp.tan);
      const yaw = headingYaw(tmp.tan.x, tmp.tan.z);
      const stride = Math.min(1, p * 8, (1 - p) * 8);
      const phase = (t - w.start) * 9;
      const swing = Math.sin(phase) * 0.55 * stride;

      body.position.set(tmp.p.x, Math.abs(Math.sin(phase)) * 0.04 * stride, tmp.p.z);
      body.rotation.y = damp(body.rotation.y, yaw, 8, d);
      legL.current.rotation.x = swing;
      legR.current.rotation.x = -swing;
      armL.current.rotation.x = -swing * 0.8;
      armR.current.rotation.x = swing * 0.8;
      head.current.rotation.y = damp(head.current.rotation.y, 0, 6, d);
      body.visible = p < 0.86; // hide once the camera reaches eye level

      // Third-person over-the-shoulder → first-person eye level as they cross the threshold
      const s = smoothstep(p, 0.4, 0.92);
      const back = lerp(3.3, 0.05, s);
      const fx = Math.sin(yaw);
      const fz = Math.cos(yaw);
      tmp.cam.set(tmp.p.x - fx * back, lerp(2.7, 1.62, s), tmp.p.z - fz * back);
      tmp.aim.set(tmp.p.x + fx * 3, lerp(1.1, 1.5, s), tmp.p.z + fz * 3);
      camLambda = lerp(2.2, 8, s);

      if (!w.done && t - w.start > WALK_SECONDS + 0.2) {
        w.done = true;
        onEntered(w.id);
      }
    } else {
      const hover = c.hover;
      const turn = hover ? Math.atan2(-(SHOP_X[hover] - CUSTOMER_START.x), -(DOOR_Z - CUSTOMER_START.z)) : 0;
      body.rotation.y = damp(body.rotation.y, Math.PI + turn * 0.35, 4, d);
      head.current.rotation.y = damp(head.current.rotation.y, turn * 0.6, 5, d);

      const breath = Math.sin(t * 2.1);
      torso.current.scale.set(1 + breath * 0.012, 1 + breath * 0.02, 1 + breath * 0.012);
      head.current.position.y = 1.6 + breath * 0.008;
      armL.current.rotation.z = 0.08 + breath * 0.02;
      armR.current.rotation.z = -0.08 - breath * 0.02;

      const aspect = size.width / Math.max(1, size.height);
      const dist = 12 * Math.max(1, 1.5 / aspect);
      const px = clamp(pointer.x, -1, 1);
      const py = clamp(pointer.y, -1, 1);
      const focus = hover ? SHOP_X[hover] * 0.18 : 0;
      tmp.cam.set(focus + px * 0.6, 4.6 + py * 0.3, dist);
      tmp.aim.set(focus * 1.5 + px * 0.25, 1.9 + py * 0.15, 0);
    }

    camera.position.set(
      damp(camera.position.x, tmp.cam.x, camLambda, d),
      damp(camera.position.y, tmp.cam.y, camLambda, d),
      damp(camera.position.z, tmp.cam.z, camLambda, d)
    );
    look.current.set(
      damp(look.current.x, tmp.aim.x, camLambda, d),
      damp(look.current.y, tmp.aim.y, camLambda, d),
      damp(look.current.z, tmp.aim.z, camLambda, d)
    );
    camera.lookAt(look.current);
  });

  return (
    <group ref={root} position={CUSTOMER_START.toArray()} rotation={[0, Math.PI, 0]}>
      {/* Legs + sneakers */}
      {[legL, legR].map((ref, i) => (
        <group key={i} ref={ref} position={[i ? 0.1 : -0.1, 0.84, 0]}>
          <mesh position={[0, -0.38, 0]}>
            <capsuleGeometry args={[0.075, 0.6, 6, 12]} />
            <meshStandardMaterial color="#1e3a8a" roughness={0.8} />
          </mesh>
          <mesh position={[0, -0.79, 0.04]}>
            <boxGeometry args={[0.14, 0.1, 0.26]} />
            <meshStandardMaterial color="#f8fafc" />
          </mesh>
          <mesh position={[0, -0.83, 0.04]}>
            <boxGeometry args={[0.15, 0.03, 0.27]} />
            <meshStandardMaterial color="#ef4444" />
          </mesh>
        </group>
      ))}

      {/* Torso (hoodie) with backpack + lanyard */}
      <group ref={torso} position={[0, 0.82, 0]}>
        <mesh position={[0, 0.34, 0]} scale={[1.15, 1, 0.8]}>
          <capsuleGeometry args={[0.2, 0.34, 6, 16]} />
          <meshStandardMaterial color={HOODIE} roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.38, -0.22]}>
          <boxGeometry args={[0.36, 0.44, 0.16]} />
          <meshStandardMaterial color="#7c3aed" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.28, -0.31]}>
          <boxGeometry args={[0.26, 0.18, 0.04]} />
          <meshStandardMaterial color="#a78bfa" roughness={0.6} />
        </mesh>
        {[-0.12, 0.12].map((x) => (
          <mesh key={x} position={[x, 0.6, -0.06]} rotation={[0.5, 0, 0]}>
            <boxGeometry args={[0.05, 0.03, 0.3]} />
            <meshStandardMaterial color="#5b21b6" />
          </mesh>
        ))}
        <mesh position={[0, 0.32, 0.17]}>
          <boxGeometry args={[0.12, 0.16, 0.015]} />
          <meshStandardMaterial color="#fbbf24" />
        </mesh>
        <mesh position={[0, 0.55, 0.1]} rotation={[0.35, 0, 0]}>
          <torusGeometry args={[0.12, 0.012, 6, 20, Math.PI]} />
          <meshStandardMaterial color="#2563eb" />
        </mesh>
      </group>

      {/* Arms */}
      {[armL, armR].map((ref, i) => (
        <group key={i} ref={ref} position={[i ? 0.27 : -0.27, 1.42, 0]}>
          <mesh position={[0, -0.27, 0]}>
            <capsuleGeometry args={[0.062, 0.4, 6, 12]} />
            <meshStandardMaterial color={HOODIE} roughness={0.75} />
          </mesh>
          <mesh position={[0, -0.55, 0]}>
            <sphereGeometry args={[0.065, 12, 12]} />
            <meshStandardMaterial color={SKIN} />
          </mesh>
        </group>
      ))}

      {/* Neck + head with gaming headset */}
      <mesh position={[0, 1.55, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 0.1, 10]} />
        <meshStandardMaterial color={SKIN} />
      </mesh>
      <group ref={head} position={[0, 1.6, 0]}>
        <mesh position={[0, 0.13, 0]}>
          <sphereGeometry args={[0.17, 24, 20]} />
          <meshStandardMaterial color={SKIN} roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.15, -0.01]} rotation={[-0.45, 0, 0]}>
          <sphereGeometry args={[0.182, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
          <meshStandardMaterial color="#3f2a1d" roughness={0.9} />
        </mesh>
        {[-0.06, 0.06].map((x) => (
          <mesh key={x} position={[x, 0.15, 0.155]}>
            <sphereGeometry args={[0.022, 8, 8]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
        ))}
        <mesh position={[0, 0.13, 0]}>
          <torusGeometry args={[0.2, 0.022, 8, 28, Math.PI]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        {[-0.19, 0.19].map((x) => (
          <mesh key={x} position={[x, 0.12, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.075, 0.075, 0.06, 18]} />
            <meshStandardMaterial color="#22d3ee" emissive="#06b6d4" emissiveIntensity={0.4} />
          </mesh>
        ))}
        <mesh position={[-0.17, 0.05, 0.09]} rotation={[0.9, 0, 0.3]}>
          <cylinderGeometry args={[0.01, 0.01, 0.2, 6]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
      </group>
    </group>
  );
};

const ArcadeStreet: React.FC<{
  ctrl: React.RefObject<PlazaControl>;
  onSelect: (id: SubjectId) => void;
  onEntered: (id: SubjectId) => void;
}> = ({ ctrl, onSelect, onEntered }) => {
  const crt = useCanvasTexture('crt', 256, 256, drawCrt);
  return (
    <>
      <DaylightWorld />
      {SHOPS.map((shop) => (
        <GamingShop key={shop.id} shop={shop} ctrl={ctrl} crt={crt} onSelect={onSelect} />
      ))}
      <PlazaRig ctrl={ctrl} onEntered={onEntered} />
    </>
  );
};

/**
 * Daylight arcade street. Props are a stable ref + stable callbacks, and the
 * component is memoised, so HUD re-renders never touch the Canvas tree.
 */
export const ArcadeExteriorScene3D = memo(function ArcadeExteriorScene3D({
  ctrl,
  onSelectSubject,
  onEntered,
}: {
  ctrl: React.RefObject<PlazaControl>;
  onSelectSubject: (id: SubjectId) => void;
  onEntered: (id: SubjectId) => void;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) return <div className="absolute inset-0 bg-[#dbeafe]" />;

  return (
    <div className="absolute inset-0 w-full h-full z-0">
      <Canvas shadows camera={{ position: [0, 4.6, 12], fov: 48 }} dpr={[1, 1.5]} style={{ touchAction: 'none' }}>
        <color attach="background" args={['#bfe3ff']} />
        <fog attach="fog" args={['#dbeafe', 24, 62]} />
        <ArcadeStreet ctrl={ctrl} onSelect={onSelectSubject} onEntered={onEntered} />
      </Canvas>
    </div>
  );
});
