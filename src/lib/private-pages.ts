/** Public marketing remains measurable; personal recruiting and office pages are never advertising surfaces. */
export function privatePath(path: string): boolean {
  return /^\/(?:virtual-office|broker-office)(?:\/|$)|^\/join\/(?:onboarding|review|status)(?:\/|$)|^\/api\/(?:virtual-office|agent-docs|onboarding)(?:\/|$)/i.test(path);
}
export function privateHref(href: string): boolean {
  try { const u = new URL(href, "https://prime1realty.net"); return privatePath(u.pathname) || u.searchParams.has("t"); }
  catch { return false; }
}
