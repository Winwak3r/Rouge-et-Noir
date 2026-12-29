"use client";

import { useEffect, useState, type ReactNode } from "react";

const SEEN = "rn-partner-splash";
const DURATION = 5000;

/**
 * Fenêtre « partenaire » à l'ouverture du site : une seule fois par visite (onglet), fermée toute seule au bout
 * de 5 secondes (barre de temps), par la croix ou la touche Échap. Un clic ouvre le site du partenaire s'il y en a un.
 */
export function PartnerSplash({ partnerLogo, text, url, name }: { partnerLogo: ReactNode; text: string; url: string; name: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SEEN)) return;
      sessionStorage.setItem(SEEN, "1");
    } catch {
      // stockage indisponible : on affiche quand même, une fois
    }
    setOpen(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => setOpen(false), DURATION);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!open) return null;

  const go = () => {
    if (url) window.open(url, "_blank", "noopener,noreferrer");
    setOpen(false);
  };

  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-black/55 p-4 backdrop-blur-[2px] animate-[fadeIn_.25s_ease-out]" onClick={() => setOpen(false)}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Partenaire : ${name}`}
        onClick={(e) => {
          e.stopPropagation();
          go();
        }}
        className={`relative w-full max-w-sm overflow-hidden rounded-2xl border-2 border-rouge bg-surface text-noir shadow-2xl ${url ? "cursor-pointer" : ""}`}
      >
        <button
          type="button"
          aria-label="Fermer"
          onClick={(e) => {
            e.stopPropagation();
            setOpen(false);
          }}
          className="absolute right-2 top-2 z-10 grid h-8 w-8 place-items-center rounded-full bg-neutral-100 text-neutral-700 transition-colors hover:bg-neutral-200 hover:text-noir"
        >
          <svg aria-hidden viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
        <div className="flex flex-col items-center gap-4 px-6 pb-6 pt-8 text-center">
          <span className="rounded bg-neutral-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-neutral-500">Partenaire</span>
          <div className="flex items-center justify-center gap-4">
            <span className="flex h-16 items-center">{partnerLogo}</span>
            <span aria-hidden className="text-2xl font-light text-neutral-400">×</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icon-192.png" alt="Rouge & Noir" className="h-16 w-16 rounded-xl" />
          </div>
          {text && <p className="font-display text-xl font-bold uppercase leading-tight tracking-wide">{text}</p>}
          {url && <p className="text-xs font-semibold text-rouge">Découvrir {name} ↗</p>}
        </div>
        {/* temps restant avant la fermeture */}
        <span aria-hidden className="block h-1 origin-left bg-rouge animate-[splashBar_5s_linear_forwards]" />
      </div>
    </div>
  );
}
