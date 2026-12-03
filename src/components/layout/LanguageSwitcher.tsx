"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LOCALES, localeFromPath } from "@/content/i18n";
import { cn } from "@/lib/utils";

const Globe = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <circle cx="12" cy="12" r="10" />
    <path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20" />
  </svg>
);

/** Header language menu: English site, Spanish and German overview pages. */
export function LanguageSwitcher() {
  const current = localeFromPath(usePathname() || "/");
  const active = LOCALES.find((l) => l.code === current)!;
  return (
    <div className="group relative">
      <button type="button" aria-label={`Language: ${active.label}`} className="flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-2 text-sm font-semibold text-white/80 hover:text-white">
        <Globe /> {active.short}
      </button>
      <div className="invisible absolute right-0 top-full z-50 pt-2 opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
        <ul className="w-[180px] rounded-xl border border-line bg-white p-2 text-ink shadow-[var(--shadow-lift)]">
          {LOCALES.map((l) => (
            <li key={l.code}>
              <Link href={l.href} hrefLang={l.hreflang} lang={l.code} aria-current={l.code === current ? "page" : undefined} className={cn("flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-semibold hover:bg-paper", l.code === current && "text-red")}>
                {l.label} <span className="text-xs text-muted">{l.short}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Mobile menu row of language links. */
export function LanguageLinks({ onNavigate }: { onNavigate?: () => void }) {
  const current = localeFromPath(usePathname() || "/");
  return (
    <div className="flex items-center gap-2 px-3 py-4" aria-label="Language" role="group">
      <Globe size={18} />
      {LOCALES.map((l) => (
        <Link key={l.code} href={l.href} hrefLang={l.hreflang} lang={l.code} onClick={onNavigate} aria-current={l.code === current ? "page" : undefined} className={cn("rounded-full border px-3 py-1.5 text-sm font-semibold", l.code === current ? "border-ink bg-ink text-white" : "border-line")}>
          {l.label}
        </Link>
      ))}
    </div>
  );
}
