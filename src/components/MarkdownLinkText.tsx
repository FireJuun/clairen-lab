import React, { useMemo, useRef } from 'react';
import { ExternalLink } from 'lucide-react';
import {
  classifyLinkSource,
  parseMarkdownLinks,
  stripMarkdownLinksForContext,
} from '../lib/markdownLinks';
import { useLabStore } from '../store/useLabStore';
import { ProseWithMoves } from './MoveChip';

interface MarkdownLinkTextProps {
  text: string;
  /** Optional tactical heading/window name shown as Anchor Context in the Details on Demand sheet */
  contextTitle?: string;
  /** Whether to also turn Rivals 2 move names inside plain text segments into MoveChips (default: true) */
  renderMoves?: boolean;
  className?: string;
}

const LONG_PRESS_MS = 520;

export function MarkdownLinkText({
  text,
  contextTitle,
  renderMoves = true,
  className,
}: MarkdownLinkTextProps) {
  const directLinks = useLabStore((s) => s.directLinks);
  const openLinkPreview = useLabStore((s) => s.openLinkPreview);
  const showToast = useLabStore((s) => s.showToast);

  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef(false);

  const tokens = useMemo(() => parseMarkdownLinks(text), [text]);
  const contextExcerpt = useMemo(() => stripMarkdownLinksForContext(text), [text]);

  if (!text) return null;

  const openExternal = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handlePointerDown = (url: string, e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== 'touch') return;
    longPressTriggeredRef.current = false;
    clearLongPress();
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTriggeredRef.current = true;
      openExternal(url);
      showToast('Opened source in new tab.');
    }, LONG_PRESS_MS);
  };

  const handleLinkClick = (
    label: string,
    url: string,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    e.stopPropagation();

    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      return;
    }

    // Power-user desktop shortcut: Ctrl/Cmd/Shift-click or "Always open links directly" setting
    if (directLinks || e.metaKey || e.ctrlKey || e.shiftKey) {
      openExternal(url);
      return;
    }

    openLinkPreview({
      label,
      url,
      contextTitle,
      contextExcerpt: contextExcerpt || undefined,
    });
  };

  const handleAuxClick = (url: string, e: React.MouseEvent<HTMLButtonElement>) => {
    if (e.button === 1) {
      e.preventDefault();
      e.stopPropagation();
      openExternal(url);
    }
  };

  const content = tokens.map((token, idx) => {
    if (token.type === 'text') {
      return (
        <span key={`txt-${idx}`}>
          {renderMoves ? <ProseWithMoves text={token.value} /> : token.value}
        </span>
      );
    }

    const meta = classifyLinkSource(token.url, token.label);
    const showBookIcon = meta.kind === 'wiki' || meta.kind === 'sheet';

    return (
      <button
        key={`lnk-${idx}-${token.url}`}
        type="button"
        data-no-swipe=""
        onClick={(e) => handleLinkClick(token.label, token.url, e)}
        onAuxClick={(e) => handleAuxClick(token.url, e)}
        onPointerDown={(e) => handlePointerDown(token.url, e)}
        onPointerUp={clearLongPress}
        onPointerCancel={clearLongPress}
        onPointerLeave={clearLongPress}
        title={
          directLinks
            ? `Open ${token.label} (${meta.domain}) in new tab`
            : `Preview ${token.label} (${meta.domain}) · Ctrl/Cmd-click or long-press to open directly`
        }
        className="inline-flex items-center gap-1 px-1.5 py-0.5 mx-0.5 rounded-md bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/25 align-baseline text-sky-400 underline decoration-sky-500/50 underline-offset-2 hover:text-sky-300 font-medium cursor-pointer transition-colors text-[0.92em] leading-snug"
      >
        {showBookIcon && (
          <span aria-hidden="true" className="no-underline text-[0.9em] leading-none">
            📖
          </span>
        )}
        <span>{token.label}</span>
        <ExternalLink
          className="w-3 h-3 shrink-0 opacity-75"
          strokeWidth={2.2}
          aria-hidden="true"
        />
      </button>
    );
  });

  return className ? <span className={className}>{content}</span> : <>{content}</>;
}
