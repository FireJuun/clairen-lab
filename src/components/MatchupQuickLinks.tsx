import React, { useId, useMemo, useRef, useState } from 'react';
import { BookOpen, ChevronDown, ExternalLink, Shield, Table2, Video } from 'lucide-react';
import { classifyLinkSource } from '../lib/markdownLinks';
import type { MatchupLinks } from '../types/matchup';

interface QuickLinkItem {
  key: keyof MatchupLinks;
  label: string;
  url: string;
  accentCls: string;
  icon: React.ReactNode;
}

export function MatchupQuickLinks({
  links,
  rivalName,
}: {
  links?: MatchupLinks;
  rivalName: string;
}) {
  const popoverId = useId();
  const popoverRef = useRef<HTMLDivElement>(null);
  const [fallbackOpen, setFallbackOpen] = useState(false);

  const items = useMemo<QuickLinkItem[]>(() => {
    if (!links) return [];
    const list: QuickLinkItem[] = [];

    if (links.dragdownCounterplay?.trim()) {
      list.push({
        key: 'dragdownCounterplay',
        label: 'Dragdown Wiki',
        url: links.dragdownCounterplay.trim(),
        accentCls: 'text-sky-300 border-sky-500/35 hover:border-sky-400/70 hover:bg-sky-500/10',
        icon: <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      });
    }

    if (links.vods?.trim()) {
      list.push({
        key: 'vods',
        label: 'Match VODs',
        url: links.vods.trim(),
        accentCls:
          'text-purple-300 border-purple-500/35 hover:border-purple-400/70 hover:bg-purple-500/10',
        icon: <Video className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      });
    }

    if (links.throwRoutesSheet?.trim()) {
      list.push({
        key: 'throwRoutesSheet',
        label: 'Throw Routes (v1.6.0)',
        url: links.throwRoutesSheet.trim(),
        accentCls:
          'text-emerald-300 border-emerald-500/35 hover:border-emerald-400/70 hover:bg-emerald-500/10',
        icon: <Table2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      });
    }

    if (links.shieldExplodeSheet?.trim()) {
      list.push({
        key: 'shieldExplodeSheet',
        label: 'Shield Safety',
        url: links.shieldExplodeSheet.trim(),
        accentCls:
          'text-amber-300 border-amber-500/35 hover:border-amber-400/70 hover:bg-amber-500/10',
        icon: <Shield className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      });
    }

    return list;
  }, [links]);

  if (!items.length) return null;

  const hasNativePopover =
    typeof HTMLElement !== 'undefined' && Object.hasOwn(HTMLElement.prototype, 'popover');

  const closeMenu = () => {
    if (hasNativePopover) {
      try {
        popoverRef.current?.hidePopover?.();
      } catch {
        // ignore if already closed
      }
    } else {
      setFallbackOpen(false);
    }
  };

  return (
    <div className="flex items-center" data-no-swipe="">
      {/* Desktop & Tablet "Sources & VODs" Quick-Access Bar */}
      <div
        aria-label={`${rivalName} Sources & VODs`}
        className="hidden sm:flex flex-wrap items-center gap-1.5"
      >
        <span className="hidden xl:inline text-[10px] font-mono uppercase tracking-wider text-slate-500 font-bold mr-0.5">
          Sources &amp; VODs
        </span>
        {items.map((item) => (
          <a
            key={item.key}
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`min-h-[36px] px-2.5 rounded-xl bg-slate-950/90 border text-xs font-semibold flex items-center gap-1.5 transition ${item.accentCls}`}
          >
            {item.icon}
            <span>{item.label}</span>
          </a>
        ))}
      </div>

      {/* Mobile Compact "Sources" Dropdown Trigger + Viewport-Aware Popover */}
      <div className="sm:hidden relative">
        <button
          type="button"
          popoverTarget={hasNativePopover ? popoverId : undefined}
          onClick={hasNativePopover ? undefined : () => setFallbackOpen((o) => !o)}
          aria-expanded={hasNativePopover ? undefined : fallbackOpen}
          className="min-h-[38px] px-3 rounded-xl bg-slate-950 border border-slate-700/90 hover:border-sky-500/60 text-xs font-semibold text-sky-200 flex items-center gap-1.5 transition active:scale-[0.98]"
        >
          <BookOpen className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
          <span>Sources</span>
          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 tabular-nums">
            {items.length}
          </span>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
        </button>

        {hasNativePopover ? (
          <div
            ref={popoverRef}
            id={popoverId}
            popover="auto"
            className="resources-popover"
            aria-label={`${rivalName} Sources & VODs`}
          >
            <div className="px-3.5 py-2.5 border-b border-slate-800 bg-slate-950/80 flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-sky-300">
                Sources &amp; VODs
              </span>
              <span className="text-[11px] font-mono text-slate-400">{rivalName}</span>
            </div>
            <div className="p-1.5 space-y-1">
              {items.map((item) => {
                const { provider, domain } = classifyLinkSource(item.url, item.label);
                return (
                  <a
                    key={item.key}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={closeMenu}
                    className="min-h-[44px] px-3 py-2 rounded-xl hover:bg-slate-800/80 active:bg-slate-800 flex items-center justify-between gap-3 transition"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={item.accentCls.split(' ')[0]}>{item.icon}</span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-100 truncate">
                          {item.label}
                        </div>
                        <div className="text-[10.5px] font-mono text-slate-400 truncate">
                          {provider} · {domain}
                        </div>
                      </div>
                    </div>
                    <ExternalLink
                      className="w-3.5 h-3.5 text-slate-400 shrink-0"
                      aria-hidden="true"
                    />
                  </a>
                );
              })}
            </div>
          </div>
        ) : (
          fallbackOpen && (
            <div className="absolute right-0 mt-1.5 z-50 w-64 rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-slate-800 bg-slate-950/80 flex items-center justify-between">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-sky-300">
                  Sources &amp; VODs
                </span>
                <button
                  type="button"
                  onClick={closeMenu}
                  className="text-xs text-slate-400 hover:text-white px-1.5 py-0.5"
                >
                  Close
                </button>
              </div>
              <div className="p-1.5 space-y-1">
                {items.map((item) => (
                  <a
                    key={item.key}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={closeMenu}
                    className="min-h-[44px] px-3 py-2 rounded-xl hover:bg-slate-800 flex items-center justify-between gap-2 text-xs font-semibold text-slate-100"
                  >
                    <span className="flex items-center gap-2">
                      <span className={item.accentCls.split(' ')[0]}>{item.icon}</span>
                      <span>{item.label}</span>
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}
