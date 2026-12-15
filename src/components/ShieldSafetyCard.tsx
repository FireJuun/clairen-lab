import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowUp, ExternalLink, RefreshCw, ShieldAlert, Wifi, WifiOff } from 'lucide-react';
import {
  fetchCharacterDragdownHitboxes,
  parseDragdownPageTitle,
  type DragdownMoveHitboxData,
} from '../lib/dragdownHitboxes';
import {
  buildShieldSafetyGroups,
  computeRoA2AngleDiagram,
  parseAngleMetric,
  parseShieldSafetyMetric,
  sortShieldSafetyGroups,
  type ShieldSafetyMoveGroup,
  type ShieldSafetySortKey,
  type ShieldSafetyTone,
} from '../lib/shieldSafetyUtils';
import { useLabStore } from '../store/useLabStore';
import type { MoveSectionKey, RivalMatchupDossier, SortDir } from '../types/matchup';
import { MoveChip } from './MoveChip';
import { MOVE_SECTION_STYLES } from './MovesCard';
import {
  ANGLE_TONE_CLASSES,
  AngleSvgTrigger,
  RoA2AngleSheet,
  RoA2AngleSvg,
  type AnglePreviewTarget,
} from './RoA2AngleSvg';

type ShieldSafetyColumnDef =
  | {
      id: ShieldSafetySortKey;
      label: string;
      sortable: true;
      defaultDir: SortDir;
      stickyCls?: string;
      headerCls: string;
    }
  | {
      id: 'angleSvg';
      label: string;
      sortable: false;
      stickyCls?: string;
      headerCls: string;
    };

const COLUMNS: ShieldSafetyColumnDef[] = [
  {
    id: 'move',
    label: 'Move',
    sortable: true,
    defaultDir: 'asc',
    stickyCls: 'shield-sticky-col w-[1%] whitespace-nowrap',
    headerCls: 'text-slate-200',
  },
  {
    id: 'hit',
    label: 'Hit / Hitbox',
    sortable: true,
    defaultDir: 'asc',
    stickyCls: 'shield-sticky-col-2 w-[1%] sm:whitespace-nowrap',
    headerCls: 'text-slate-300',
  },
  {
    id: 'shieldSafety',
    label: 'Shield Safety',
    sortable: true,
    defaultDir: 'asc',
    stickyCls: 'sm:whitespace-nowrap',
    headerCls: 'text-amber-300',
  },
  {
    id: 'startup',
    label: 'Startup',
    sortable: true,
    defaultDir: 'asc',
    stickyCls: 'whitespace-nowrap',
    headerCls: 'text-cyan-300',
  },
  {
    id: 'active',
    label: 'Active',
    sortable: true,
    defaultDir: 'asc',
    stickyCls: 'whitespace-nowrap',
    headerCls: 'text-teal-300',
  },
  {
    id: 'angle',
    label: 'Angle °',
    sortable: true,
    defaultDir: 'asc',
    stickyCls: 'whitespace-nowrap',
    headerCls: 'text-fuchsia-300',
  },
  {
    id: 'angleSvg',
    label: 'Angle SVG',
    sortable: false,
    stickyCls: 'whitespace-nowrap',
    headerCls: 'text-pink-300',
  },
  {
    id: 'damage',
    label: 'Damage',
    sortable: true,
    defaultDir: 'desc',
    stickyCls: 'whitespace-nowrap',
    headerCls: 'text-emerald-300',
  },
  {
    id: 'knockdown',
    label: 'Knockdown %',
    sortable: true,
    defaultDir: 'asc',
    stickyCls: 'sm:whitespace-nowrap',
    headerCls: 'text-sky-300',
  },
];

export const SHIELD_TONE_CLASSES: Record<ShieldSafetyTone, string> = {
  heavy_punish: 'bg-rose-500/15 text-rose-200 border-rose-500/45',
  punish: 'bg-amber-500/15 text-amber-200 border-amber-500/40',
  mild_minus: 'bg-slate-900 text-slate-200 border-slate-700',
  plus: 'bg-emerald-500/15 text-emerald-200 border-emerald-500/40',
  stun: 'bg-slate-900/75 text-slate-400 border-slate-800',
  neutral: 'bg-transparent text-slate-500 border-transparent',
};

function createAllSectionsEnabled(): Record<MoveSectionKey, boolean> {
  return {
    attacks: true,
    strongs: true,
    specials: true,
    grabs: true,
  };
}

export function ShieldSafetyTable({
  groups,
  rivalName,
  captionId,
  sortBy,
  sortDir,
  sortAnnouncement,
  activeMoveCode,
  onSort,
  onSelectMove,
  onSelectAngle,
}: {
  groups: ShieldSafetyMoveGroup[];
  rivalName: string;
  captionId: string;
  sortBy: ShieldSafetySortKey;
  sortDir: SortDir;
  sortAnnouncement: string;
  activeMoveCode: string | null;
  onSort: (col: ShieldSafetySortKey) => void;
  onSelectMove: (code: string) => void;
  onSelectAngle?: (target: AnglePreviewTarget) => void;
}) {
  const moveMode = useLabStore((s) => s.moveMode);
  const tableRef = useRef<HTMLTableElement>(null);
  const moveColRef = useRef<HTMLTableCellElement>(null);

  // Measure Move column width so the frozen Hit / Hitbox column aligns seamlessly across Icon / Icon+T / Text modes
  useEffect(() => {
    const table = tableRef.current;
    const moveCol = moveColRef.current;
    if (!table || !moveCol) return;

    const syncOffset = () => {
      const width = moveCol.getBoundingClientRect().width;
      if (width > 0) {
        table.style.setProperty('--shield-move-col-w', `${Math.round(width * 10) / 10}px`);
      }
    };

    syncOffset();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(syncOffset);
    observer.observe(moveCol);
    return () => observer.disconnect();
  }, [groups.length, moveMode]);

  return (
    <>
      <div role="status" className="sr-only">
        {sortAnnouncement}
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-labelledby={captionId}
        data-no-swipe=""
        className="shield-table-wrap thin-scroll"
      >
        <table ref={tableRef} className="shield-table text-left">
          <caption id={captionId} className="sr-only">
            {rivalName} move shield safety, startup, active frames, launch angles, DI gate
            diagrams, damage, and knockdown percents from Dragdown.wiki
          </caption>
          <thead>
            <tr className="text-[10px] sm:text-[11px] font-mono uppercase tracking-normal sm:tracking-wider">
              {COLUMNS.map((col) => {
                if (!col.sortable) {
                  return (
                    <th
                      key={col.id}
                      scope="col"
                      className={`${col.stickyCls ?? 'whitespace-nowrap'} font-extrabold ${col.headerCls}`}
                    >
                      <span>{col.label}</span>
                    </th>
                  );
                }

                const active = sortBy === col.id;
                const ariaSort = active
                  ? sortDir === 'asc'
                    ? 'ascending'
                    : 'descending'
                  : undefined;

                return (
                  <th
                    key={col.id}
                    ref={col.id === 'move' ? moveColRef : undefined}
                    scope="col"
                    aria-sort={ariaSort}
                    className={col.stickyCls ?? 'whitespace-nowrap'}
                  >
                    <button
                      type="button"
                      aria-description="Sortable"
                      onClick={() => onSort(col.id)}
                      className={`font-extrabold transition hover:text-amber-200 ${active ? 'text-amber-200' : col.headerCls
                        }`}
                    >
                      <span>{col.label}</span>
                      <ArrowUp
                        className="shield-sort-icon w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0"
                        aria-hidden="true"
                      />
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>

          {groups.map((group) => {
            const { move, hits } = group;
            return (
              <tbody key={move.code} className="shield-move-group">
                {hits.map((row, rowIdx) => {
                  const safetyMetric = parseShieldSafetyMetric(row.shieldSafety);
                  const toneCls = SHIELD_TONE_CLASSES[safetyMetric.tone];
                  const startupVal = row.startup || '—';
                  const activeVal = row.active || '—';
                  const rawAngle = row.angle || '—';
                  const angleMetric = parseAngleMetric(rawAngle);
                  const angleInfo =
                    angleMetric.kind === 0 && angleMetric.value !== null
                      ? computeRoA2AngleDiagram(angleMetric.value)
                      : null;
                  const angleCls = angleInfo
                    ? ANGLE_TONE_CLASSES[angleInfo.tone]
                    : rawAngle === '*'
                      ? 'text-amber-300'
                      : 'text-slate-500';
                  const angleDisplay = angleInfo ? `${angleMetric.value}°` : rawAngle;

                  return (
                    <tr key={`${move.code}-${rowIdx}`}>
                      {rowIdx === 0 && (
                        <th
                          scope="rowgroup"
                          rowSpan={hits.length}
                          className="shield-sticky-col align-top py-2 px-1 sm:px-2.5 font-normal"
                        >
                          <div className="flex flex-col items-start gap-0.5 sm:gap-1">
                            <MoveChip
                              code={move.code}
                              selected={activeMoveCode === move.code}
                              onSelect={() => onSelectMove(move.code)}
                            />
                            {move.label && (
                              <span className="text-[9px] sm:text-[10px] font-mono text-slate-400 leading-tight max-w-[68px] sm:max-w-[110px] truncate">
                                {move.label}
                              </span>
                            )}
                          </div>
                        </th>
                      )}

                      <td className="shield-sticky-col-2 align-middle py-2 px-1 sm:px-2.5 text-[11px] sm:text-xs font-medium leading-tight text-slate-100">
                        <div className="max-w-[4.75rem] sm:max-w-[11.5rem] break-words">
                          {row.hit}
                        </div>
                      </td>

                      <td className="align-middle py-2 px-1 sm:px-2.5">
                        <div className="max-w-[6rem] sm:max-w-none">
                          {safetyMetric.tone === 'neutral' ? (
                            <span className="font-mono text-[11px] sm:text-xs text-slate-500">
                              {row.shieldSafety}
                            </span>
                          ) : (
                            <span
                              className={`inline-flex items-center font-mono text-[11px] sm:text-xs font-bold leading-tight px-1.5 sm:px-2 py-0.5 rounded-md border tabular-nums sm:whitespace-nowrap ${toneCls}`}
                            >
                              {row.shieldSafety}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="align-middle py-2 px-1 sm:px-2.5 font-mono text-[11px] sm:text-xs font-semibold text-cyan-200 tabular-nums">
                        <div className="max-w-[5.25rem] sm:max-w-[7rem] leading-tight break-words">
                          {startupVal === '—' ? (
                            <span className="text-slate-500 font-normal">—</span>
                          ) : (
                            startupVal
                          )}
                        </div>
                      </td>

                      <td className="align-middle py-2 px-1 sm:px-2.5 font-mono text-[11px] sm:text-xs text-slate-200 tabular-nums">
                        <div className="max-w-[5.5rem] sm:max-w-[7.5rem] leading-tight break-words">
                          {activeVal === '—' ? (
                            <span className="text-slate-500">—</span>
                          ) : (
                            activeVal.replace(/,\s*/g, ', ')
                          )}
                        </div>
                      </td>

                      <td
                        title={row.angleNote}
                        className={`align-middle py-2 px-1 sm:px-2.5 font-mono text-[11px] sm:text-xs font-bold whitespace-nowrap tabular-nums ${angleCls}`}
                      >
                        {angleDisplay}
                      </td>

                      <td className="align-middle py-1.5 px-1 sm:px-2.5">
                        {(angleInfo || rawAngle === '*') && onSelectAngle ? (
                          <AngleSvgTrigger
                            moveCode={move.code}
                            hit={row.hit}
                            angle={rawAngle}
                            angleNote={row.angleNote}
                            onOpen={() =>
                              onSelectAngle({
                                moveCode: move.code,
                                moveLabel: move.label,
                                hit: row.hit,
                                angle: rawAngle,
                                angleNote: row.angleNote,
                              })
                            }
                          />
                        ) : (
                          <RoA2AngleSvg angle={rawAngle} note={row.angleNote} />
                        )}
                      </td>

                      <td className="align-middle py-2 px-1 sm:px-2.5 font-mono text-[11px] sm:text-xs font-semibold text-emerald-200 whitespace-nowrap tabular-nums">
                        {row.damage}
                      </td>

                      <td className="align-middle py-2 px-1 sm:px-2.5 font-mono text-[11px] sm:text-xs leading-tight text-slate-200 sm:whitespace-nowrap tabular-nums">
                        <div className="max-w-[5.25rem] sm:max-w-none break-words">
                          {row.knockdown}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            );
          })}
        </table>
      </div>
    </>
  );
}

export function ShieldSafetyCard({ rival }: { rival: RivalMatchupDossier }) {
  const openMoveHitbox = useLabStore((s) => s.openMoveHitbox);
  const activeMoveCode = useLabStore((s) => s.activeMoveCode);
  const gouieBig = useLabStore((s) => s.gouieBig);

  const captionId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [enabledSections, setEnabledSections] = useState<Record<MoveSectionKey, boolean>>(
    createAllSectionsEnabled
  );
  const [sortBy, setSortBy] = useState<ShieldSafetySortKey>('shieldSafety');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [sortAnnouncement, setSortAnnouncement] = useState('');
  const [anglePreview, setAnglePreview] = useState<AnglePreviewTarget | null>(null);

  useEffect(() => {
    setAnglePreview(null);
  }, [rival.id]);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pageState, setPageState] = useState<{
    page: string;
    data: Record<string, DragdownMoveHitboxData>;
  } | null>(null);

  const pageTitle = useMemo(
    () => parseDragdownPageTitle(rival.links.dragdownCharacter),
    [rival.links.dragdownCharacter]
  );

  const isBigGouie = rival.id === 'gouie' && gouieBig;

  const sectionCounts = useMemo(() => {
    const counts: Record<MoveSectionKey, number> = {
      attacks: 0,
      strongs: 0,
      specials: 0,
      grabs: 0,
    };
    for (const mv of rival.moves) {
      counts[mv.section] += 1;
    }
    return counts;
  }, [rival.moves]);

  const loadPage = useCallback((page: string, forceRefresh = false) => {
    setLoading(true);
    setErrorMsg(null);
    return fetchCharacterDragdownHitboxes(page, forceRefresh)
      .then((data) => {
        setPageState({ page, data });
        setLoading(false);
      })
      .catch((err) => {
        const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
        setErrorMsg(
          offline
            ? 'You are offline. Live Dragdown shield safety data requires an internet connection.'
            : err instanceof Error
              ? err.message
              : 'Could not load live shield safety data from Dragdown Wiki.'
        );
        setLoading(false);
      });
  }, []);

  // Only fetch the single main character Dragdown page once the user opens Shield Safety
  useEffect(() => {
    if (!isOpen || !pageTitle) return;
    if (pageState && pageState.page === pageTitle) return;

    let active = true;
    setLoading(true);
    setErrorMsg(null);

    fetchCharacterDragdownHitboxes(pageTitle, false)
      .then((data) => {
        if (!active) return;
        setPageState({ page: pageTitle, data });
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
        setErrorMsg(
          offline
            ? 'You are offline. Live Dragdown shield safety data requires an internet connection.'
            : err instanceof Error
              ? err.message
              : 'Could not load live shield safety data from Dragdown Wiki.'
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, pageTitle, pageState]);

  const activePageData = pageState && pageTitle && pageState.page === pageTitle ? pageState.data : null;

  const allGroups = useMemo(() => {
    if (!activePageData) return [];
    return buildShieldSafetyGroups(rival, activePageData, isBigGouie);
  }, [rival, activePageData, isBigGouie]);

  const visibleGroups = useMemo(() => {
    const filtered = allGroups.filter((g) => enabledSections[g.move.section]);
    return sortShieldSafetyGroups(filtered, sortBy, sortDir);
  }, [allGroups, enabledSections, sortBy, sortDir]);

  const visibleAngleTargets = useMemo<AnglePreviewTarget[]>(() => {
    const list: AnglePreviewTarget[] = [];
    for (const group of visibleGroups) {
      for (const row of group.hits) {
        const rawAngle = row.angle || '—';
        const angleMetric = parseAngleMetric(rawAngle);
        if ((angleMetric.kind === 0 && angleMetric.value !== null) || rawAngle === '*') {
          list.push({
            moveCode: group.move.code,
            moveLabel: group.move.label,
            hit: row.hit,
            angle: rawAngle,
            angleNote: row.angleNote,
          });
        }
      }
    }
    return list;
  }, [visibleGroups]);

  const presentSections = useMemo(
    () => MOVE_SECTION_STYLES.filter((s) => sectionCounts[s.key] > 0),
    [sectionCounts]
  );

  const allEnabled = useMemo(
    () => presentSections.every((s) => enabledSections[s.key]),
    [presentSections, enabledSections]
  );

  const noneEnabled = useMemo(
    () => presentSections.every((s) => !enabledSections[s.key]),
    [presentSections, enabledSections]
  );

  const handleToggleSection = (key: MoveSectionKey) => {
    setEnabledSections((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleEnableAll = () => {
    setEnabledSections(createAllSectionsEnabled());
  };

  const handleDisableAll = () => {
    setEnabledSections({
      attacks: false,
      strongs: false,
      specials: false,
      grabs: false,
    });
  };

  const handleSort = (colId: ShieldSafetySortKey) => {
    const colMeta = COLUMNS.find((c) => c.sortable && c.id === colId);
    const defaultDir = colMeta && colMeta.sortable ? colMeta.defaultDir : 'asc';
    const nextDir: SortDir =
      sortBy === colId ? (sortDir === 'asc' ? 'desc' : 'asc') : defaultDir;
    setSortBy(colId);
    setSortDir(nextDir);
    const label = colMeta?.label ?? colId;
    setSortAnnouncement(
      `Sorted by ${label}, ${nextDir === 'asc' ? 'ascending' : 'descending'}, ${visibleGroups.length} moves`
    );
  };

  if (!rival.moves.length) return null;

  return (
    <>
    <details
      className="lab-accordion bg-slate-900 border border-amber-500/45 rounded-2xl overflow-hidden shadow-md shadow-slate-950/45"
      open={isOpen}
      onToggle={(e) => setIsOpen((e.currentTarget as HTMLDetailsElement).open)}
    >
      <summary className="w-full min-h-[50px] px-4 py-2.5 bg-amber-950/35 hover:bg-amber-950/55 flex items-center justify-between gap-2 transition text-left select-none">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <ShieldAlert className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
          <span className="text-sm sm:text-[15px] font-bold tracking-tight text-amber-50">
            Shield Safety
          </span>
          <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/40 text-amber-200 tabular-nums">
            {rival.moves.length}
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 font-mono text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/30 text-amber-200">
            <Wifi className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>Dragdown.wiki</span>
          </span>
          {isBigGouie && (
            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-200 border border-blue-500/40">
              Big Stance
            </span>
          )}
        </div>

        <svg
          className="accordion-chevron w-5 h-5 text-amber-300/80 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </summary>

      <div className="min-w-0 px-2.5 sm:px-4 pb-4 pt-3 border-t border-amber-500/25 space-y-3">
        {/* Move Category Toggles + Dragdown Source Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Toggle move categories in Shield Safety table"
            data-no-swipe=""
            className="flex flex-wrap items-center gap-1.5"
          >
            <button
              type="button"
              aria-pressed={allEnabled}
              onClick={handleEnableAll}
              className={`min-h-[36px] px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${allEnabled
                  ? 'bg-amber-500/20 text-amber-200 border-amber-400/65'
                  : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-100'
                }`}
            >
              All ({rival.moves.length})
            </button>

            <button
              type="button"
              aria-pressed={noneEnabled}
              onClick={handleDisableAll}
              className={`min-h-[36px] px-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${noneEnabled
                  ? 'bg-slate-800 text-slate-100 border-slate-500'
                  : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-100'
                }`}
            >
              None
            </button>

            {presentSections.map((sec) => {
              const count = sectionCounts[sec.key];
              const active = enabledSections[sec.key];
              return (
                <button
                  key={sec.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleToggleSection(sec.key)}
                  className={`min-h-[36px] px-2.5 rounded-xl text-xs font-bold border transition inline-flex items-center gap-1.5 cursor-pointer ${active ? sec.pillActiveCls : `${sec.pillIdleCls} opacity-55`
                    }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${sec.dotCls}`}
                    aria-hidden="true"
                  />
                  <span>{sec.shortLabel}</span>
                  <span className="font-mono text-[10px] opacity-75 tabular-nums">{count}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-1.5 shrink-0 ml-auto">
            {pageTitle && (
              <button
                type="button"
                onClick={() => void loadPage(pageTitle, true)}
                disabled={loading}
                title="Refresh live Dragdown data"
                aria-label="Refresh live Dragdown data"
                className="min-w-[34px] min-h-[34px] rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-cyan-200 flex items-center justify-center transition cursor-pointer disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
              </button>
            )}
            <a
              href={rival.links.dragdownCharacter}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[34px] px-2.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-sky-200 text-xs font-bold inline-flex items-center gap-1 transition"
            >
              <span>Dragdown · {rival.name}</span>
              <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Loading, Error, or Live Sortable Table */}
        {loading && !activePageData ? (
          <div className="space-y-2.5 py-4">
            <div className="flex items-center justify-center gap-2 text-xs font-mono text-sky-300">
              <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Loading live frame data from Dragdown.wiki…</span>
            </div>
            <div className="space-y-1.5">
              <div className="h-9 rounded-lg bg-slate-950/90 border border-slate-800 animate-pulse" />
              <div className="h-12 rounded-lg bg-slate-950/75 border border-slate-800 animate-pulse" />
              <div className="h-12 rounded-lg bg-slate-950/75 border border-slate-800 animate-pulse" />
              <div className="h-12 rounded-lg bg-slate-950/75 border border-slate-800 animate-pulse" />
            </div>
          </div>
        ) : errorMsg ? (
          <div className="bg-slate-950/80 border border-rose-500/35 rounded-xl p-4 space-y-3 text-center">
            <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 flex items-center justify-center mx-auto">
              <WifiOff className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <div className="text-sm font-bold text-slate-100">
                Live Shield Safety Unavailable
              </div>
              <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">{errorMsg}</p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {pageTitle && (
                <button
                  type="button"
                  onClick={() => void loadPage(pageTitle, true)}
                  className="min-h-[38px] px-3 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/45 text-cyan-100 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Retry Live Fetch</span>
                </button>
              )}
              <a
                href={rival.links.dragdownCharacter}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[38px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-bold inline-flex items-center gap-1.5 transition"
              >
                <span>Open on Dragdown</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        ) : activePageData ? (
          visibleGroups.length > 0 ? (
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400 px-0.5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>Tap move for hitboxes · Tap or hold Angle SVG to enlarge</span>
                  <span className="inline-flex items-center gap-2 text-[10.5px]">
                    <span className="inline-flex items-center gap-1 text-slate-300">
                      <span aria-hidden="true">→</span> Base
                    </span>
                    <span className="inline-flex items-center gap-1 text-pink-300">
                      <span className="w-2 h-2 rounded-full bg-pink-500 inline-block" aria-hidden="true" />
                      Max DI In
                    </span>
                    <span className="inline-flex items-center gap-1 text-blue-300">
                      <span className="w-2 h-2 rounded-full bg-blue-500 inline-block" aria-hidden="true" />
                      Max DI Out
                    </span>
                  </span>
                </div>
                <span className="tabular-nums">
                  Showing {visibleGroups.length} of {allGroups.length} moves
                </span>
              </div>

              <ShieldSafetyTable
                groups={visibleGroups}
                rivalName={rival.name}
                captionId={captionId}
                sortBy={sortBy}
                sortDir={sortDir}
                sortAnnouncement={sortAnnouncement}
                activeMoveCode={activeMoveCode}
                onSort={handleSort}
                onSelectMove={openMoveHitbox}
                onSelectAngle={setAnglePreview}
              />
            </div>
          ) : (
            <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-2.5 text-xs text-slate-400">
              <span>All move categories are toggled off.</span>
              <button
                type="button"
                onClick={handleEnableAll}
                className="min-h-[34px] px-3 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/45 text-cyan-200 font-bold cursor-pointer transition"
              >
                Show All Moves
              </button>
            </div>
          )
        ) : (
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3.5 text-xs text-slate-400">
            Expand to load live Dragdown.wiki shield safety data for {rival.name}.
          </div>
        )}
      </div>
    </details>

    <RoA2AngleSheet
      target={anglePreview}
      targets={visibleAngleTargets}
      rivalName={rival.name}
      onSelectTarget={setAnglePreview}
      onClose={() => setAnglePreview(null)}
      onOpenMoveHitbox={openMoveHitbox}
    />
    </>
  );
}
