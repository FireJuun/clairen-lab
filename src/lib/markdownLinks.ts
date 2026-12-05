export type MarkdownTextToken =
  | { type: 'text'; value: string }
  | { type: 'link'; label: string; url: string };

export interface LinkSourceMeta {
  sourceType: string;
  domain: string;
  kind: 'wiki' | 'sheet' | 'vods' | 'external';
}

// Matches standard inline Markdown links: [Anchor Text](https://...),
// optionally wrapped as standalone parenthetical citations like ([Label](https://...)).
export const MARKDOWN_LINK_RE = /(?:\()?(?:\[([^\]]+)\]\((https?:\/\/[^)\s]+)\))(?:\)\.?|\))?/g;

/**
 * Splits a string containing Markdown links into ordered text and link tokens.
 * Cleanly unwraps standalone parenthetical citations like "Note. ([Sheet](url))."
 * while preserving normal inline prose links like "See [Sheet](url) for details."
 */
export function parseMarkdownLinks(input: string): MarkdownTextToken[] {
  if (!input) return [];

  const tokens: MarkdownTextToken[] = [];
  const re = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = re.exec(input)) !== null) {
    let start = match.index;
    let end = match.index + match[0].length;

    // Detect standalone citation wrapper: "([Label](url))" or "([Label](url))."
    const hasOpenParen = start > lastIdx && input[start - 1] === '(';
    const hasCloseParen = end < input.length && input[end] === ')';

    if (hasOpenParen && hasCloseParen) {
      start -= 1;
      end += 1;
      // Drop redundant trailing period if the text right before " (" already ends a sentence
      const beforeParen = input.slice(lastIdx, start).trimEnd();
      if (end < input.length && input[end] === '.' && /[.!?]$/.test(beforeParen)) {
        end += 1;
      }
    }

    if (start > lastIdx) {
      tokens.push({ type: 'text', value: input.slice(lastIdx, start) });
    }

    const label = match[1].trim();
    const url = match[2].trim();
    tokens.push({ type: 'link', label: label || url, url });
    lastIdx = end;
  }

  if (lastIdx < input.length) {
    tokens.push({ type: 'text', value: input.slice(lastIdx) });
  }

  return tokens;
}

/**
 * Removes inline markdown link syntax (and empty wrapping parentheses) so the remaining
 * tactical note can be displayed cleanly as Anchor Context inside the Details on Demand sheet.
 */
export function stripMarkdownLinksForContext(input: string): string {
  if (!input) return '';
  return input
    .replace(/\s*\(\[[^\]]+\]\(https?:\/\/[^)\s]+\)\)\.?\s*/g, ' ')
    .replace(/\[([^\]]+)\]\(https?:\/\/[^)\s]+\)/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([.,;:])/g, '$1')
    .trim();
}

/**
 * Classifies a URL + anchor label into a human-friendly source header, domain pill, and icon kind.
 */
export function classifyLinkSource(url: string, label = ''): LinkSourceMeta {
  let hostname = '';
  let pathname = '';
  try {
    const parsed = new URL(url);
    hostname = parsed.hostname.replace(/^www\./, '');
    pathname = parsed.pathname.toLowerCase();
  } catch {
    hostname = url;
  }

  const lowerLabel = label.toLowerCase();
  const lowerUrl = url.toLowerCase();

  if (hostname.includes('dragdown.wiki')) {
    if (pathname.includes('/counterplay') || lowerLabel.includes('counterplay')) {
      return { sourceType: 'Dragdown Wiki · Counterplay', domain: hostname, kind: 'wiki' };
    }
    if (pathname.includes('/combos') || lowerLabel.includes('combo')) {
      return { sourceType: 'Dragdown Wiki · Combos', domain: hostname, kind: 'wiki' };
    }
    if (pathname.includes('/frame_data') || lowerLabel.includes('frame')) {
      return { sourceType: 'Dragdown Wiki · Frame Data', domain: hostname, kind: 'wiki' };
    }
    return { sourceType: 'Dragdown Wiki', domain: hostname, kind: 'wiki' };
  }

  if (hostname.includes('docs.google.com')) {
    if (
      lowerLabel.includes('shield') ||
      lowerLabel.includes('explode') ||
      lowerUrl.includes('1vjj0wlsw6becrlgitsc2g6c0v_gl1cbmmrvvgergfl0')
    ) {
      return { sourceType: 'Shield Safety Sheet', domain: hostname, kind: 'sheet' };
    }
    if (
      lowerLabel.includes('throw') ||
      lowerUrl.includes('16mqbhhr--unbgjxxef6poxjm6mruz_l5vpuxnrycue8')
    ) {
      return { sourceType: 'Community Throw Routes Sheet', domain: hostname, kind: 'sheet' };
    }
    return { sourceType: 'Community Reference Sheet', domain: hostname, kind: 'sheet' };
  }

  if (hostname.includes('rivals2vods.com')) {
    return { sourceType: 'Match VODs Archive', domain: hostname, kind: 'vods' };
  }

  return { sourceType: 'External Source', domain: hostname || 'External Link', kind: 'external' };
}
