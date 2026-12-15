import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import {
  fetchCharacterDragdownHitboxes,
  parseDragdownHitboxUrl,
  parseDragdownPageTitle,
  type DragdownMoveHitboxData,
} from '../lib/dragdownHitboxes';
import { extractMoveDiAngles } from '../lib/shieldSafetyUtils';
import { useLabStore } from '../store/useLabStore';
import type { MoveHitboxRef, MoveSectionKey, RivalMatchupDossier } from '../types/matchup';
import { MoveChip } from './MoveChip';
import {
  ANGLE_TONE_CLASSES,
  AngleSvgTrigger,
  RoA2AngleSheet,
  type AnglePreviewTarget,
} from './RoA2AngleSvg';

export interface MoveSectionStyle {
  key: MoveSectionKey;
  label: string;
  shortLabel: string;
  subtitle: string;
  headingCls: string;
  cardBorderCls: string;
  pillActiveCls: string;
  pillIdleCls: string;
  dotCls: string;
}

export const MOVE_SECTION_STYLES: MoveSectionStyle[] = [
  {
    key: 'attacks',
    label: 'Green — Attacks',
    shortLabel: 'Attacks',
    subtitle: 'Bar = Ground · Arc = Air',
    headingCls: 'text-emerald-300',
    cardBorderCls: 'border-emerald-500/25',
    pillActiveCls: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/70',
    pillIdleCls: 'bg-slate-950 text-slate-400 border-slate-800 hover:text-emerald-200',
    dotCls: 'bg-emerald-400',
  },
  {
    key: 'strongs',
    label: 'Orange — Strongs',
    shortLabel: 'Strongs',
    subtitle: 'Diamond',
    headingCls: 'text-orange-300',
    cardBorderCls: 'border-orange-500/25',
    pillActiveCls: 'bg-orange-500/20 text-orange-200 border-orange-400/70',
    pillIdleCls: 'bg-slate-950 text-slate-400 border-slate-800 hover:text-orange-200',
    dotCls: 'bg-orange-400',
  },
  {
    key: 'specials',
    label: 'Red — Specials',
    shortLabel: 'Specials',
    subtitle: 'Hex',
    headingCls: 'text-red-300',
    cardBorderCls: 'border-red-500/25',
    pillActiveCls: 'bg-red-500/20 text-red-200 border-red-400/70',
    pillIdleCls: 'bg-slate-950 text-slate-400 border-slate-800 hover:text-red-200',
    dotCls: 'bg-red-400',
  },
  {
    key: 'grabs',
    label: 'Purple — Grabs & Throws',
    shortLabel: 'Grabs',
    subtitle: 'Hand = Grab · Dash = Throws',
    headingCls: 'text-purple-300',
    cardBorderCls: 'border-purple-500/25',
    pillActiveCls: 'bg-purple-500/20 text-purple-200 border-purple-400/70',
    pillIdleCls: 'bg-slate-950 text-slate-400 border-slate-800 hover:text-purple-200',
    dotCls: 'bg-purple-400',
  },
];

type SectionFilter = 'all' | MoveSectionKey;

export function MovesCard({
  rival,
  initialPageData,
  diAnglesOverride,
}: {
  rival: RivalMatchupDossier;
  initialPageData?: Record<string, DragdownMoveHitboxData>;
  diAnglesOverride?: boolean;
}) {
  const movesOpen = useLabStore((s) => s.movesOpen);
  const setMovesOpen = useLabStore((s) => s.setMovesOpen);
  const openMoveHitbox = useLabStore((s) => s.openMoveHitbox);
  const activeMoveCode = useLabStore((s) => s.activeMoveCode);
  const gouieBig = useLabStore((s) => s.gouieBig);
  const storeShowMovesDiAngles = useLabStore((s) => s.showMovesDiAngles);
  const setShowMovesDiAngles = useLabStore((s) => s.setShowMovesDiAngles);
  const showMovesDiAngles = diAnglesOverride ?? storeShowMovesDiAngles;

  const diToggleId = useId();
  const [sectionFilter, setSectionFilter] = useState<SectionFilter>('all');
  const [anglePreview, setAnglePreview] = useState<AnglePreviewTarget | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const pageTitle = useMemo(
    () => parseDragdownPageTitle(rival.links.dragdownCharacter),
    [rival.links.dragdownCharacter]
  );

  const [pageState, setPageState] = useState<{
    page: string;
    data: Record<string, DragdownMoveHitboxData>;
  } | null>(() => (initialPageData && pageTitle ? { page: pageTitle, data: initialPageData } : null));

  useEffect(() => {
    setAnglePreview(null);
  }, [rival.id]);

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
            ? 'Offline — live Dragdown DI angles require an internet connection.'
            : err instanceof Error
              ? err.message
              : 'Could not load live DI angles from Dragdown Wiki.'
        );
        setLoading(false);
      });
  }, []);

  // Fetch the character's Dragdown page once Moves is open and DI Angles is toggled on
  useEffect(() => {
    if (!movesOpen || !showMovesDiAngles || !pageTitle) return;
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
            ? 'Offline — live Dragdown DI angles require an internet connection.'
            : err instanceof Error
              ? err.message
              : 'Could not load live DI angles from Dragdown Wiki.'
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [movesOpen, showMovesDiAngles, pageTitle, pageState]);

  const grouped = useMemo(() => {
    const map: Record<MoveSectionKey, MoveHitboxRef[]> = {
      attacks: [],
      specials: [],
      grabs: [],
      strongs: [],
    };
    for (const mv of rival.moves) {
      map[mv.section]?.push(mv);
    }
    return map;
  }, [rival.moves]);

  if (!rival.moves.length) return null;

  const visibleSections =
    sectionFilter === 'all'
      ? MOVE_SECTION_STYLES
      : MOVE_SECTION_STYLES.filter((s) => s.key === sectionFilter);

  const isBigGouie = rival.id === 'gouie' && gouieBig;
  const activePageData =
    pageState && pageTitle && pageState.page === pageTitle ? pageState.data : null;

  const visibleAngleTargets = useMemo<AnglePreviewTarget[]>(() => {
    if (!activePageData) return [];
    const list: AnglePreviewTarget[] = [];
    for (const sec of visibleSections) {
      for (const mv of grouped[sec.key]) {
        const targetUrl = isBigGouie && mv.bigHitboxUrl ? mv.bigHitboxUrl : mv.hitboxUrl;
        const parsed = parseDragdownHitboxUrl(targetUrl);
        const moveData = parsed ? activePageData[parsed.anchor] : undefined;
        const angles = extractMoveDiAngles(moveData?.hits);
        for (const item of angles) {
          list.push({
            moveCode: mv.code,
            moveLabel: mv.label,
            hit: item.hitSummary,
            angle: item.angle,
            angleNote: item.angleNote,
          });
        }
      }
    }
    return list;
  }, [activePageData, visibleSections, grouped, isBigGouie]);

  return (
    <>
      <details
        className="lab-accordion bg-slate-900 border border-emerald-500/45 rounded-2xl overflow-hidden shadow-md shadow-slate-950/45"
        open={movesOpen}
        onToggle={(e) => setMovesOpen((e.currentTarget as HTMLDetailsElement).open)}
      >
        <summary className="w-full min-h-[50px] px-4 py-2.5 bg-emerald-950/35 hover:bg-emerald-950/55 flex items-center justify-between gap-2 transition text-left select-none">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" aria-hidden="true" />
            <span className="text-sm sm:text-[15px] font-bold tracking-tight text-emerald-50">
              Moves
            </span>
            <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 tabular-nums">
              {rival.moves.length}
            </span>
            {isBigGouie && (
              <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-200 border border-blue-500/40">
                Big Stance
              </span>
            )}
          </div>
          <svg
            className="accordion-chevron w-5 h-5 text-emerald-300/80 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            aria-hidden="true"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </summary>

        <div className="px-3.5 sm:px-4 pb-4 pt-3 border-t border-emerald-500/25 space-y-3">
          {/* Big Color Section Swapper (Left) + Right-Justified DI Angles Switch */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              role="group"
              aria-label="Filter move color section"
              data-no-swipe=""
              className="flex flex-wrap items-center gap-1.5"
            >
              <button
                type="button"
                aria-pressed={sectionFilter === 'all'}
                onClick={() => setSectionFilter('all')}
                className={`min-h-[36px] px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  sectionFilter === 'all'
                    ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/65'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-100'
                }`}
              >
                All ({rival.moves.length})
              </button>

              {MOVE_SECTION_STYLES.map((sec) => {
                const count = grouped[sec.key].length;
                if (!count) return null;
                const active = sectionFilter === sec.key;
                return (
                  <button
                    key={sec.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSectionFilter(active ? 'all' : sec.key)}
                    className={`min-h-[36px] px-2.5 rounded-xl text-xs font-bold border transition inline-flex items-center gap-1.5 cursor-pointer ${
                      active ? sec.pillActiveCls : sec.pillIdleCls
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full shrink-0 ${sec.dotCls}`} aria-hidden="true" />
                    <span>{sec.shortLabel}</span>
                    <span className="font-mono text-[10px] opacity-75 tabular-nums">{count}</span>
                  </button>
                );
              })}
            </div>

            <label
              htmlFor={diToggleId}
              data-no-swipe=""
              className={`ml-auto min-h-[36px] px-2.5 rounded-xl text-xs font-bold border transition inline-flex items-center gap-2 cursor-pointer select-none shrink-0 ${
                showMovesDiAngles
                  ? 'bg-pink-500/10 border-pink-400/50 text-pink-100'
                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <span className="whitespace-nowrap">DI Angles</span>
              <input
                id={diToggleId}
                type="checkbox"
                role="switch"
                checked={showMovesDiAngles}
                onChange={(e) => setShowMovesDiAngles(e.target.checked)}
                className="lab-switch"
                {...({ switch: '' } as Record<string, string>)}
              />
            </label>
          </div>

          {showMovesDiAngles && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-mono text-slate-400 px-0.5">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span>Tap angle to enlarge</span>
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
              </div>

              <div className="flex items-center gap-1.5 ml-auto">
                {loading && !activePageData ? (
                  <span className="inline-flex items-center gap-1 text-sky-300">
                    <RefreshCw className="w-3 h-3 animate-spin" aria-hidden="true" />
                    <span>Loading angles…</span>
                  </span>
                ) : errorMsg ? (
                  <div className="inline-flex items-center gap-1.5 text-rose-300">
                    <WifiOff className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span className="truncate max-w-[14rem]">{errorMsg}</span>
                    {pageTitle && (
                      <button
                        type="button"
                        onClick={() => void loadPage(pageTitle, true)}
                        className="px-2 py-0.5 rounded-md bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-100 font-bold cursor-pointer transition"
                      >
                        Retry
                      </button>
                    )}
                  </div>
                ) : pageTitle ? (
                  <button
                    type="button"
                    onClick={() => void loadPage(pageTitle, true)}
                    disabled={loading}
                    title="Refresh live Dragdown DI angles"
                    aria-label="Refresh live Dragdown DI angles"
                    className="min-w-[28px] min-h-[28px] rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-cyan-200 inline-flex items-center justify-center transition cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                ) : null}
              </div>
            </div>
          )}

          {/* Visual Layout Matching the Move Chip Color Key (2x2 on sm+ when All, full-width when focused) */}
          <div
            className={`grid gap-2.5 text-xs ${
              sectionFilter === 'all' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {visibleSections.map((sec) => {
              const items = grouped[sec.key];
              if (!items.length) return null;

              return (
                <div
                  key={sec.key}
                  className={`bg-slate-950/80 border rounded-xl p-3 space-y-2.5 ${sec.cardBorderCls}`}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                    <div className={`font-bold ${sec.headingCls}`}>{sec.label}</div>
                    <span className="text-[10.5px] font-mono text-slate-500">{sec.subtitle}</span>
                  </div>

                  {showMovesDiAngles ? (
                    <div className="flex flex-wrap items-start gap-2">
                      {items.map((mv) => {
                        const targetUrl =
                          isBigGouie && mv.bigHitboxUrl ? mv.bigHitboxUrl : mv.hitboxUrl;
                        const parsed = parseDragdownHitboxUrl(targetUrl);
                        const moveData =
                          activePageData && parsed ? activePageData[parsed.anchor] : undefined;
                        const angles = extractMoveDiAngles(moveData?.hits);

                        return (
                          <div
                            key={mv.code}
                            className="inline-flex flex-col items-start gap-1.5 rounded-xl bg-slate-900/75 border border-slate-800/90 px-2 py-1.5"
                          >
                            <div className="inline-flex items-center gap-1.5">
                              <MoveChip
                                code={mv.code}
                                selected={activeMoveCode === mv.code}
                                onSelect={() => openMoveHitbox(mv.code)}
                              />
                              {sectionFilter !== 'all' && mv.label && (
                                <span className="text-[11px] font-mono text-slate-400">
                                  {mv.label}
                                </span>
                              )}
                            </div>

                            {loading && !activePageData ? (
                              <div
                                className="h-9 w-9 rounded-lg bg-slate-800/80 animate-pulse"
                                aria-hidden="true"
                              />
                            ) : angles.length > 0 ? (
                              <div
                                role="group"
                                aria-label={`${mv.code} DI angles`}
                                className="flex flex-wrap items-center gap-1"
                              >
                                {angles.map((item) => (
                                  <div
                                    key={item.key}
                                    className="inline-flex flex-col items-center gap-0.5"
                                  >
                                    <AngleSvgTrigger
                                      moveCode={mv.code}
                                      hit={item.hitSummary}
                                      angle={item.angle}
                                      angleNote={item.angleNote}
                                      sizeClass="w-9 h-9"
                                      onOpen={() =>
                                        setAnglePreview({
                                          moveCode: mv.code,
                                          moveLabel: mv.label,
                                          hit: item.hitSummary,
                                          angle: item.angle,
                                          angleNote: item.angleNote,
                                        })
                                      }
                                    />
                                    <span
                                      title={item.hitSummary}
                                      className={`font-mono text-[10px] font-bold leading-none tabular-nums ${
                                        item.tone === 'unique'
                                          ? 'text-amber-300'
                                          : ANGLE_TONE_CLASSES[item.tone]
                                      }`}
                                    >
                                      {item.displayAngle}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            ) : activePageData ? (
                              <span
                                className="font-mono text-[10px] text-slate-500 px-1"
                                aria-label={`${mv.code} has no launch angle`}
                              >
                                —
                              </span>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {items.map((mv) => (
                        <div key={mv.code} className="inline-flex items-center gap-1.5">
                          <MoveChip
                            code={mv.code}
                            selected={activeMoveCode === mv.code}
                            onSelect={() => openMoveHitbox(mv.code)}
                          />
                          {sectionFilter !== 'all' && mv.label && (
                            <span className="text-[11px] font-mono text-slate-400 mr-1.5">
                              {mv.label}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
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
