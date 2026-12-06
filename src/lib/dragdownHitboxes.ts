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

export interface DragdownMoveHitboxData {
  anchor: string;
  hitboxes: DragdownMediaImage[];
  visuals: DragdownMediaImage[];
  frameStats: DragdownFrameStat[];
}

export interface ParsedDragdownUrl {
  page: string;
  anchor: string;
}

const DRAGDOWN_API_BASE = 'https://dragdown.wiki/w/api.php';

/**
 * In-memory session cache keyed by Dragdown page title (e.g. "RoA2/Clairen").
 * Intentionally NOT stored in localStorage/SW cache so hitbox loads are always live per session.
 */
const sessionPageCache = new Map<string, Promise<Record<string, DragdownMoveHitboxData>>>();

export function parseDragdownHitboxUrl(url: string): ParsedDragdownUrl | null {
  try {
    const parsed = new URL(url);
    const match = parsed.pathname.match(/\/wiki\/(.+)$/);
    if (!match) return null;
    const page = decodeURIComponent(match[1]);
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
  const stats: DragdownFrameStat[] = [];
  const rows = attackContainer.querySelectorAll('table.frame-window tr.frame-window-column');

  rows.forEach((row) => {
    const th = row.querySelector('th.header');
    const td = row.querySelector('td.value');
    if (!th || !td) return;

    // Clone header cell and strip tooltip explanatory text so only the crisp stat label remains
    const clone = th.cloneNode(true) as Element;
    clone.querySelectorAll('.tooltiptext').forEach((el) => el.remove());
    const label = clone.textContent?.replace(/\s+/g, ' ').trim() || '';
    const value = td.textContent?.replace(/\s+/g, ' ').trim() || '';

    if (label && value) {
      stats.push({ label, value });
    }
  });

  return stats;
}

/**
 * Safely parses a Dragdown character page HTML string (from MediaWiki API) into an anchor-keyed map
 * of hitbox images, move visuals, and live frame stats using DOMParser (no HTML injection).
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
    };
  });

  return result;
}

/**
 * Fetches and parses a character's live Dragdown Wiki page in real time via MediaWiki CORS API.
 * Deduplicates and caches per-page in memory during the current session.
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
