/** Validate the legacy Laravel pagination before making any claim of catalogue completeness. */
export const MAX_PAGES = 80;
const PAGE_SIZE = 12;
const ID = /^[a-f0-9]{32}$/;
const RATE_LIMIT = /request limit|"code":\s*429|too many requests/i;
export type ListingPage = { ids: string[]; page: number; last: number; feedTime: number | null };

export function parseListingPage(html: string, expected: number): ListingPage | null {
  if (RATE_LIMIT.test(html) || !/<\/html>/i.test(html)) return null;
  const pagination = html.match(/<ul\b[^>]*class=["'][^"']*\bwg-pagination\b[^"']*["'][^>]*>([\s\S]*?)<\/ul>/i)?.[1];
  if (!pagination) return null;
  const active = pagination.match(/<li\b[^>]*class=["'][^"']*\bactive\b[^"']*["'][^>]*>\s*<a\b[^>]*>\s*(\d+)\s*<\/a>/i);
  const last = Math.max(0, ...[...pagination.matchAll(/<a\b[^>]*href=["'][^"']*\/home-search\?page=(\d+)[^"']*["'][^>]*>\s*\d+\s*<\/a>/gi)].map(m => Number(m[1])));
  const ids = [...new Set([...html.matchAll(/\/property\/([a-f0-9]{32})(?![a-f0-9])/g)].map(m => m[1]))];
  if (!active || Number(active[1]) !== expected || last < expected || !ids.length || ids.length > PAGE_SIZE || (expected < last && ids.length !== PAGE_SIZE)) return null;
  const m = html.match(/Information on this site was last updated\s*(\d{1,2}\/\d{1,2}\/\d{4},\s*\d{1,2}:\d{2}\s*[AP]M\s*UTC)/i);
  const time = m ? Date.parse(m[1]) : NaN;
  return { ids, page: expected, last, feedTime: Number.isFinite(time) ? time : null };
}

export function validatedCatalogue(pages: ListingPage[]): { ids: string[]; feedTime: number | null } | null {
  if (!pages.length || pages[0].last !== pages.length || pages.length > MAX_PAGES) return null;
  const ids = new Set<string>();
  // The legacy app reports page-specific update times, not one catalogue-wide value.
  // A missing timestamp is unknown; otherwise use the oldest reported timestamp.
  const feedTime = pages.some(p => p.feedTime === null) ? null : Math.min(...pages.map(p => p.feedTime!));
  for (let i = 0; i < pages.length; i++) {
    const p = pages[i];
    if (p.page !== i+1 || p.last !== pages.length || !p.ids.length || p.ids.length > PAGE_SIZE || (i < pages.length-1 && p.ids.length !== PAGE_SIZE)) return null;
    for (const id of p.ids) {
      if (!ID.test(id) || ids.has(id)) return null;
      ids.add(id);
    }
  }
  return { ids: [...ids], feedTime };
}

const HOUR = 3600_000;
export function freshFeed(time: number | null, now = Date.now()): boolean {
  return time !== null && time <= now + 5*60_000 && now-time <= 48*HOUR;
}

/** Temporary or stale catalogue responses never justify a permanent 410. */
export function confirmsRemoval(xml: string, id: string, now = Date.now()): boolean {
  if (!ID.test(id) || !xml.includes("<!-- crawl:complete -->") || xml.includes(`/property/${id}<`) || (xml.match(/<url>/g)?.length ?? 0) <= 100) return false;
  const stamp = xml.match(/<!-- checked:(\d+); feed:(\d+) -->/);
  if (!stamp) return false;
  const checked = Number(stamp[1]);
  return checked <= now+5*60_000 && now-checked <= 2*HOUR && freshFeed(Number(stamp[2]),now);
}
