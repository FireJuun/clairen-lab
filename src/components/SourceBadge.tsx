import React, { useRef } from 'react';
import { BookOpen, CheckCircle2, FileSpreadsheet, Play, Sparkles, Video } from 'lucide-react';
import { classifyLinkSource } from '../lib/markdownLinks';
import { useLabStore } from '../store/useLabStore';
import type { SourceCategory, SourceRef } from '../types/matchup';

const LONG_PRESS_MS = 520;

export const SOURCE_CATEGORY_META: Record<
  SourceCategory,
  { badge: string; toneCls: string }
> = {
  top_player: {
    badge: 'Top Player',
    toneCls:
      'bg-purple-500/15 text-purple-200 border-purple-500/40 hover:bg-purple-500/25 hover:border-purple-400/70',
  },
  discord: {
    badge: 'Clairen Discord',
    toneCls:
      'bg-indigo-500/15 text-indigo-200 border-indigo-500/40 hover:bg-indigo-500/25 hover:border-indigo-400/70',
  },
  vod_review: {
    badge: 'VOD Review',
    toneCls:
      'bg-amber-500/15 text-amber-200 border-amber-500/40 hover:bg-amber-500/25 hover:border-amber-400/70',
  },
  dragdown: {
    badge: 'Dragdown Wiki',
    toneCls:
      'bg-sky-500/15 text-sky-200 border-sky-500/40 hover:bg-sky-500/25 hover:border-sky-400/70',
  },
  sheet: {
    badge: 'Community Sheet',
    toneCls:
      'bg-emerald-500/15 text-emerald-200 border-emerald-500/40 hover:bg-emerald-500/25 hover:border-emerald-400/70',
  },
  community_approved: {
    badge: 'Verified Submission',
    toneCls:
      'bg-cyan-500/15 text-cyan-200 border-cyan-500/40 hover:bg-cyan-500/25 hover:border-cyan-400/70',
  },
};

function renderCategoryIcon(source: SourceRef): React.ReactNode {
  const linkMeta = classifyLinkSource(source.url, source.label);
  if (linkMeta.kind === 'video') {
    return <Play className="w-3 h-3 shrink-0 fill-current" aria-hidden="true" />;
  }
  switch (source.category) {
    case 'dragdown':
      return <BookOpen className="w-3 h-3 shrink-0" aria-hidden="true" />;
    case 'sheet':
      return <FileSpreadsheet className="w-3 h-3 shrink-0" aria-hidden="true" />;
    case 'vod_review':
      return <Video className="w-3 h-3 shrink-0" aria-hidden="true" />;
    case 'community_approved':
      return <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />;
    default:
      return <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />;
  }
}

interface SourceBadgeProps {
  source: SourceRef;
  contextTitle?: string;
  contextExcerpt?: string;
  compact?: boolean;
  className?: string;
}

export function SourceBadge({
  source,
  contextTitle,
  contextExcerpt,
  compact = false,
  className = '',
}: SourceBadgeProps) {
  const directLinks = useLabStore((s) => s.directLinks);
  const openLinkPreview = useLabStore((s) => s.openLinkPreview);
  const showToast = useLabStore((s) => s.showToast);

  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef(false);

  const catMeta = SOURCE_CATEGORY_META[source.category];
  const linkMeta = classifyLinkSource(source.url, source.label);

  const openExternal = () => {
    window.open(source.url, '_blank', 'noopener,noreferrer');
  };

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== 'touch') return;
    longPressTriggeredRef.current = false;
    clearLongPress();
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTriggeredRef.current = true;
      openExternal();
      showToast('Opened source in new tab.');
    }, LONG_PRESS_MS);
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();

    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      return;
    }

    if (directLinks || e.metaKey || e.ctrlKey || e.shiftKey) {
      openExternal();
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    openLinkPreview({
      label: source.label,
      url: source.url,
      category: source.category,
      author: source.author,
      authorRank: source.authorRank,
      patch: source.patch,
      contextTitle,
      contextExcerpt,
      anchorRect: {
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      },
    });
  };

  const handleAuxClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (e.button === 1) {
      e.preventDefault();
      e.stopPropagation();
      openExternal();
    }
  };

  return (
    <button
      type="button"
      data-no-swipe=""
      onClick={handleClick}
      onAuxClick={handleAuxClick}
      onPointerDown={handlePointerDown}
      onPointerUp={clearLongPress}
      onPointerCancel={clearLongPress}
      onPointerLeave={clearLongPress}
      title={
        directLinks
          ? `Open ${source.label} (${linkMeta.domain}) in new tab`
          : `Inspect verified source: ${source.label} (${linkMeta.domain})`
      }
      className={`inline-flex items-center gap-1.5 rounded-lg border font-medium transition cursor-pointer ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      } ${catMeta.toneCls} ${className}`}
    >
      {renderCategoryIcon(source)}
      <span className="truncate max-w-[220px] sm:max-w-[280px]">{source.label}</span>
      {source.patch && (
        <span className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-950/60 border border-current/25 tabular-nums shrink-0">
          v{source.patch}
        </span>
      )}
    </button>
  );
}
