"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LOCALES, localeFromPath } from "@/content/i18n";
import { cn } from "@/lib/utils";

const Globe = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <circle cx="12" cy="12" r="10" />
    <path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20" />
  </svg>
);

/** Header language menu: English site, Spanish and German overview pages. Opens on tap/click (hover is unreliable on phones). */
export function LanguageSwitcher() {
  const current = localeFromPath(usePathname() || "/");
  const active = LOCALES.find((l) => l.code === current)!;
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={`Language: ${active.label}`}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((o) => !o)}
        className="flex h-11 items-center gap-1.5 whitespace-nowrap rounded-md px-2 text-sm font-semibold text-white/80 hover:text-white min-[360px]:px-2.5"
      >
        <Globe size={18} /> <span className="max-[359px]:sr-only">{active.short}</span>
      </button>
      {open && (
        <div className="fixed right-3 top-[68px] z-50 pt-1 sm:absolute sm:right-0 sm:top-full sm:pt-2">
          <ul className="w-[180px] rounded-xl border border-line bg-white p-2 text-ink shadow-[var(--shadow-lift)]">
            {LOCALES.map((l) => (
              <li key={l.code}>
                <Link href={l.href} hrefLang={l.hreflang} lang={l.code} onClick={() => setOpen(false)} aria-current={l.code === current ? "page" : undefined} className={cn("flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-semibold hover:bg-paper", l.code === current && "text-red")}>
                  {l.label} <span className="text-xs text-muted">{l.short}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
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
