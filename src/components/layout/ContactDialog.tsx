"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { site } from "@/config/site";
import { trackCustom } from "@/lib/meta";
import { IconClock, IconClose } from "@/components/icons";

/**
 * Desktop computers can't place calls from a tel: link, so on desktop (mouse + hover) every phone
 * link opens this panel instead: number + copy, a scan-to-call QR code, and links to the service-specific intake forms.
 * Phones keep native tap-to-call. The office number is calls only (no texting).
 *
 * Tracking: opening the panel or copying the number are custom events (no real contact yet).
 */
const isDesktop = () =>
  typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

export function ContactDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  const [from, setFrom] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    // Capture phase on window runs before React's handlers, so the click is never logged as a Meta "Contact".
    const onClick = (e: MouseEvent) => {
      if (!isDesktop() || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return;
      const a = (e.target as Element | null)?.closest?.('a[href^="tel:"]');
      if (!a) return;
      e.preventDefault();
      e.stopPropagation();
      const loc = a.closest("[data-loc]")?.getAttribute("data-loc") ?? window.location.pathname;
      setFrom(loc);
      setCopied(false);
      ref.current?.showModal();
      trackCustom("ContactPanelOpen", { cta_location: loc });
    };
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, []);

  const close = () => ref.current?.close();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(site.phone.display);
      setCopied(true);
      trackCustom("PhoneNumberCopied", { cta_location: from });
    } catch {
      /* ignore */
    }
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="contact-dialog-title"
      onClick={(e) => e.target === ref.current && close()}
      className="m-auto w-[min(860px,calc(100vw-2rem))] overflow-hidden rounded-[18px] p-0 text-ink shadow-[var(--shadow-lift)] backdrop:bg-black/60"
    >
      <div className="grid md:grid-cols-[1.05fr_1fr]">
        {/* Left: number + QR */}
        <div className="bg-ink p-7 text-white">
          <p className="eyebrow text-[#ff5a5a]">Call Prime 1</p>
          <h2 id="contact-dialog-title" className="mt-3 text-3xl leading-tight">Talk to a licensed professional</h2>
          <div className="mt-5 flex items-center gap-3">
            <span className="font-display text-[2.1rem] tabular-nums">{site.phone.display}</span>
            <button type="button" onClick={copy} className="rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/20">
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-white/65">
            <IconClock size={15} /> {site.phone.answered}
          </p>
          <figure className="mt-6 flex items-center gap-5 rounded-xl bg-white p-4 text-ink">
            <Image src="/qr/call-prime1.svg" alt="QR code that calls Prime 1 Realty" width={140} height={140} className="h-auto w-[130px] shrink-0" unoptimized />
            <figcaption>
              <span className="block text-lg font-semibold">Scan to call from your phone</span>
              <span className="mt-1 block text-sm text-muted">Point your phone&apos;s camera at the code and tap the number to call our office.</span>
            </figcaption>
          </figure>
        </div>

        {/* Right: call me back */}
        <div className="relative p-7">
          <button type="button" onClick={close} aria-label="Close" className="absolute right-3 top-3 grid size-10 place-items-center rounded-lg hover:bg-paper">
            <IconClose size={20} />
          </button>
          <h3 className="pr-10 text-2xl leading-tight">Request a consultation</h3>
          <p className="mt-2 text-muted">Tell us about a property you want to sell or a management proposal you need.</p>
          <Link href="/get-started" onClick={close} className="btn btn-red mt-5">Get started online</Link>
        </div>
      </div>
    </dialog>
  );
}
