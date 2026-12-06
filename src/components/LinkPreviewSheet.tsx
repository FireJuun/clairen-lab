import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, ExternalLink, FileSpreadsheet, Play, Shield, X } from 'lucide-react';
import { SOURCE_CATEGORY_META } from './SourceBadge';
import { classifyLinkSource } from '../lib/markdownLinks';
import { useLabStore } from '../store/useLabStore';
import type { LinkAnchorRect } from '../types/matchup';

let cachedDisplayTransitionSupport: boolean | undefined;

function canTransitionDisplay(): boolean {
  if (cachedDisplayTransitionSupport !== undefined) return cachedDisplayTransitionSupport;
  if (
    typeof window === 'undefined' ||
    !window.CSS?.supports?.('transition-behavior', 'allow-discrete') ||
    !document.body
  ) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  cachedDisplayTransitionSupport = getComputedStyle(probe).display === 'block';
  probe.remove();
  return cachedDisplayTransitionSupport;
}

function supportsTopLayerExit(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.CSS?.supports?.('overlay', 'auto')) &&
    canTransitionDisplay()
  );
}

function computeDesktopPopoverPosition(anchor: LinkAnchorRect): {
  top: number;
  left: number;
  width: number;
} {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const width = Math.min(368, vw - 24);
  const estimatedHeight = 290;
  const gap = 8;
  const pad = 12;

  // Align right edge of popover with right edge of chip (since chips are right-justified)
  let left = anchor.right - width;
  if (left < pad) left = Math.max(pad, anchor.left);
  if (left + width > vw - pad) left = vw - width - pad;

  let top = anchor.bottom + gap;
  if (top + estimatedHeight > vh - pad && anchor.top - gap - estimatedHeight > pad) {
    top = anchor.top - gap - estimatedHeight;
  } else if (top + estimatedHeight > vh - pad) {
    top = Math.max(pad, vh - estimatedHeight - pad);
  }

  return { top, left, width };
}

export function LinkPreviewSheet() {
  const payload = useLabStore((s) => s.activeLinkPreview);
  const closeLinkPreview = useLabStore((s) => s.closeLinkPreview);
  const directLinks = useLabStore((s) => s.directLinks);
  const setDirectLinks = useLabStore((s) => s.setDirectLinks);
  const showToast = useLabStore((s) => s.showToast);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const desktopPopoverRef = useRef<HTMLDialogElement>(null);
  const dragStartYRef = useRef<number | null>(null);
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 640 : false
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 640px)');
    const onChange = () => setIsDesktop(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const useDesktopPopover = Boolean(isDesktop && payload?.anchorRect);

  // Keep last payload rendered briefly during closing animation
  const lastPayloadRef = useRef(payload);
  if (payload) {
    lastPayloadRef.current = payload;
  }
  const active = payload ?? lastPayloadRef.current;

  const animateCloseMobile = useCallback(async () => {
    const dialog = dialogRef.current;
    if (!dialog || !dialog.open) {
      closeLinkPreview();
      return;
    }
    if (!supportsTopLayerExit()) {
      dialog.setAttribute('data-closing', '');
      const animations = dialog.getAnimations({ subtree: true });
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((r) => window.setTimeout(r, 400)),
        ]);
      }
      if (!dialog.hasAttribute('data-closing')) return;
      dialog.removeAttribute('data-closing');
    }
    dialog.close();
  }, [closeLinkPreview]);

  const dismiss = useCallback(() => {
    if (useDesktopPopover) {
      const pop = desktopPopoverRef.current;
      if (pop?.matches?.(':popover-open')) {
        try {
          pop.hidePopover();
        } catch {
          // ignore
        }
      }
      closeLinkPreview();
      return;
    }
    void animateCloseMobile();
  }, [useDesktopPopover, closeLinkPreview, animateCloseMobile]);

  // Mobile modal bottom sheet lifecycle
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (payload && !useDesktopPopover && !dialog.open) {
      dialog.removeAttribute('data-closing');
      setDragOffsetY(0);
      dialog.showModal();
    } else if ((!payload || useDesktopPopover) && dialog.open) {
      void animateCloseMobile();
    }
  }, [payload, useDesktopPopover, animateCloseMobile]);

  // Desktop non-blocking top-layer popover lifecycle (Rule 2: <dialog popover="auto">)
  const hasNativePopover =
    typeof HTMLElement !== 'undefined' && Object.hasOwn(HTMLElement.prototype, 'popover');

  useEffect(() => {
    const pop = desktopPopoverRef.current;
    if (!pop || !hasNativePopover) return;

    if (payload && useDesktopPopover) {
      if (!pop.matches(':popover-open')) {
        try {
          pop.showPopover();
        } catch {
          // ignore
        }
      }
    } else if (pop.matches(':popover-open')) {
      try {
        pop.hidePopover();
      } catch {
        // ignore
      }
    }
  }, [payload, useDesktopPopover, hasNativePopover]);

  // Sync native popover light-dismiss / Esc close back to Zustand state
  useEffect(() => {
    const pop = desktopPopoverRef.current;
    if (!pop || !hasNativePopover) return;
    const onToggle = (e: Event) => {
      const toggleEvt = e as Event & { newState?: string };
      if (toggleEvt.newState === 'closed' && useLabStore.getState().activeLinkPreview) {
        closeLinkPreview();
      }
    };
    pop.addEventListener('toggle', onToggle);
    return () => pop.removeEventListener('toggle', onToggle);
  }, [hasNativePopover, closeLinkPreview]);

  // Fallback outside-click + Esc dismiss for desktop popover when native popover isn't supported
  useEffect(() => {
    if (!payload || !useDesktopPopover || hasNativePopover) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLinkPreview();
    };
    const onPointerDown = (e: PointerEvent) => {
      if (desktopPopoverRef.current && !desktopPopoverRef.current.contains(e.target as Node)) {
        closeLinkPreview();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [payload, useDesktopPopover, hasNativePopover, closeLinkPreview]);

  // Route native cancel (Esc / closedby light-dismiss) through animated exit fallback on mobile
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const onCancel = (e: Event) => {
      if (!supportsTopLayerExit()) {
        e.preventDefault();
        void animateCloseMobile();
      }
    };
    dialog.addEventListener('cancel', onCancel);
    return () => dialog.removeEventListener('cancel', onCancel);
  }, [animateCloseMobile]);

  // Light-dismiss fallback for browsers without native closedby="any" (e.g., Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype) {
      return;
    }

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        void animateCloseMobile();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, [animateCloseMobile]);

  // Swipe-down-to-close gesture for mobile bottom sheet
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    dragStartYRef.current = e.touches[0].clientY;
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (dragStartYRef.current === null || e.touches.length !== 1) return;
    const delta = e.touches[0].clientY - dragStartYRef.current;
    if (delta > 0) {
      setDragOffsetY(Math.min(delta, 220));
    }
  };

  const handleTouchEnd = () => {
    if (dragStartYRef.current === null) return;
    dragStartYRef.current = null;
    if (dragOffsetY > 72) {
      setDragOffsetY(0);
      void animateCloseMobile();
    } else {
      setDragOffsetY(0);
    }
  };

  const meta = active ? classifyLinkSource(active.url, active.label) : null;

  const desktopCoords = useMemo(() => {
    if (!payload?.anchorRect) return null;
    return computeDesktopPopoverPosition(payload.anchorRect);
  }, [payload?.anchorRect]);

  const renderSourceIcon = () => {
    if (!meta) return null;
    if (meta.kind === 'wiki') return <BookOpen className="w-4 h-4 text-sky-300" aria-hidden="true" />;
    if (meta.kind === 'sheet') {
      return meta.sourceType.toLowerCase().includes('shield') ? (
        <Shield className="w-4 h-4 text-amber-300" aria-hidden="true" />
      ) : (
        <FileSpreadsheet className="w-4 h-4 text-emerald-300" aria-hidden="true" />
      );
    }
    if (meta.kind === 'vods' || meta.kind === 'video') {
      return <Play className="w-4 h-4 text-purple-300" aria-hidden="true" />;
    }
    return <ExternalLink className="w-4 h-4 text-sky-300" aria-hidden="true" />;
  };

  const handleDirectToggle = (checked: boolean) => {
    setDirectLinks(checked);
    showToast(
      checked
        ? 'Direct links enabled — taps open immediately in a new tab.'
        : 'Sources drawer re-enabled for citation chips.'
    );
  };

  const renderSheetBody = (compact: boolean, titleId: string) => {
    if (!active || !meta) return null;
    const providerPill = `${meta.provider} · ${meta.domain}`;

    return (
      <>
        {/* Header: Simple "Sources" Title + Close Button */}
        <div
          className={`${
            compact ? 'px-3.5 py-2.5' : 'px-4 py-3'
          } border-b border-slate-800 flex items-center justify-between gap-2`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`${
                compact ? 'w-8 h-8 rounded-lg' : 'w-9 h-9 rounded-xl'
              } bg-sky-500/15 border border-sky-500/35 flex items-center justify-center shrink-0`}
            >
              {renderSourceIcon()}
            </span>
            <div className="min-w-0">
              {compact ? (
                <h2 id={titleId} className="font-bold text-sm text-slate-100 leading-tight">
                  Sources
                </h2>
              ) : (
                <h1 id={titleId} className="font-bold text-base text-slate-100 leading-tight">
                  Sources
                </h1>
              )}
              <div className="text-[11px] font-mono text-sky-400 truncate">{active.label}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Close sources"
            className={`${
              compact ? 'min-w-[34px] min-h-[34px] rounded-lg' : 'min-w-[44px] min-h-[44px] rounded-xl'
            } bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center shrink-0 transition`}
          >
            <X className={compact ? 'w-4 h-4' : 'w-5 h-5'} aria-hidden="true" />
          </button>
        </div>

        {/* Body: Rule Context + Source Pill + Actions */}
        <div
          className={`${
            compact ? 'p-3.5 space-y-3' : 'p-4 space-y-3.5'
          } overflow-y-auto thin-scroll`}
        >
          {/* Source Name, Category & Patch Pills */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold px-2.5 py-1 rounded-full bg-sky-500/10 text-sky-300 border border-sky-500/30 max-w-full">
              <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" aria-hidden="true" />
              <span className="truncate">{providerPill}</span>
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {active.category && (
                <span className="text-[10.5px] font-mono font-bold px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-slate-200">
                  {SOURCE_CATEGORY_META[active.category].badge}
                </span>
              )}
              {active.patch && (
                <span className="text-[10.5px] font-mono font-bold px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/35 text-amber-200 tabular-nums">
                  Patch {active.patch}
                </span>
              )}
              {!active.category && (
                <span className="text-[10.5px] font-mono text-slate-400 truncate">
                  {meta.sourceType}
                </span>
              )}
            </div>
          </div>

          {(active.author || active.authorRank) && (
            <div className="text-[11px] font-mono text-slate-300 flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-950/70 border border-slate-800/80">
              <span className="text-slate-400">Credit:</span>
              <span className="font-bold text-slate-100">{active.author || 'Community'}</span>
              {active.authorRank && (
                <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-200 border border-cyan-500/35 text-[10px]">
                  {active.authorRank}
                </span>
              )}
            </div>
          )}

          {/* Rule Context */}
          {(active.contextTitle || active.contextExcerpt) && (
            <div className="bg-slate-950/85 border border-slate-800 rounded-xl p-3 space-y-1.5">
              {active.contextTitle && (
                <div className="text-xs font-bold text-cyan-200">{active.contextTitle}</div>
              )}
              {active.contextExcerpt && (
                <p className="text-xs text-slate-200 leading-relaxed line-clamp-4">
                  {active.contextExcerpt}
                </p>
              )}
            </div>
          )}

          {/* Actions: Open External Source & Dismiss */}
          <div className="flex flex-col sm:flex-row gap-2">
            <a
              href={active.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={dismiss}
              className={`flex-1 ${
                compact ? 'min-h-[40px] text-xs' : 'min-h-[46px] text-sm'
              } px-3.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/55 text-sky-100 font-bold flex items-center justify-center gap-1.5 transition`}
            >
              <span>Open External Source</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={dismiss}
              className={`${
                compact ? 'min-h-[40px] text-xs' : 'min-h-[46px] text-sm'
              } px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold flex items-center justify-center transition`}
            >
              Dismiss
            </button>
          </div>

          {/* Compact Power-User Toggle */}
          <label className="flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg bg-slate-950/60 border border-slate-800/80 cursor-pointer select-none">
            <span className="text-[11px] text-slate-400">
              Always open links directly in new tab
            </span>
            <input
              type="checkbox"
              checked={directLinks}
              onChange={(e) => handleDirectToggle(e.target.checked)}
              className="w-3.5 h-3.5 accent-sky-400 rounded shrink-0 cursor-pointer"
            />
          </label>
        </div>
      </>
    );
  };

  return (
    <>
      {/* Mobile Bottom Sheet (< 640px) or Modal Fallback */}
      <dialog
        ref={dialogRef}
        aria-labelledby="sourcesSheetTitle"
        onClose={() => {
          setDragOffsetY(0);
          if (!useDesktopPopover) {
            closeLinkPreview();
          }
        }}
        style={
          dragOffsetY > 0
            ? { transform: `translateY(${dragOffsetY}px)`, transition: 'none' }
            : undefined
        }
        className="lab-sheet w-full sm:max-w-md"
        {...({ closedby: 'any' } as Record<string, string>)}
      >
        <div
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="flex flex-col"
        >
          {/* Mobile Swipe Handle */}
          <div className="sm:hidden flex justify-center pt-2.5 pb-1 cursor-grab" aria-hidden="true">
            <span className="w-10 h-1.5 rounded-full bg-slate-700" />
          </div>
          {renderSheetBody(false, 'sourcesSheetTitle')}
        </div>
      </dialog>

      {/* Desktop Non-Blocking Anchored Popover (>= 640px) */}
      <dialog
        ref={desktopPopoverRef}
        popover={hasNativePopover ? 'auto' : undefined}
        open={!hasNativePopover && Boolean(payload && useDesktopPopover)}
        aria-labelledby="sourcesPopoverTitle"
        style={
          desktopCoords
            ? {
                position: 'fixed',
                top: `${desktopCoords.top}px`,
                left: `${desktopCoords.left}px`,
                width: `${desktopCoords.width}px`,
                margin: 0,
              }
            : undefined
        }
        className="sources-desktop-popover"
      >
        {payload && useDesktopPopover && renderSheetBody(true, 'sourcesPopoverTitle')}
      </dialog>
    </>
  );
}
