"use client";

import { useEffect, useState, type ReactNode } from "react";

const SEEN = "rn-partner-splash";
const DURATION = 5000;

/** Script lancé avant l'affichage : déjà vu dans cette visite → l'écran de chargement n'apparaît pas du tout */
export const SPLASH_SEEN_SCRIPT = `try{if(sessionStorage.getItem("${SEEN}"))document.documentElement.setAttribute("data-splash-seen","")}catch(e){}`;

/**
 * Écran de chargement « partenaire » avant l'accès au site : plein écran et opaque (le site n'est pas visible
 * derrière), logos du partenaire et de Rouge & Noir, mention « Partenaire », barre de chargement sur 5 secondes.
 * Une seule fois par visite (onglet). Un clic sur les logos ouvre le site du partenaire s'il y en a un.
 * Rendu dès le serveur (pas d'éclair du site avant son apparition) ; sans JavaScript, il s'efface seul (CSS).
 */
export function PartnerSplash({ partnerLogo, text, url, name }: { partnerLogo: ReactNode; text: string; url: string; name: string }) {
  const [open, setOpen] = useState(true);
  const [pct, setPct] = useState(0);

  useEffect(() => {
    const root = document.documentElement;
    if (root.hasAttribute("data-splash-seen")) {
      setOpen(false);
      return;
    }
    try {
      sessionStorage.setItem(SEEN, "1");
    } catch {
      // stockage indisponible : affiché à chaque page, tant pis
    }
    root.setAttribute("data-splash-on", "");
    const start = performance.now();
    let raf = 0;
    const tick = () => {
      const p = Math.min(100, ((performance.now() - start) / DURATION) * 100);
      setPct(p);
      if (p < 100) raf = requestAnimationFrame(tick);
      else {
        root.setAttribute("data-splash-seen", "");
        setOpen(false);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      root.removeAttribute("data-splash-on");
    };
  }, []);

  if (!open) return null;

  return (
    <div className="partner-splash fixed inset-0 z-[100] flex flex-col items-center justify-center gap-6 bg-page px-6 text-center text-noir" role="status" aria-live="polite" aria-label={`Chargement — partenaire : ${name}`}>
      <span className="rounded bg-neutral-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-neutral-500">Partenaire</span>
      <button
        type="button"
        disabled={!url}
        onClick={() => url && window.open(url, "_blank", "noopener,noreferrer")}
        className="flex items-center justify-center gap-5 disabled:cursor-default"
        aria-label={url ? `Découvrir ${name}` : name}
      >
        <span className="flex h-20 items-center sm:h-24">{partnerLogo}</span>
        <span aria-hidden className="text-3xl font-light text-neutral-400">×</span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon-192.png" alt="Rouge & Noir" className="h-20 w-20 rounded-2xl shadow-lg sm:h-24 sm:w-24" />
      </button>
      {text && <p className="max-w-md font-display text-2xl font-bold uppercase leading-tight tracking-wide sm:text-3xl">{text}</p>}
      <div className="w-full max-w-xs">
        <div className="h-2 overflow-hidden rounded-full bg-neutral-200">
          {/* la largeur suit le script ; l'animation CSS prend le relais tant qu'il n'a pas démarré */}
          <span className="partner-splash-bar block h-full rounded-full bg-rouge" style={pct > 0 ? { width: `${pct}%`, animation: "none" } : undefined} />
        </div>
        <p className="mt-2 text-xs font-semibold tabular-nums text-neutral-500">Chargement… {Math.round(pct)} %</p>
      </div>
      {url && <p className="text-xs font-semibold text-rouge">Découvrir {name} ↗</p>}
    </div>
  );
}
