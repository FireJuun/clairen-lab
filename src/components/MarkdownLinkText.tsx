import React, { useMemo, useRef } from 'react';
import {
  classifyLinkSource,
  extractMarkdownCitations,
  type LinkSourceMeta,
} from '../lib/markdownLinks';
import { useLabStore } from '../store/useLabStore';
import { ProseWithMoves } from './MoveChip';

interface MarkdownLinkTextProps {
  text: string;
  /** Optional tactical heading/window name shown as Rule Context in the Sources drawer */
  contextTitle?: string;
  /** Whether to also turn Rivals 2 move names inside plain text segments into MoveChips (default: true) */
  renderMoves?: boolean;
  /** Render chips inline (e.g. header slot) instead of a bottom-right footer row (default: 'right') */
  chipPlacement?: 'right' | 'inline';
  className?: string;
}

const LONG_PRESS_MS = 520;

function chipIconForKind(kind: LinkSourceMeta['kind']): string {
  if (kind === 'vods' || kind === 'video') return '▶';
  if (kind === 'sheet') return '📖';
  if (kind === 'wiki') return '📖';
  return '🔗';
}

export function MarkdownLinkText({
  text,
  contextTitle,
  renderMoves = true,
  chipPlacement = 'right',
  className,
}: MarkdownLinkTextProps) {
  const directLinks = useLabStore((s) => s.directLinks);
  const openLinkPreview = useLabStore((s) => s.openLinkPreview);
  const showToast = useLabStore((s) => s.showToast);

  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef(false);

  const { cleanText, citations } = useMemo(() => extractMarkdownCitations(text), [text]);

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

    // Power-user shortcut: Ctrl/Cmd/Shift-click or "Always open links directly" setting
    if (directLinks || e.metaKey || e.ctrlKey || e.shiftKey) {
      openExternal(url);
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    openLinkPreview({
      label,
      url,
      contextTitle,
      contextExcerpt: cleanText || undefined,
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

  const handleAuxClick = (url: string, e: React.MouseEvent<HTMLButtonElement>) => {
    if (e.button === 1) {
      e.preventDefault();
      e.stopPropagation();
      openExternal(url);
    }
  };

  const renderChip = (label: string, url: string, idx: number) => {
    const meta = classifyLinkSource(url, label);
    const icon = chipIconForKind(meta.kind);

    return (
      <button
        key={`cite-${idx}-${url}`}
        type="button"
        data-no-swipe=""
        onClick={(e) => handleLinkClick(label, url, e)}
        onAuxClick={(e) => handleAuxClick(url, e)}
        onPointerDown={(e) => handlePointerDown(url, e)}
        onPointerUp={clearLongPress}
        onPointerCancel={clearLongPress}
        onPointerLeave={clearLongPress}
        title={
          directLinks
            ? `Open ${label} (${meta.domain}) in new tab`
            : `View source: ${label} (${meta.domain})`
        }
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-sky-950/40 text-sky-400 border border-sky-800/40 hover:bg-sky-900/60 hover:text-sky-300 transition cursor-pointer"
      >
        <span aria-hidden="true" className="leading-none">
          {icon}
        </span>
        <span>{label}</span>
      </button>
    );
  };

  // Standalone chip mode (no body text, or explicit inline mode)
  if (!cleanText) {
    if (!citations.length) return null;
    if (chipPlacement === 'inline') {
      return (
        <span className={`inline-flex flex-wrap items-center gap-1.5 ${className ?? ''}`}>
          {citations.map((c, idx) => renderChip(c.label, c.url, idx))}
        </span>
      );
    }
    return (
      <span className={`flex flex-wrap justify-end gap-1.5 mt-1.5 ${className ?? ''}`}>
        {citations.map((c, idx) => renderChip(c.label, c.url, idx))}
      </span>
    );
  }

  return (
    <span className={className ? `block ${className}` : 'block'}>
      <span>{renderMoves ? <ProseWithMoves text={cleanText} /> : cleanText}</span>
      {citations.length > 0 && (
        <span
          className={
            chipPlacement === 'inline'
              ? 'inline-flex flex-wrap items-center gap-1.5 ml-1.5 align-middle'
              : 'flex flex-wrap justify-end gap-1.5 mt-1.5'
          }
        >
          {citations.map((c, idx) => renderChip(c.label, c.url, idx))}
        </span>
      )}
    </span>
  );
}
