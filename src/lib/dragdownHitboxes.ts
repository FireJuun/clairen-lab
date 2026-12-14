export interface DragdownMediaImage {
  src: string;
  src2x?: string;
  fullUrl?: string;
  caption: string;
  width?: number;
  height?: number;
}

export interface DragdownFrameStat {
  label: string;
  value: string;
}

export interface DragdownHitRow {
  hit: string;
  startup?: string;
  active?: string;
  angle?: string;
  angleNote?: string;
  damage: string;
  knockdown: string;
  shieldSafety: string;
  subTab?: string;
}

export interface DragdownMoveHitboxData {
  anchor: string;
  hitboxes: DragdownMediaImage[];
  visuals: DragdownMediaImage[];
  frameStats: DragdownFrameStat[];
  hits: DragdownHitRow[];
}

export interface ParsedDragdownUrl {
  page: string;
  anchor: string;
}

const DRAGDOWN_API_BASE = 'https://dragdown.wiki/w/api.php';

/**
 * In-memory session cache keyed by Dragdown page title (e.g. "RoA2/Clairen").
 * Shared by MoveHitboxSheet and ShieldSafetyCard so each character page is fetched at most once per session.
 * Intentionally NOT stored in localStorage/SW cache so loads stay live per session.
 */
const sessionPageCache = new Map<string, Promise<Record<string, DragdownMoveHitboxData>>>();

export function parseDragdownPageTitle(url: string): string | null {
  try {
    const parsed = new URL(url);
    const match = parsed.pathname.match(/\/wiki\/(.+)$/);
    if (!match) return null;
    const page = decodeURIComponent(match[1]);
    return page || null;
  } catch {
    return null;
  }
}

export function parseDragdownHitboxUrl(url: string): ParsedDragdownUrl | null {
  try {
    const parsed = new URL(url);
    const page = parseDragdownPageTitle(url);
    const anchor = parsed.hash.replace(/^#/, '');
    if (!page || !anchor) return null;
    return { page, anchor };
  } catch {
    return null;
  }
}

function normalizeWikiAssetUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('//')) return `https:${trimmed}`;
  if (trimmed.startsWith('/')) return `https://dragdown.wiki${trimmed}`;
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) return trimmed;
  return null;
}

function extractBest2xFromSrcset(srcset: string | null | undefined): string | undefined {
  if (!srcset) return undefined;
  const entries = srcset.split(',').map((s) => s.trim());
  for (const entry of entries) {
    const [rawUrl, descriptor] = entry.split(/\s+/);
    if (descriptor === '2x') {
      const normalized = normalizeWikiAssetUrl(rawUrl);
      if (normalized) return normalized;
    }
  }
  return undefined;
}

function extractCleanCellText(el: Element | null): string {
  if (!el) return '';
  const clone = el.cloneNode(true) as Element;
  clone.querySelectorAll('.tooltiptext').forEach((node) => node.remove());
  clone.querySelectorAll('br').forEach((br) => {
    br.replaceWith(' ');
  });
  return (clone.textContent || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
}

function extractImagesFromPanel(panel: Element | null): DragdownMediaImage[] {
  if (!panel) return [];
  const items: DragdownMediaImage[] = [];
  const boxes = panel.querySelectorAll('li.gallerybox');

  boxes.forEach((box) => {
    const img = box.querySelector('img');
    if (!img) return;
    if (img.classList.contains('mw-broken-media')) return;
    const src = normalizeWikiAssetUrl(img.getAttribute('src'));
    if (!src) return;

    const src2x = extractBest2xFromSrcset(img.getAttribute('srcset'));
    const link = box.querySelector('a.mw-file-description');
    const fullUrl = normalizeWikiAssetUrl(link?.getAttribute('href')) ?? src2x ?? src;
    const galleryText = box.querySelector('.gallerytext')?.textContent?.replace(/\s+/g, ' ').trim();
    const caption =
      galleryText ||
      img.getAttribute('alt')?.trim() ||
      link?.getAttribute('title')?.trim() ||
      '';

    const wAttr = Number(img.getAttribute('width'));
    const hAttr = Number(img.getAttribute('height'));

    items.push({
      src,
      ...(src2x ? { src2x } : {}),
      fullUrl,
      caption,
      ...(Number.isFinite(wAttr) && wAttr > 0 ? { width: wAttr } : {}),
      ...(Number.isFinite(hAttr) && hAttr > 0 ? { height: hAttr } : {}),
    });
  });

  return items;
}

function extractFrameStats(attackContainer: Element | null): DragdownFrameStat[] {
  if (!attackContainer) return [];
  const tables = Array.from(attackContainer.querySelectorAll('table.frame-window'));
  if (tables.length === 0) return [];

  const hasMultipleTables = tables.length > 1;
  const stats: DragdownFrameStat[] = [];

  for (const table of tables) {
    const subTab = hasMultipleTables ? getSubTabLabelForTable(table, attackContainer) : '';
    const rows = table.querySelectorAll('tr.frame-window-column');

    rows.forEach((row) => {
      const th = row.querySelector('th.header');
      const td = row.querySelector('td.value');
      if (!th || !td) return;

      const rawLabel = extractCleanCellText(th);
      const value = extractCleanCellText(td);

      if (rawLabel && value) {
        const label = subTab ? `${subTab} · ${rawLabel}` : rawLabel;
        stats.push({ label, value });
      }
    });
  }

  return stats;
}

function getSubTabLabelForTable(hitsTable: Element, attackContainer: Element): string {
  const panel = hitsTable.closest('article.tabber__panel');
  if (!panel || !attackContainer.contains(panel)) return '';
  const dataTitle = panel.getAttribute('data-title')?.trim();
  if (dataTitle) return dataTitle;

  const panelId = panel.getAttribute('id');
  if (!panelId) return '';
  const tabs = attackContainer.querySelectorAll('a.tabber__tab');
  for (const tab of Array.from(tabs)) {
    if (
      tab.getAttribute('id') === `${panelId}-label` ||
      tab.getAttribute('aria-controls') === panelId
    ) {
      return extractCleanCellText(tab);
    }
  }
  return '';
}

function formatHitLabel(rawHit: string, subTab: string, hasMultipleTables: boolean): string {
  const cleanHit = rawHit || subTab || 'Hit';
  if (!hasMultipleTables || !subTab) return cleanHit;
  const hitLower = cleanHit.toLowerCase();
  const tabLower = subTab.toLowerCase();
  if (hitLower === tabLower || hitLower.includes(tabLower)) {
    return cleanHit;
  }
  return `${subTab} · ${cleanHit}`;
}

function cleanFrameStatValue(raw: string): string {
  return raw.replace(/\s*ⓘ\s*/g, ' ').replace(/\s+/g, ' ').trim();
}

function extractFrameTimingFromTable(frameTable: Element | null): {
  startup: string;
  active: string;
} {
  if (!frameTable) return { startup: '', active: '' };
  let startup = '';
  let active = '';
  const rows = frameTable.querySelectorAll('tr.frame-window-column');
  rows.forEach((row) => {
    const th = row.querySelector('th.header');
    const td = row.querySelector('td.value');
    if (!th || !td) return;
    const label = extractCleanCellText(th).toLowerCase();
    const val = cleanFrameStatValue(extractCleanCellText(td));
    if (!val) return;
    if (!startup && label.includes('startup')) startup = val;
    else if (!active && label.includes('active')) active = val;
  });
  return { startup, active };
}

function extractAngleTooltipNote(cell: Element | null): string | undefined {
  if (!cell) return undefined;
  const tip = cell.querySelector('.tooltiptext');
  if (!tip) return undefined;

  const angleDisplay = tip.querySelector('.standard-angle-display');
  if (angleDisplay) {
    const clone = angleDisplay.cloneNode(true) as Element;
    clone.querySelectorAll('[class*="standard-angle-display-layer"]').forEach((node) => node.remove());
    const note = (clone.textContent || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
    return note || undefined;
  }

  const note = (tip.textContent || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
  return note || undefined;
}

function extractHitRows(attackContainer: Element | null): DragdownHitRow[] {
  if (!attackContainer) return [];
  const tables = Array.from(attackContainer.querySelectorAll('table.hits-window'));
  if (tables.length === 0) return [];

  const hasMultipleTables = tables.length > 1;
  const fallbackFrameTiming = extractFrameTimingFromTable(
    attackContainer.querySelector('table.frame-window')
  );
  const hits: DragdownHitRow[] = [];

  for (const table of tables) {
    const subTab = hasMultipleTables ? getSubTabLabelForTable(table, attackContainer) : '';
    const panel = table.closest('article.tabber__panel');
    const panelFrameTable =
      panel && attackContainer.contains(panel) ? panel.querySelector('table.frame-window') : null;
    const panelTiming = extractFrameTimingFromTable(panelFrameTable);
    const frameStartup = panelTiming.startup || fallbackFrameTiming.startup;
    const frameActive = panelTiming.active || fallbackFrameTiming.active;

    // Map column indices dynamically from header row
    const headerRow = table.querySelector('tr');
    const headerCells = headerRow ? Array.from(headerRow.querySelectorAll('th')) : [];
    let hitIdx = 0;
    let damageIdx = 1;
    let startupIdx = -1;
    let activeIdx = 2;
    let angleIdx = 3;
    let knockdownIdx = 5;
    let shieldIdx = 6;

    if (headerCells.length > 0) {
      headerCells.forEach((th, idx) => {
        const text = extractCleanCellText(th).toLowerCase();
        if (text.includes('hit')) hitIdx = idx;
        else if (text.includes('damage')) damageIdx = idx;
        else if (text.includes('startup')) startupIdx = idx;
        else if (text.includes('active')) activeIdx = idx;
        else if (text.includes('angle')) angleIdx = idx;
        else if (text.includes('knockdown')) knockdownIdx = idx;
        else if (text.includes('shield')) shieldIdx = idx;
      });
    }

    let dataRows = Array.from(table.querySelectorAll('tr.hit-row'));
    if (dataRows.length === 0) {
      dataRows = Array.from(table.querySelectorAll('tr')).filter((tr) => {
        const tds = tr.querySelectorAll(':scope > td');
        if (tds.length < 4) return false;
        const firstColSpan = Number(tds[0]?.getAttribute('colspan') || '1');
        return firstColSpan <= 1;
      });
    }

    for (const row of dataRows) {
      const cells = Array.from(row.querySelectorAll(':scope > td'));
      if (cells.length === 0) continue;

      const rawHit = extractCleanCellText(cells[hitIdx] ?? null);
      const rawStartup =
        startupIdx >= 0 ? cleanFrameStatValue(extractCleanCellText(cells[startupIdx] ?? null)) : '';
      const startup = rawStartup || frameStartup || '—';
      const active =
        cleanFrameStatValue(extractCleanCellText(cells[activeIdx] ?? null)) || frameActive || '—';
      const angleCell = cells[angleIdx] ?? null;
      const angle = extractCleanCellText(angleCell) || '—';
      const angleNote = extractAngleTooltipNote(angleCell);
      const damage = extractCleanCellText(cells[damageIdx] ?? null) || '—';
      const knockdown = extractCleanCellText(cells[knockdownIdx] ?? null) || '—';
      const shieldSafety = extractCleanCellText(cells[shieldIdx] ?? null) || '—';

      hits.push({
        hit: formatHitLabel(rawHit, subTab, hasMultipleTables),
        startup,
        active,
        angle,
        ...(angleNote ? { angleNote } : {}),
        damage,
        knockdown,
        shieldSafety,
        ...(subTab ? { subTab } : {}),
      });
    }
  }

  return hits;
}

/**
 * Safely parses a Dragdown character page HTML string (from MediaWiki API) into an anchor-keyed map
 * of hitbox images, move visuals, live frame stats, and shield safety hit rows using DOMParser.
 */
export function parseDragdownPageHtml(html: string): Record<string, DragdownMoveHitboxData> {
  const result: Record<string, DragdownMoveHitboxData> = {};
  if (!html || typeof DOMParser === 'undefined') return result;

  const doc = new DOMParser().parseFromString(html, 'text/html');
  const hitboxPanels = doc.querySelectorAll('article[id^="tabber-Hitboxes"]');

  hitboxPanels.forEach((panel) => {
    const anchor = panel.getAttribute('id');
    if (!anchor || anchor.endsWith('-label')) return;

    const suffix = anchor.replace(/^tabber-Hitboxes/, '');
    const visualsAnchor = `tabber-Images${suffix}`;
    const tabber = panel.closest('.tabber');
    const visualsPanel =
      (tabber?.querySelector(`article[id="${visualsAnchor}"]`) ??
        doc.getElementById(visualsAnchor)) ||
      null;

    const attackContainer = panel.closest('.attack-container');

    result[anchor] = {
      anchor,
      hitboxes: extractImagesFromPanel(panel),
      visuals: extractImagesFromPanel(visualsPanel),
      frameStats: extractFrameStats(attackContainer),
      hits: extractHitRows(attackContainer),
    };
  });

  return result;
}

/**
 * Fetches and parses a character's live Dragdown Wiki main page in real time via MediaWiki CORS API.
 * Deduplicates and caches per-page in memory during the current session (never fetches per-subsection).
 */
export function fetchCharacterDragdownHitboxes(
  page: string,
  forceRefresh = false
): Promise<Record<string, DragdownMoveHitboxData>> {
  if (forceRefresh) {
    sessionPageCache.delete(page);
  }

  const cached = sessionPageCache.get(page);
  if (cached) return cached;

  const url = `${DRAGDOWN_API_BASE}?action=parse&page=${encodeURIComponent(page)}&prop=text&format=json&origin=*`;

  const promise = fetch(url, { mode: 'cors' })
    .then(async (res) => {
      if (!res.ok) {
        throw new Error(`Dragdown Wiki returned HTTP ${res.status}`);
      }
      const data = (await res.json()) as {
        error?: { info?: string };
        parse?: { text?: { '*'?: string } };
      };
      if (data.error) {
        throw new Error(data.error.info || 'Dragdown Wiki API error');
      }
      const html = data.parse?.text?.['*'] || '';
      if (!html) {
        throw new Error('Empty Dragdown Wiki page response');
      }
      return parseDragdownPageHtml(html);
    })
    .catch((err) => {
      sessionPageCache.delete(page);
      throw err;
    });

  sessionPageCache.set(page, promise);
  return promise;
}
