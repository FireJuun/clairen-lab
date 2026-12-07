import React, { useEffect, useRef, useState } from 'react';
import { Lock, RotateCcw, X } from 'lucide-react';
import {
  CONTROLLER_DEFAULTS,
  CORE_BINDING_ROWS,
  RIGHT_STICK_OPTIONS,
  areBindingsEqual,
  findActionForButton,
  getBindingRowsForController,
} from '../data/controllerDefaults';
import type {
  BindingActionKey,
  ControllerProfileConfig,
  ControllerType,
  RightStickMode,
} from '../types/controller';

export function getButtonCapStyle(controller: ControllerType, btn: string): string {
  const upper = btn.toUpperCase();
  if (controller === 'gamecube') {
    if (upper === 'A') return 'bg-emerald-500/25 text-emerald-200 border-emerald-400/70 rounded-full';
    if (upper === 'B') return 'bg-rose-500/25 text-rose-200 border-rose-400/70 rounded-full';
    if (upper === 'Z' || upper === 'Z / RB')
      return 'bg-indigo-500/30 text-indigo-200 border-indigo-400/70 rounded-md';
    if (upper === 'C-STICK' || upper === 'C-CLICK')
      return 'bg-amber-500/25 text-amber-200 border-amber-400/70 rounded-full';
    if (upper === 'LB') return 'bg-sky-500/25 text-sky-200 border-sky-400/70 rounded-md';
    if (upper === 'X' || upper === 'Y') return 'bg-slate-200/15 text-slate-100 border-slate-400/60 rounded-full';
    if (upper === 'L' || upper === 'R') return 'bg-slate-300/15 text-slate-100 border-slate-500/70 rounded-md';
    if (upper === 'L-CLICK') return 'bg-slate-800 text-slate-100 border-slate-500/80 rounded-full';
  }
  if (controller === 'xbox' || controller === 'other') {
    if (upper === 'A') return 'bg-emerald-500/25 text-emerald-200 border-emerald-400/70 rounded-full';
    if (upper === 'B') return 'bg-rose-500/25 text-rose-200 border-rose-400/70 rounded-full';
    if (upper === 'X') return 'bg-sky-500/25 text-sky-200 border-sky-400/70 rounded-full';
    if (upper === 'Y') return 'bg-amber-500/25 text-amber-200 border-amber-400/70 rounded-full';
  }
  if (controller === 'playstation') {
    if (btn === '△') return 'bg-emerald-500/25 text-emerald-200 border-emerald-400/70 rounded-full';
    if (btn === '✕') return 'bg-sky-500/25 text-sky-200 border-sky-400/70 rounded-full';
    if (btn === '○') return 'bg-rose-500/25 text-rose-200 border-rose-400/70 rounded-full';
    if (btn === '□') return 'bg-pink-500/25 text-pink-200 border-pink-400/70 rounded-full';
  }
  if (upper === 'L3' || upper === 'R3' || upper === 'L-CLICK' || upper === 'R-CLICK') {
    return 'bg-slate-800 text-slate-100 border-slate-500/80 rounded-full';
  }
  return 'bg-slate-800 text-slate-100 border-slate-600 rounded-md';
}

export function ButtonCapList({
  controller,
  buttons,
  muted = false,
}: {
  controller: ControllerType;
  buttons: string[];
  muted?: boolean;
}) {
  if (!buttons.length) {
    return (
      <span className="font-mono text-[11px] italic text-slate-500 px-1.5 py-0.5">Empty</span>
    );
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {buttons.map((b, i) => (
        <span
          key={`${b}-${i}`}
          className={`inline-flex items-center justify-center min-w-[26px] px-2 py-0.5 border font-mono text-[11px] font-extrabold leading-tight ${
            muted
              ? 'bg-slate-900/90 text-slate-400 border-slate-700/80 rounded-md'
              : getButtonCapStyle(controller, b)
          }`}
        >
          {b}
        </span>
      ))}
    </span>
  );
}

/** Crisp silhouette icon for Controller Picker cards */
export function ControllerSilhouetteSvg({
  type,
  className = 'w-full h-full',
  selectedButton,
}: {
  type: ControllerType;
  className?: string;
  selectedButton?: string | null;
}) {
  const isSel = (btn: string) =>
    Boolean(selectedButton && selectedButton.toLowerCase() === btn.toLowerCase());
  const isLeftStickSel = isSel('L3') || isSel('L-Click') || isSel('L-Stick');
  const isRightStickSel =
    isSel('C-Stick') ||
    isSel('C-Click') ||
    isSel('R-Stick') ||
    isSel('R3') ||
    isSel('R-Click');
  const strokeFor = (btn: string) => (isSel(btn) ? '#22d3ee' : '#cbd5e1');
  const fillFor = (btn: string) => (isSel(btn) ? 'rgba(34,211,238,0.22)' : 'rgba(15,23,42,0.75)');

  if (type === 'gamecube') {
    return (
      <svg viewBox="0 0 240 175" fill="none" className={className} aria-hidden="true">
        {/* L & R Triggers */}
        <path
          d="M42 38 C46 25 65 21 82 26"
          stroke={strokeFor('L')}
          strokeWidth={isSel('L') ? 3 : 2}
          strokeLinecap="round"
        />
        <path
          d="M198 38 C194 25 175 21 158 26"
          stroke={strokeFor('R')}
          strokeWidth={isSel('R') ? 3 : 2}
          strokeLinecap="round"
        />
        {/* Z Bumper */}
        <path
          d="M161 33 C174 30 187 33 194 40"
          stroke={isSel('Z / RB') || isSel('Z') ? '#818cf8' : '#94a3b8'}
          strokeWidth={isSel('Z / RB') || isSel('Z') ? 3.2 : 2}
          strokeLinecap="round"
        />
        {/* GameCube Shell */}
        <path
          d="M35 66 C35 42 54 30 82 32 C98 33 108 37 120 37 C132 37 142 33 158 32 C186 30 205 42 205 66 C206 94 214 134 202 152 C192 166 178 156 172 136 C168 122 162 117 151 119 C139 121 131 112 120 112 C109 112 101 121 89 119 C78 117 72 122 68 136 C62 156 48 166 38 152 C26 134 34 94 35 66 Z"
          fill="rgba(15,23,42,0.65)"
          stroke="#cbd5e1"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Left Stick Octagonal Gate */}
        <polygon
          points="66,53 77,53 84,60 84,71 77,78 66,78 59,71 59,60"
          fill={isLeftStickSel ? 'rgba(34,211,238,0.22)' : 'rgba(15,23,42,0.85)'}
          stroke={isLeftStickSel ? '#22d3ee' : '#94a3b8'}
          strokeWidth={isLeftStickSel ? 2 : 1.6}
        />
        <circle
          cx="71.5"
          cy="65.5"
          r="8.5"
          stroke={isLeftStickSel ? '#22d3ee' : '#cbd5e1'}
          strokeWidth={isLeftStickSel ? 2.4 : 1.8}
        />
        {/* D-Pad */}
        <path
          d="M90 88 H98 V96 H106 V104 H98 V112 H90 V104 H82 V96 H90 Z"
          fill="rgba(15,23,42,0.85)"
          stroke="#94a3b8"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Start */}
        <circle cx="120" cy="74" r="5" stroke="#94a3b8" strokeWidth="1.6" />
        {/* Face Buttons Cluster: Y (top), X (right), A (center big), B (bottom-left) */}
        <ellipse
          cx="166"
          cy="49"
          rx="10"
          ry="4.8"
          transform="rotate(-12 166 49)"
          fill={fillFor('Y')}
          stroke={strokeFor('Y')}
          strokeWidth={isSel('Y') ? 2.4 : 1.6}
        />
        <ellipse
          cx="188"
          cy="68"
          rx="4.8"
          ry="10"
          transform="rotate(-8 188 68)"
          fill={fillFor('X')}
          stroke={strokeFor('X')}
          strokeWidth={isSel('X') ? 2.4 : 1.6}
        />
        <circle
          cx="168"
          cy="69"
          r="10.5"
          fill={isSel('A') ? 'rgba(16,185,129,0.35)' : 'rgba(16,185,129,0.16)'}
          stroke={isSel('A') ? '#34d399' : '#6ee7b7'}
          strokeWidth={isSel('A') ? 2.6 : 1.8}
        />
        <circle
          cx="148"
          cy="80"
          r="6.2"
          fill={isSel('B') ? 'rgba(244,63,94,0.38)' : 'rgba(244,63,94,0.18)'}
          stroke={isSel('B') ? '#fb7185' : '#fda4af'}
          strokeWidth={isSel('B') ? 2.4 : 1.6}
        />
        {/* C-Stick */}
        <polygon
          points="144,91 153,91 159,97 159,106 153,112 144,112 138,106 138,97"
          fill={isRightStickSel ? 'rgba(245,158,11,0.25)' : 'rgba(15,23,42,0.75)'}
          stroke={isRightStickSel ? '#fbbf24' : '#94a3b8'}
          strokeWidth="1.6"
        />
        <circle
          cx="148.5"
          cy="101.5"
          r="6.2"
          fill="rgba(245,158,11,0.22)"
          stroke={isRightStickSel ? '#fbbf24' : '#fcd34d'}
          strokeWidth={isRightStickSel ? 2.4 : 1.6}
        />
      </svg>
    );
  }

  if (type === 'xbox' || type === 'other') {
    return (
      <svg viewBox="0 0 240 175" fill="none" className={className} aria-hidden="true">
        {/* Shoulders */}
        <path
          d="M44 37 C56 26 74 24 88 28"
          stroke={isSel('LT') || isSel('LB') ? '#22d3ee' : '#94a3b8'}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M196 37 C184 26 166 24 152 28"
          stroke={isSel('RT') || isSel('RB') ? '#22d3ee' : '#94a3b8'}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* Xbox Shell */}
        <path
          d="M36 68 C40 42 58 30 88 32 L152 32 C182 30 200 42 204 68 L212 126 C214 148 200 160 185 154 C172 148 162 130 150 124 L90 124 C78 130 68 148 55 154 C40 160 26 148 28 126 Z"
          fill="rgba(15,23,42,0.65)"
          stroke="#cbd5e1"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Guide + View/Menu */}
        <circle cx="120" cy="52" r="9" stroke="#94a3b8" strokeWidth="1.6" />
        <circle cx="102" cy="70" r="3.5" stroke="#94a3b8" strokeWidth="1.4" />
        <circle cx="138" cy="70" r="3.5" stroke="#94a3b8" strokeWidth="1.4" />
        {/* Left Stick */}
        <circle
          cx="72"
          cy="68"
          r="12"
          fill={isLeftStickSel ? 'rgba(34,211,238,0.22)' : 'rgba(15,23,42,0.75)'}
          stroke={isLeftStickSel ? '#22d3ee' : '#cbd5e1'}
          strokeWidth={isLeftStickSel ? 2.4 : 1.8}
        />
        <circle cx="72" cy="68" r="7" stroke={isLeftStickSel ? '#67e8f9' : '#94a3b8'} strokeWidth="1.4" />
        {/* D-Pad */}
        <path
          d="M90 90 H98 V98 H106 V106 H98 V114 H90 V106 H82 V98 H90 Z"
          stroke="#94a3b8"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Right Stick */}
        <circle
          cx="148"
          cy="102"
          r="11"
          fill={isRightStickSel ? 'rgba(34,211,238,0.22)' : 'rgba(15,23,42,0.75)'}
          stroke={isRightStickSel ? '#22d3ee' : '#cbd5e1'}
          strokeWidth={isRightStickSel ? 2.4 : 1.8}
        />
        {/* Face Buttons: Y, X, B, A */}
        <circle cx="171" cy="54" r="6.2" fill={fillFor('Y')} stroke={isSel('Y') ? '#fbbf24' : '#fcd34d'} strokeWidth="1.8" />
        <circle cx="157" cy="68" r="6.2" fill={fillFor('X')} stroke={isSel('X') ? '#38bdf8' : '#7dd3fc'} strokeWidth="1.8" />
        <circle cx="185" cy="68" r="6.2" fill={fillFor('B')} stroke={isSel('B') ? '#fb7185' : '#fda4af'} strokeWidth="1.8" />
        <circle cx="171" cy="82" r="6.2" fill={fillFor('A')} stroke={isSel('A') ? '#34d399' : '#6ee7b7'} strokeWidth="1.8" />
      </svg>
    );
  }

  if (type === 'playstation') {
    return (
      <svg viewBox="0 0 240 175" fill="none" className={className} aria-hidden="true">
        {/* Shoulders L1/L2 & R1/R2 */}
        <path
          d="M44 37 C56 26 73 24 85 27"
          stroke={isSel('L1') || isSel('L2') ? '#22d3ee' : '#94a3b8'}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M196 37 C184 26 167 24 155 27"
          stroke={isSel('R1') || isSel('R2') ? '#22d3ee' : '#94a3b8'}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* DualSense Shell */}
        <path
          d="M37 64 C41 40 58 31 82 32 L158 32 C182 31 199 40 203 64 L212 134 C213 152 199 162 187 154 C177 147 167 125 156 120 L84 120 C73 125 63 147 53 154 C41 162 27 152 28 134 Z"
          fill="rgba(15,23,42,0.65)"
          stroke="#cbd5e1"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Touchpad */}
        <rect x="92" y="37" width="56" height="32" rx="6" stroke="#94a3b8" strokeWidth="1.6" />
        {/* D-Pad (top-left) */}
        <path
          d="M62 56 H70 V64 H78 V72 H70 V80 H62 V72 H54 V64 H62 Z"
          stroke="#94a3b8"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Symmetric Sticks */}
        <circle
          cx="92"
          cy="98"
          r="11.5"
          fill={isLeftStickSel ? 'rgba(34,211,238,0.22)' : 'rgba(15,23,42,0.75)'}
          stroke={isLeftStickSel ? '#22d3ee' : '#cbd5e1'}
          strokeWidth={isLeftStickSel ? 2.4 : 1.8}
        />
        <circle cx="92" cy="98" r="6.5" stroke={isLeftStickSel ? '#67e8f9' : '#94a3b8'} strokeWidth="1.4" />
        <circle
          cx="148"
          cy="98"
          r="11.5"
          fill={isRightStickSel ? 'rgba(34,211,238,0.22)' : 'rgba(15,23,42,0.75)'}
          stroke={isRightStickSel ? '#22d3ee' : '#cbd5e1'}
          strokeWidth={isRightStickSel ? 2.4 : 1.8}
        />
        <circle cx="148" cy="98" r="6.5" stroke={isRightStickSel ? '#67e8f9' : '#94a3b8'} strokeWidth="1.4" />
        {/* Face Buttons: △, □, ○, ✕ */}
        <circle cx="174" cy="54" r="6.2" fill={fillFor('△')} stroke={isSel('△') ? '#34d399' : '#6ee7b7'} strokeWidth="1.8" />
        <circle cx="160" cy="68" r="6.2" fill={fillFor('□')} stroke={isSel('□') ? '#f472b6' : '#f9a8d4'} strokeWidth="1.8" />
        <circle cx="188" cy="68" r="6.2" fill={fillFor('○')} stroke={isSel('○') ? '#fb7185' : '#fda4af'} strokeWidth="1.8" />
        <circle cx="174" cy="82" r="6.2" fill={fillFor('✕')} stroke={isSel('✕') ? '#38bdf8' : '#7dd3fc'} strokeWidth="1.8" />
      </svg>
    );
  }

  if (type === 'switch_pro') {
    return (
      <svg viewBox="0 0 240 175" fill="none" className={className} aria-hidden="true">
        {/* Shoulders */}
        <path
          d="M44 37 C56 26 73 24 87 28"
          stroke={isSel('LT') || isSel('LB') ? '#22d3ee' : '#94a3b8'}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M196 37 C184 26 167 24 153 28"
          stroke={isSel('RT') || isSel('RB') ? '#22d3ee' : '#94a3b8'}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* Switch Pro Shell */}
        <path
          d="M36 66 C40 40 58 30 88 32 L152 32 C182 30 200 40 204 66 L211 130 C212 150 198 160 185 153 C174 147 166 126 153 121 L87 121 C74 126 66 147 55 153 C42 160 28 150 29 130 Z"
          fill="rgba(15,23,42,0.65)"
          stroke="#cbd5e1"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* - / + & Capture / Home */}
        <line x1="99" y1="54" x2="107" y2="54" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
        <path d="M137 50 V58 M133 54 H141" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
        <rect x="103" y="66" width="7" height="7" rx="1.5" stroke="#94a3b8" strokeWidth="1.4" />
        <circle cx="133" cy="69.5" r="4" stroke="#94a3b8" strokeWidth="1.4" />
        {/* Left Stick */}
        <circle
          cx="72"
          cy="66"
          r="12"
          fill={isLeftStickSel ? 'rgba(34,211,238,0.22)' : 'rgba(15,23,42,0.75)'}
          stroke={isLeftStickSel ? '#22d3ee' : '#cbd5e1'}
          strokeWidth={isLeftStickSel ? 2.4 : 1.8}
        />
        {/* D-Pad */}
        <path
          d="M90 90 H98 V98 H106 V106 H98 V114 H90 V106 H82 V98 H90 Z"
          stroke="#94a3b8"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Right Stick */}
        <circle
          cx="148"
          cy="101"
          r="11.5"
          fill={isRightStickSel ? 'rgba(34,211,238,0.22)' : 'rgba(15,23,42,0.75)'}
          stroke={isRightStickSel ? '#22d3ee' : '#cbd5e1'}
          strokeWidth={isRightStickSel ? 2.4 : 1.8}
        />
        {/* Face Buttons: X (top), Y (left), A (right), B (bottom) */}
        <circle cx="171" cy="54" r="6.2" fill={fillFor('X')} stroke={strokeFor('X')} strokeWidth="1.8" />
        <circle cx="157" cy="68" r="6.2" fill={fillFor('Y')} stroke={strokeFor('Y')} strokeWidth="1.8" />
        <circle cx="185" cy="68" r="6.2" fill={fillFor('A')} stroke={strokeFor('A')} strokeWidth="1.8" />
        <circle cx="171" cy="82" r="6.2" fill={fillFor('B')} stroke={strokeFor('B')} strokeWidth="1.8" />
      </svg>
    );
  }

  // Keyboard mini silhouette
  return (
    <svg viewBox="0 0 240 120" fill="none" className={className} aria-hidden="true">
      <rect
        x="16"
        y="18"
        width="208"
        height="84"
        rx="10"
        fill="rgba(15,23,42,0.7)"
        stroke="#cbd5e1"
        strokeWidth="2"
      />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((col) => (
        <rect
          key={`r1-${col}`}
          x={26 + col * 19}
          y="30"
          width="15"
          height="13"
          rx="2.5"
          stroke="#64748b"
          strokeWidth="1.4"
        />
      ))}
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((col) => (
        <rect
          key={`r2-${col}`}
          x={26 + col * 19}
          y="48"
          width="15"
          height="13"
          rx="2.5"
          fill={col <= 3 ? 'rgba(34,211,238,0.2)' : 'none'}
          stroke={col <= 3 ? '#22d3ee' : '#64748b'}
          strokeWidth="1.4"
        />
      ))}
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((col) => (
        <rect
          key={`r3-${col}`}
          x={26 + col * 19}
          y="66"
          width="15"
          height="13"
          rx="2.5"
          stroke="#64748b"
          strokeWidth="1.4"
        />
      ))}
      <rect
        x="68"
        y="84"
        width="88"
        height="11"
        rx="2.5"
        fill="rgba(34,211,238,0.22)"
        stroke="#22d3ee"
        strokeWidth="1.4"
      />
    </svg>
  );
}

interface ButtonCalloutSpec {
  button: string;
  subLabel?: string;
}

const DIAGRAM_LAYOUTS: Record<
  'gamecube' | 'xbox' | 'playstation' | 'switch_pro',
  {
    pauseLabel: string;
    rightStickBtn: string;
    leftStickClickBtn: string;
    leftStickClickLabel: string;
    leftStickClickTitle: string;
    rightStickClickBtn: string;
    rightStickClickLabel: string;
    rightStickClickTitle: string;
    leftButtons: ButtonCalloutSpec[];
    rightButtons: ButtonCalloutSpec[];
    leftFixedTop?: boolean;
  }
> = {
  gamecube: {
    pauseLabel: 'START · PAUSE',
    rightStickBtn: 'C-Stick',
    leftStickClickBtn: 'L-Click',
    leftStickClickLabel: 'On Click',
    leftStickClickTitle: 'L-Stick Click',
    rightStickClickBtn: 'C-Click',
    rightStickClickLabel: 'On Click',
    rightStickClickTitle: 'C-Stick Click',
    leftButtons: [{ button: 'L' }, { button: 'LB', subLabel: 'Opt.' }],
    rightButtons: [
      { button: 'R' },
      { button: 'Z / RB' },
      { button: 'Y' },
      { button: 'X' },
      { button: 'A' },
      { button: 'B' },
    ],
  },
  xbox: {
    pauseLabel: 'MENU · PAUSE',
    rightStickBtn: 'R-Stick',
    leftStickClickBtn: 'L-Click',
    leftStickClickLabel: 'On Click',
    leftStickClickTitle: 'L-Stick Click',
    rightStickClickBtn: 'R-Click',
    rightStickClickLabel: 'On Click',
    rightStickClickTitle: 'R-Stick Click',
    leftButtons: [{ button: 'LT' }, { button: 'LB' }],
    rightButtons: [
      { button: 'RT' },
      { button: 'RB' },
      { button: 'Y' },
      { button: 'X' },
      { button: 'B' },
      { button: 'A' },
    ],
  },
  playstation: {
    pauseLabel: 'OPTIONS · PAUSE',
    rightStickBtn: 'R-Stick',
    leftStickClickBtn: 'L3',
    leftStickClickLabel: 'L3',
    leftStickClickTitle: 'L3 (L-Stick Click)',
    rightStickClickBtn: 'R3',
    rightStickClickLabel: 'R3',
    rightStickClickTitle: 'R3 (R-Stick Click)',
    leftButtons: [{ button: 'L2' }, { button: 'L1' }],
    rightButtons: [
      { button: 'R2' },
      { button: 'R1' },
      { button: '△' },
      { button: '□' },
      { button: '○' },
      { button: '✕' },
    ],
  },
  switch_pro: {
    pauseLabel: '+ · PAUSE',
    rightStickBtn: 'R-Stick',
    leftStickClickBtn: 'L-Click',
    leftStickClickLabel: 'On Click',
    leftStickClickTitle: 'L-Stick Click',
    rightStickClickBtn: 'R-Click',
    rightStickClickLabel: 'On Click',
    rightStickClickTitle: 'R-Stick Click',
    leftButtons: [{ button: 'LT', subLabel: 'ZL' }, { button: 'LB', subLabel: 'L' }],
    rightButtons: [
      { button: 'RT', subLabel: 'ZR' },
      { button: 'RB', subLabel: 'R' },
      { button: 'X' },
      { button: 'Y' },
      { button: 'A' },
      { button: 'B' },
    ],
  },
};

interface ControllerDiagramProps {
  controller: ControllerType;
  profile: ControllerProfileConfig;
  locked?: boolean;
  onAssignButton: (button: string, action: BindingActionKey | null) => void;
  onChangeRightStick: (mode: RightStickMode) => void;
  onOpenCustomizeAction: (action: BindingActionKey) => void;
}

export function ControllerDiagram({
  controller,
  profile,
  locked = false,
  onAssignButton,
  onChangeRightStick,
  onOpenCustomizeAction,
}: ControllerDiagramProps) {
  const [selectedButton, setSelectedButton] = useState<string | null>(null);
  const [sheetResetConfirm, setSheetResetConfirm] = useState(false);
  const sheetRef = useRef<HTMLDialogElement>(null);
  const dragStartYRef = useRef<number | null>(null);
  const [dragOffsetY, setDragOffsetY] = useState(0);

  // Close sheet if controller type switches or modal locks
  useEffect(() => {
    setSelectedButton(null);
    setSheetResetConfirm(false);
    setDragOffsetY(0);
  }, [controller, locked]);

  // Reset confirmation whenever the selected button changes
  useEffect(() => {
    setSheetResetConfirm(false);
  }, [selectedButton]);

  // Open/close native <dialog className="lab-sheet"> in the top-layer stack above ControllerModal
  useEffect(() => {
    const dialog = sheetRef.current;
    if (!dialog) return;
    if (selectedButton && !dialog.open) {
      dialog.showModal();
    } else if (!selectedButton && dialog.open) {
      dialog.close();
    }
  }, [selectedButton]);

  // Light-dismiss fallback for browsers without native closedby="any" (e.g., Safari)
  useEffect(() => {
    const dialog = sheetRef.current;
    if (!dialog) return;
    if (typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype) {
      return;
    }

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = e.target === dialog && isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && e.target === dialog && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, [controller]);

  const handleSheetTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;
    if (e.touches.length !== 1) return;
    dragStartYRef.current = e.touches[0].clientY;
  };

  const handleSheetTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (dragStartYRef.current === null || e.touches.length !== 1) return;
    const delta = e.touches[0].clientY - dragStartYRef.current;
    if (delta > 0) {
      setDragOffsetY(Math.min(delta, 200));
    }
  };

  const handleSheetTouchEnd = () => {
    if (dragStartYRef.current === null) return;
    dragStartYRef.current = null;
    if (dragOffsetY > 72) {
      setDragOffsetY(0);
      setSelectedButton(null);
    } else {
      setDragOffsetY(0);
    }
  };

  const defaults = CONTROLLER_DEFAULTS[controller];
  const actionLabelMap = new Map(
    getBindingRowsForController(controller).map((r) => [r.key, r.label])
  );

  // Keyboard visual layout (matches RoA2 Keyboard overview)
  if (controller === 'keyboard') {
    const leftCols: BindingActionKey[] = [
      'jump',
      'attack',
      'strong',
      'special',
      'grab',
      'shield',
      'parry',
    ];
    const rightCols: BindingActionKey[] = [
      'shortHop',
      'fullHop',
      'walkMod',
      'allTaunt',
      'modX',
      'modY',
    ];

    const renderKeyRow = (action: BindingActionKey) => {
      const defBtns = defaults.bindings[action] || [];
      const curBtns = profile.bindings[action] || [];
      const changed = !areBindingsEqual(defBtns, curBtns);
      return (
        <button
          key={action}
          type="button"
          disabled={locked}
          onClick={() => !locked && onOpenCustomizeAction(action)}
          className={`w-full min-h-[36px] px-2.5 py-1.5 rounded-xl border flex items-center justify-between gap-2 text-left transition ${
            locked ? 'pointer-events-none cursor-default' : 'cursor-pointer'
          } ${
            changed
              ? locked
                ? 'bg-cyan-500/10 border-cyan-500/45'
                : 'bg-cyan-500/10 border-cyan-500/50 hover:border-cyan-400'
              : locked
                ? 'bg-slate-900/80 border-slate-800'
                : 'bg-slate-900/80 border-slate-800 hover:border-slate-600'
          }`}
        >
          <span className="font-mono text-[11px] font-bold uppercase text-slate-300 truncate">
            {actionLabelMap.get(action)}
          </span>
          <ButtonCapList controller="keyboard" buttons={curBtns} />
        </button>
      );
    };

    return (
      <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-4 space-y-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
          <div className="w-44 h-24 shrink-0">
            <ControllerSilhouetteSvg type="keyboard" />
          </div>
          <div className="flex-1 w-full space-y-2">
            <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800">
              <span className="font-mono text-[11px] font-bold uppercase text-slate-400">Move</span>
              <span className="inline-flex items-center gap-1">
                {(['moveUp', 'moveLeft', 'moveDown', 'moveRight'] as BindingActionKey[]).map(
                  (dirKey) => (
                    <ButtonCapList
                      key={dirKey}
                      controller="keyboard"
                      buttons={profile.bindings[dirKey] || []}
                    />
                  )
                )}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
              {locked ? (
                <>
                  <Lock className="w-3 h-3 text-amber-400 shrink-0" aria-hidden="true" />
                  <span className="text-amber-300/90 font-mono">Locked · Read-only view</span>
                </>
              ) : (
                <span>
                  Tap any action below to jump straight to editing its key binding in{' '}
                  <strong className="text-emerald-300">Customize</strong>.
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div className="space-y-1.5">{leftCols.map(renderKeyRow)}</div>
          <div className="space-y-1.5">{rightCols.map(renderKeyRow)}</div>
        </div>
      </div>
    );
  }

  // Other / Custom controller visual layout (matches RoA2 Other overview)
  if (controller === 'other') {
    const leftCols: BindingActionKey[] = [
      'jump',
      'attack',
      'strong',
      'special',
      'grab',
      'shield',
      'parry',
    ];
    const rightCols: BindingActionKey[] = [
      'shortHop',
      'fullHop',
      'walkMod',
      'allTaunt',
      'modX',
      'modY',
    ];

    const renderActionTile = (action: BindingActionKey) => {
      const defBtns = defaults.bindings[action] || [];
      const curBtns = profile.bindings[action] || [];
      const changed = !areBindingsEqual(defBtns, curBtns);
      return (
        <button
          key={action}
          type="button"
          disabled={locked}
          onClick={() => !locked && onOpenCustomizeAction(action)}
          className={`w-full min-h-[38px] px-3 py-1.5 rounded-xl border flex items-center justify-between gap-2 text-left transition ${
            locked ? 'pointer-events-none cursor-default' : 'cursor-pointer'
          } ${
            changed
              ? locked
                ? 'bg-cyan-500/10 border-cyan-500/45'
                : 'bg-cyan-500/10 border-cyan-500/50 hover:border-cyan-400'
              : locked
                ? 'bg-slate-900/80 border-slate-800'
                : 'bg-slate-900/80 border-slate-800 hover:border-slate-600'
          }`}
        >
          <span className="font-mono text-[11px] font-bold uppercase text-slate-300 truncate">
            {actionLabelMap.get(action)}
          </span>
          <ButtonCapList controller="other" buttons={curBtns} />
        </button>
      );
    };

    const otherLClickAction = findActionForButton(profile.bindings, 'L-Click', 'other');
    const otherRClickAction = findActionForButton(profile.bindings, 'R-Click', 'other');

    return (
      <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-400 inline-flex items-center gap-1.5">
            {locked ? (
              <>
                <Lock className="w-3 h-3 text-amber-400 shrink-0" aria-hidden="true" />
                <span className="text-amber-300/90">Locked · Read-only view</span>
              </>
            ) : (
              'Other Controller Layout · Tap any action to edit'
            )}
          </span>
          <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-200 border border-amber-500/35">
            R-Stick: {profile.controls.rightStick}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
          <div className="px-2.5 py-1.5 rounded-xl bg-slate-900/60 border border-slate-800/80 flex items-center justify-between gap-2">
            <span className="text-slate-400">L-Stick · On Click</span>
            <span className={otherLClickAction ? 'text-cyan-200 font-bold' : 'text-slate-500'}>
              {otherLClickAction ? (actionLabelMap.get(otherLClickAction) ?? otherLClickAction).toUpperCase() : '—'}
            </span>
          </div>
          <div className="px-2.5 py-1.5 rounded-xl bg-slate-900/60 border border-slate-800/80 flex items-center justify-between gap-2">
            <span className="text-slate-400">R-Stick · On Click</span>
            <span className={otherRClickAction ? 'text-cyan-200 font-bold' : 'text-slate-500'}>
              {otherRClickAction ? (actionLabelMap.get(otherRClickAction) ?? otherRClickAction).toUpperCase() : '—'}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div className="space-y-1.5">{leftCols.map(renderActionTile)}</div>
          <div className="space-y-1.5">{rightCols.map(renderActionTile)}</div>
        </div>
      </div>
    );
  }

  // GameCube, Xbox, PlayStation, Switch Pro Interactive SVG Diagram!
  const spec = DIAGRAM_LAYOUTS[controller];
  const isRightStickSelected = selectedButton === spec.rightStickBtn;
  const isLeftClickSelected = selectedButton === spec.leftStickClickBtn;
  const isRightClickSelected = selectedButton === spec.rightStickClickBtn;

  const lsClickAction = findActionForButton(profile.bindings, spec.leftStickClickBtn, controller);
  const lsClickDefault = findActionForButton(defaults.bindings, spec.leftStickClickBtn, controller);
  const lsClickChanged = lsClickAction !== lsClickDefault;

  const rsModeChanged = profile.controls.rightStick !== defaults.controls.rightStick;
  const rsClickAction = findActionForButton(profile.bindings, spec.rightStickClickBtn, controller);
  const rsClickDefault = findActionForButton(defaults.bindings, spec.rightStickClickBtn, controller);
  const rsClickChanged = rsClickAction !== rsClickDefault;

  const displayedButtons = new Set(
    [
      ...spec.leftButtons.map((b) => b.button),
      ...spec.rightButtons.map((b) => b.button),
      spec.rightStickBtn,
      spec.leftStickClickBtn,
      spec.rightStickClickBtn,
    ].map((b) => b.toLowerCase())
  );

  // Any extra custom-bound buttons not on the main diagram (e.g., D-Pad or custom LZ)
  const extraBindings: Array<{ action: BindingActionKey; label: string; button: string }> = [];
  for (const row of CORE_BINDING_ROWS) {
    for (const btn of profile.bindings[row.key] || []) {
      if (!displayedButtons.has(btn.toLowerCase())) {
        extraBindings.push({ action: row.key, label: row.label, button: btn });
      }
    }
  }

  const renderCalloutButton = (
    item: ButtonCalloutSpec,
    side: 'left' | 'right'
  ) => {
    const curAction = findActionForButton(profile.bindings, item.button, controller);
    const defAction = findActionForButton(defaults.bindings, item.button, controller);
    const changed = curAction !== defAction;
    const active = selectedButton === item.button;
    const actionLabel = curAction ? (actionLabelMap.get(curAction) ?? curAction).toUpperCase() : '—';

    return (
      <button
        key={item.button}
        type="button"
        disabled={locked}
        aria-pressed={active}
        onClick={() => !locked && setSelectedButton(active ? null : item.button)}
        className={`w-full min-h-[34px] px-2 py-1 rounded-xl border flex items-center gap-2 transition ${
          locked ? 'pointer-events-none cursor-default' : 'cursor-pointer'
        } ${
          side === 'left' ? 'sm:flex-row-reverse sm:text-right justify-between' : 'justify-between'
        } ${
          active
            ? 'bg-cyan-500/20 border-cyan-400 ring-1 ring-cyan-400/50'
            : changed
              ? locked
                ? 'bg-cyan-500/[0.09] border-cyan-500/45'
                : 'bg-cyan-500/[0.09] border-cyan-500/45 hover:border-cyan-400'
              : locked
                ? 'bg-slate-900/75 border-slate-800/90'
                : 'bg-slate-900/75 border-slate-800/90 hover:border-slate-600'
        }`}
      >
        <span
          className={`inline-flex items-center justify-center min-w-[26px] px-1.5 py-0.5 border font-mono text-[10.5px] font-extrabold leading-tight shrink-0 ${getButtonCapStyle(
            controller,
            item.button
          )}`}
        >
          {item.button}
        </span>
        <span
          className={`font-mono text-[11px] font-extrabold tracking-wide truncate ${
            curAction
              ? changed
                ? 'text-cyan-200'
                : 'text-slate-100'
              : 'text-slate-500 font-normal'
          }`}
        >
          {actionLabel}
        </span>
      </button>
    );
  };

  const selectedCurrentAction =
    selectedButton && !isRightStickSelected
      ? findActionForButton(profile.bindings, selectedButton, controller)
      : null;
  const selectedDefaultAction =
    selectedButton && !isRightStickSelected
      ? findActionForButton(defaults.bindings, selectedButton, controller)
      : null;

  const selectedAssignTitle =
    selectedButton === spec.leftStickClickBtn
      ? spec.leftStickClickTitle
      : selectedButton === spec.rightStickClickBtn
        ? spec.rightStickClickTitle
        : selectedButton;

  return (
    <div className="space-y-3">
      <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-3.5 sm:p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
          {locked ? (
            <span className="inline-flex items-center gap-1.5 text-amber-300/90">
              <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>Locked · Read-only view</span>
            </span>
          ) : (
            <span className="text-slate-400">Tap any button on the controller to rebind it</span>
          )}
          <span className="text-slate-500 hidden sm:inline">{spec.pauseLabel}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_210px_minmax(0,1fr)] items-center gap-3">
          {/* Left Side Callouts */}
          <div className="space-y-1.5 order-2 sm:order-1">
            {spec.leftButtons.map((b) => renderCalloutButton(b, 'left'))}

            {/* Left Stick Readout + On-Click / L3 Sub-Item */}
            <div
              className={`rounded-xl border overflow-hidden transition ${
                isLeftClickSelected
                  ? 'border-cyan-400 ring-1 ring-cyan-400/50 bg-cyan-500/10'
                  : lsClickChanged
                    ? 'border-cyan-500/45 bg-slate-900/50'
                    : 'border-slate-800/80 bg-slate-900/45'
              }`}
            >
              <div className="px-2 py-1 flex items-center justify-between sm:flex-row-reverse gap-2 text-[11px] font-mono text-slate-400">
                <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] font-bold shrink-0">
                  L-Stick
                </span>
                <span className="font-bold text-slate-300">MOVE</span>
              </div>
              <button
                type="button"
                disabled={locked}
                aria-pressed={isLeftClickSelected}
                aria-label={`${spec.leftStickClickTitle}: ${
                  lsClickAction ? (actionLabelMap.get(lsClickAction) ?? lsClickAction) : 'Unbound'
                }`}
                onClick={() =>
                  !locked &&
                  setSelectedButton(isLeftClickSelected ? null : spec.leftStickClickBtn)
                }
                className={`w-full min-h-[30px] px-2 py-1 border-t border-slate-800/75 flex items-center justify-between sm:flex-row-reverse sm:text-right gap-2 transition ${
                  locked ? 'pointer-events-none cursor-default' : 'cursor-pointer'
                } ${
                  isLeftClickSelected
                    ? 'bg-cyan-500/20'
                    : lsClickChanged
                      ? locked
                        ? 'bg-cyan-500/[0.08]'
                        : 'bg-cyan-500/[0.08] hover:bg-cyan-500/15'
                      : locked
                        ? 'bg-slate-950/35'
                        : 'bg-slate-950/35 hover:bg-slate-800/55'
                }`}
              >
                <span className="inline-flex items-center sm:flex-row-reverse gap-1 shrink-0">
                  <span className="text-slate-500 text-[10px] leading-none" aria-hidden="true">
                    ↳
                  </span>
                  <span
                    className={`inline-flex items-center justify-center px-1.5 py-0.5 border font-mono text-[9.5px] font-extrabold leading-tight ${getButtonCapStyle(
                      controller,
                      spec.leftStickClickBtn
                    )}`}
                  >
                    {spec.leftStickClickLabel}
                  </span>
                </span>
                <span
                  className={`font-mono text-[10.5px] font-extrabold tracking-wide truncate ${
                    lsClickAction
                      ? lsClickChanged
                        ? 'text-cyan-200'
                        : 'text-slate-100'
                      : 'text-slate-500 font-normal'
                  }`}
                >
                  {lsClickAction
                    ? (actionLabelMap.get(lsClickAction) ?? lsClickAction).toUpperCase()
                    : '—'}
                </span>
              </button>
            </div>

            <div className="px-2 py-1 rounded-xl border border-slate-800/60 bg-slate-900/40 flex items-center justify-between sm:flex-row-reverse gap-2 text-[11px] font-mono text-slate-400">
              <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] font-bold">
                D-Pad
              </span>
              <span className="font-bold text-slate-300">
                {profile.advanced.dpadMovement ? 'MOVE' : 'TAUNT'}
              </span>
            </div>
          </div>

          {/* Center Controller SVG Silhouette */}
          <div className="flex flex-col items-center justify-center order-1 sm:order-2">
            <div className="w-52 sm:w-full max-w-[220px] aspect-[240/175]">
              <ControllerSilhouetteSvg type={controller} selectedButton={selectedButton} />
            </div>
          </div>

          {/* Right Side Callouts */}
          <div className="space-y-1.5 order-3">
            {spec.rightButtons.map((b) => renderCalloutButton(b, 'right'))}

            {/* Right Stick / C-Stick Card: Tilt Mode + On-Click / R3 Sub-Item */}
            <div
              className={`rounded-xl border overflow-hidden transition ${
                isRightStickSelected
                  ? 'border-amber-400 ring-1 ring-amber-400/50 bg-amber-500/10'
                  : isRightClickSelected
                    ? 'border-cyan-400 ring-1 ring-cyan-400/50 bg-cyan-500/10'
                    : rsModeChanged || rsClickChanged
                      ? 'border-cyan-500/45 bg-slate-900/75'
                      : 'border-slate-800/90 bg-slate-900/75'
              }`}
            >
              <button
                type="button"
                disabled={locked}
                aria-pressed={isRightStickSelected}
                onClick={() =>
                  !locked &&
                  setSelectedButton(isRightStickSelected ? null : spec.rightStickBtn)
                }
                className={`w-full min-h-[34px] px-2 py-1 flex items-center justify-between gap-2 transition ${
                  locked ? 'pointer-events-none cursor-default' : 'cursor-pointer'
                } ${
                  isRightStickSelected
                    ? 'bg-amber-500/20'
                    : rsModeChanged
                      ? locked
                        ? 'bg-cyan-500/[0.08]'
                        : 'bg-cyan-500/[0.08] hover:bg-cyan-500/15'
                      : locked
                        ? ''
                        : 'hover:bg-slate-800/60'
                }`}
              >
                <span
                  className={`inline-flex items-center justify-center px-1.5 py-0.5 border font-mono text-[10.5px] font-extrabold leading-tight shrink-0 ${getButtonCapStyle(
                    controller,
                    spec.rightStickBtn
                  )}`}
                >
                  {spec.rightStickBtn}
                </span>
                <span
                  className={`font-mono text-[11px] font-extrabold tracking-wide truncate ${
                    rsModeChanged ? 'text-cyan-200' : 'text-amber-200'
                  }`}
                >
                  {profile.controls.rightStick}
                </span>
              </button>

              <button
                type="button"
                disabled={locked}
                aria-pressed={isRightClickSelected}
                aria-label={`${spec.rightStickClickTitle}: ${
                  rsClickAction ? (actionLabelMap.get(rsClickAction) ?? rsClickAction) : 'Unbound'
                }`}
                onClick={() =>
                  !locked &&
                  setSelectedButton(isRightClickSelected ? null : spec.rightStickClickBtn)
                }
                className={`w-full min-h-[30px] px-2 py-1 border-t border-slate-800/75 flex items-center justify-between gap-2 transition ${
                  locked ? 'pointer-events-none cursor-default' : 'cursor-pointer'
                } ${
                  isRightClickSelected
                    ? 'bg-cyan-500/20'
                    : rsClickChanged
                      ? locked
                        ? 'bg-cyan-500/[0.08]'
                        : 'bg-cyan-500/[0.08] hover:bg-cyan-500/15'
                      : locked
                        ? 'bg-slate-950/35'
                        : 'bg-slate-950/35 hover:bg-slate-800/55'
                }`}
              >
                <span className="inline-flex items-center gap-1 shrink-0">
                  <span className="text-slate-500 text-[10px] leading-none" aria-hidden="true">
                    ↳
                  </span>
                  <span
                    className={`inline-flex items-center justify-center px-1.5 py-0.5 border font-mono text-[9.5px] font-extrabold leading-tight ${getButtonCapStyle(
                      controller,
                      spec.rightStickClickBtn
                    )}`}
                  >
                    {spec.rightStickClickLabel}
                  </span>
                </span>
                <span
                  className={`font-mono text-[10.5px] font-extrabold tracking-wide truncate ${
                    rsClickAction
                      ? rsClickChanged
                        ? 'text-cyan-200'
                        : 'text-slate-100'
                      : 'text-slate-500 font-normal'
                  }`}
                >
                  {rsClickAction
                    ? (actionLabelMap.get(rsClickAction) ?? rsClickAction).toUpperCase()
                    : '—'}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Extra custom-bound buttons not shown on main silhouette */}
        {extraBindings.length > 0 && (
          <div className="pt-2 border-t border-slate-800/75 flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10px] uppercase text-slate-500 mr-1">Extra:</span>
            {extraBindings.map((ex, i) => (
              <button
                key={`${ex.action}-${ex.button}-${i}`}
                type="button"
                disabled={locked}
                onClick={() => !locked && setSelectedButton(ex.button)}
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-cyan-500/10 border border-cyan-500/40 font-mono text-[10.5px] text-cyan-200 ${
                  locked ? 'pointer-events-none cursor-default' : 'cursor-pointer hover:border-cyan-400'
                }`}
              >
                <span className="font-extrabold">{ex.button}</span>
                <span className="text-slate-400">→</span>
                <span>{ex.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Native Top-Layer Bottom Sheet (mobile) / Centered Popup (desktop) for 1-Tap Rebinding */}
      <dialog
        ref={sheetRef}
        aria-labelledby="controllerRebindSheetTitle"
        onCancel={(e) => {
          e.stopPropagation();
        }}
        onClose={(e) => {
          e.stopPropagation();
          setDragOffsetY(0);
          setSelectedButton(null);
        }}
        className="lab-sheet"
        {...({ closedby: 'any' } as Record<string, string>)}
      >
        {selectedButton && (
          <div
            onTouchStart={handleSheetTouchStart}
            onTouchMove={handleSheetTouchMove}
            onTouchEnd={handleSheetTouchEnd}
            style={dragOffsetY > 0 ? { transform: `translateY(${dragOffsetY}px)` } : undefined}
            className="flex flex-col max-h-[82dvh] transition-transform duration-150"
          >
            {/* Mobile drag handle */}
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
              <span className="w-10 h-1 rounded-full bg-slate-700" />
            </div>

            {isRightStickSelected ? (
              <>
                <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`px-2 py-0.5 border font-mono text-xs font-extrabold shrink-0 ${getButtonCapStyle(
                        controller,
                        spec.rightStickBtn
                      )}`}
                    >
                      {spec.rightStickBtn}
                    </span>
                    <div className="min-w-0">
                      <h1
                        id="controllerRebindSheetTitle"
                        className="text-sm font-extrabold text-slate-100 truncate"
                      >
                        Right Stick Mode
                      </h1>
                      <p className="font-mono text-[10.5px] text-slate-400">
                        Default: {defaults.controls.rightStick}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedButton(null)}
                    aria-label="Close right stick picker"
                    className="min-w-[40px] min-h-[40px] rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer shrink-0"
                  >
                    <X className="w-5 h-5" aria-hidden="true" />
                  </button>
                </div>

                <div className="p-4 space-y-3 overflow-y-auto thin-scroll">
                  <div
                    role="group"
                    aria-label="Right Stick Mode"
                    className="grid grid-cols-2 sm:grid-cols-3 gap-2"
                  >
                    {RIGHT_STICK_OPTIONS.map((opt) => {
                      const active = profile.controls.rightStick === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            onChangeRightStick(opt);
                            setSelectedButton(null);
                          }}
                          className={`min-h-[44px] px-3 rounded-xl border font-mono text-xs font-extrabold transition cursor-pointer ${
                            active
                              ? 'bg-amber-500/20 border-amber-400 text-amber-100 shadow-sm'
                              : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  {profile.controls.rightStick !== defaults.controls.rightStick && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!sheetResetConfirm) {
                          setSheetResetConfirm(true);
                          return;
                        }
                        onChangeRightStick(defaults.controls.rightStick);
                        setSheetResetConfirm(false);
                        setSelectedButton(null);
                      }}
                      className={`w-full min-h-[42px] px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
                        sheetResetConfirm
                          ? 'bg-rose-600 border-rose-400 text-white'
                          : 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/35 text-rose-300'
                      }`}
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {sheetResetConfirm
                          ? `Confirm Reset ${spec.rightStickBtn}?`
                          : `Reset ${spec.rightStickBtn}`}
                      </span>
                    </button>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`px-2 py-0.5 border font-mono text-xs font-extrabold shrink-0 ${getButtonCapStyle(
                        controller,
                        selectedButton
                      )}`}
                    >
                      {selectedButton}
                    </span>
                    <div className="min-w-0">
                      <h1
                        id="controllerRebindSheetTitle"
                        className="text-sm font-extrabold text-slate-100 truncate"
                      >
                        Assign {selectedAssignTitle}
                      </h1>
                      <p className="font-mono text-[10.5px] text-slate-400 truncate">
                        Default:{' '}
                        {selectedDefaultAction
                          ? actionLabelMap.get(selectedDefaultAction)
                          : 'Unbound'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedButton(null)}
                    aria-label={`Close ${selectedButton} binding picker`}
                    className="min-w-[40px] min-h-[40px] rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer shrink-0"
                  >
                    <X className="w-5 h-5" aria-hidden="true" />
                  </button>
                </div>

                <div className="p-4 space-y-3 overflow-y-auto thin-scroll">
                  <div className="grid grid-cols-2 gap-2">
                    {CORE_BINDING_ROWS.map((row) => {
                      const active = selectedCurrentAction === row.key;
                      const currentBtns = profile.bindings[row.key] || [];
                      return (
                        <button
                          key={row.key}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            onAssignButton(selectedButton, active ? null : row.key);
                            setSelectedButton(null);
                          }}
                          className={`min-h-[44px] px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition cursor-pointer ${
                            active
                              ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100 shadow-sm'
                              : 'bg-slate-950 border-slate-800 text-slate-200 hover:border-slate-600 hover:text-white'
                          }`}
                        >
                          <span className="text-xs font-bold truncate">{row.label}</span>
                          <span
                            className={`font-mono text-[10px] shrink-0 truncate max-w-[68px] ${
                              active ? 'text-cyan-200 font-bold' : 'text-slate-500'
                            }`}
                          >
                            {currentBtns.length > 0 ? currentBtns.join(' · ') : '—'}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {(selectedCurrentAction !== selectedDefaultAction || selectedCurrentAction !== null) && (
                    <div className="pt-1 flex items-center gap-2">
                      {selectedCurrentAction !== selectedDefaultAction && (
                        <button
                          type="button"
                          onClick={() => {
                            if (!sheetResetConfirm) {
                              setSheetResetConfirm(true);
                              return;
                            }
                            onAssignButton(selectedButton, selectedDefaultAction);
                            setSheetResetConfirm(false);
                            setSelectedButton(null);
                          }}
                          className={`flex-1 min-h-[42px] px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
                            sheetResetConfirm
                              ? 'bg-rose-600 border-rose-400 text-white'
                              : 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/35 text-rose-300'
                          }`}
                        >
                          <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">
                            {sheetResetConfirm
                              ? `Confirm Reset ${selectedButton}?`
                              : `Reset ${selectedButton}`}
                          </span>
                        </button>
                      )}
                      {selectedCurrentAction !== null && (
                        <button
                          type="button"
                          onClick={() => {
                            onAssignButton(selectedButton, null);
                            setSelectedButton(null);
                          }}
                          className="min-h-[42px] px-3.5 rounded-xl border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-200 text-xs font-bold transition cursor-pointer shrink-0"
                        >
                          Unbind
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </dialog>
    </div>
  );
}
