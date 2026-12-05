import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, ExternalLink, FileSpreadsheet, Play, Shield, X } from 'lucide-react';
import { classifyLinkSource } from '../lib/markdownLinks';
import { useLabStore } from '../store/useLabStore';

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

export function LinkPreviewSheet() {
  const payload = useLabStore((s) => s.activeLinkPreview);
  const closeLinkPreview = useLabStore((s) => s.closeLinkPreview);
  const directLinks = useLabStore((s) => s.directLinks);
  const setDirectLinks = useLabStore((s) => s.setDirectLinks);
  const showToast = useLabStore((s) => s.showToast);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const dragStartYRef = useRef<number | null>(null);
  const [dragOffsetY, setDragOffsetY] = useState(0);

  // Keep last payload rendered briefly during closing animation
  const lastPayloadRef = useRef(payload);
  if (payload) {
    lastPayloadRef.current = payload;
  }
  const active = payload ?? lastPayloadRef.current;

  const animateClose = useCallback(async () => {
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

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (payload && !dialog.open) {
      dialog.removeAttribute('data-closing');
      setDragOffsetY(0);
      dialog.showModal();
    } else if (!payload && dialog.open) {
      void animateClose();
    }
  }, [payload, animateClose]);

  // Route native cancel (Esc / closedby light-dismiss) through animated exit fallback
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const onCancel = (e: Event) => {
      if (!supportsTopLayerExit()) {
        e.preventDefault();
        void animateClose();
      }
    };
    dialog.addEventListener('cancel', onCancel);
    return () => dialog.removeEventListener('cancel', onCancel);
  }, [animateClose]);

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
        void animateClose();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, [animateClose]);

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
      void animateClose();
    } else {
      setDragOffsetY(0);
    }
  };

  const meta = active ? classifyLinkSource(active.url, active.label) : null;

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
    if (meta.kind === 'vods') return <Play className="w-4 h-4 text-purple-300" aria-hidden="true" />;
    return <ExternalLink className="w-4 h-4 text-sky-300" aria-hidden="true" />;
  };

  const handleDirectToggle = (checked: boolean) => {
    setDirectLinks(checked);
    showToast(
      checked
        ? 'Direct links enabled — taps open immediately in a new tab.'
        : 'Details on Demand drawer re-enabled for in-line links.'
    );
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="linkPreviewTitle"
      onClose={() => {
        setDragOffsetY(0);
        closeLinkPreview();
      }}
      style={
        dragOffsetY > 0
          ? { transform: `translateY(${dragOffsetY}px)`, transition: 'none' }
          : undefined
      }
      className="lab-sheet w-full sm:max-w-md"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {active && meta && (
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

          {/* Header: Source Type + Close */}
          <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-500/35 flex items-center justify-center shrink-0">
                {renderSourceIcon()}
              </span>
              <div className="min-w-0">
                <div className="text-[10.5px] font-mono uppercase tracking-wider text-sky-400 font-bold">
                  Details on Demand
                </div>
                <h2
                  id="linkPreviewTitle"
                  className="font-bold text-sm sm:text-base text-slate-100 truncate"
                >
                  {meta.sourceType}
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void animateClose()}
              aria-label="Close source preview"
              className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center shrink-0 transition"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Body: Anchor Context + Domain Pill */}
          <div className="p-4 space-y-3.5 overflow-y-auto thin-scroll">
            <div className="bg-slate-950/85 border border-slate-800 rounded-xl p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400">
                  Anchor Context
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-300 border border-sky-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-sky-400" aria-hidden="true" />
                  {meta.domain}
                </span>
              </div>

              {active.contextTitle && (
                <div className="text-xs font-bold text-cyan-200">{active.contextTitle}</div>
              )}

              {active.contextExcerpt && (
                <p className="text-xs sm:text-[13px] text-slate-200 leading-relaxed line-clamp-4">
                  {active.contextExcerpt}
                </p>
              )}

              <div className="pt-1.5 border-t border-slate-800/80 flex items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
                <span className="truncate" title={active.url}>
                  Citation: <span className="text-slate-200">{active.label}</span>
                </span>
              </div>
            </div>

            {/* Primary & Secondary Actions */}
            <div className="flex flex-col sm:flex-row gap-2">
              <a
                href={active.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => void animateClose()}
                className="flex-1 min-h-[46px] px-4 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/55 text-sky-100 font-bold text-sm flex items-center justify-center gap-2 transition"
              >
                <span>Open External Source</span>
                <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={() => void animateClose()}
                className="min-h-[46px] px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-sm flex items-center justify-center transition"
              >
                Close / Dismiss
              </button>
            </div>

            {/* Power-User Preference Toggle */}
            <label className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-slate-950/60 border border-slate-800/90 cursor-pointer select-none">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-200">
                  Always open links directly in new tab
                </div>
                <div className="text-[11px] text-slate-400">
                  Skip this preview drawer (also works anytime via Ctrl/Cmd-click or long-press)
                </div>
              </div>
              <input
                type="checkbox"
                checked={directLinks}
                onChange={(e) => handleDirectToggle(e.target.checked)}
                className="w-4 h-4 accent-sky-400 rounded shrink-0 cursor-pointer"
              />
            </label>
          </div>
        </div>
      )}
    </dialog>
  );
}
