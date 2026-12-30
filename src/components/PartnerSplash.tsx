"use client";

import { useEffect, useState, type ReactNode } from "react";

const SEEN = "rn-partner-splash";
/** Le partenariat seul, en grand ; puis il rétrécit jusqu'à sa place ; puis la barre de chargement */
const INTRO = 1300;
const MOVE = 700;
const LOADING = 5000;

/** Script lancé avant l'affichage : déjà vu dans cette visite → l'écran de chargement n'apparaît pas du tout */
export const SPLASH_SEEN_SCRIPT = `try{if(sessionStorage.getItem("${SEEN}"))document.documentElement.setAttribute("data-splash-seen","")}catch(e){}`;

/**
 * Écran de chargement « partenaire » avant l'accès au site, plein écran et opaque (le site n'est pas visible derrière) :
 * 1. le partenariat en grand au centre (logo du partenaire × logo Rouge & Noir, et la phrase sur une seule ligne) ;
 * 2. il rétrécit jusqu'à sa place habituelle, pendant que la mention « Partenaire » et la barre apparaissent ;
 * 3. barre de chargement sur 5 secondes ; puis le site.
 * Les étapes 1 et 2 sont en CSS (visibles dès la première image, avant même le JavaScript).
 * Une seule fois par visite (onglet). Un clic sur les logos ouvre le site du partenaire s'il y en a un.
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
      // stockage indisponible
    }
    root.setAttribute("data-splash-on", "");
    let raf = 0;
    const timer = window.setTimeout(() => {
      const start = performance.now();
      const tick = () => {
        const p = Math.min(100, ((performance.now() - start) / LOADING) * 100);
        setPct(p);
        if (p < 100) raf = requestAnimationFrame(tick);
        else {
          root.setAttribute("data-splash-seen", "");
          root.removeAttribute("data-splash-on"); // la page défile de nouveau
          setOpen(false);
        }
      };
      raf = requestAnimationFrame(tick);
    }, INTRO + MOVE);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
      root.removeAttribute("data-splash-on");
    };
  }, []);

  if (!open) return null;

  return (
    <div className="partner-splash fixed inset-0 z-[100] overflow-hidden bg-page text-noir" role="status" aria-live="polite" aria-label={`Chargement — partenaire : ${name}`}>
      <div className="flex h-full flex-col items-center justify-center gap-6 px-4 text-center">
        <span className="splash-after rounded bg-neutral-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-neutral-500">Partenaire</span>
        {/* Le partenariat : en grand d'abord, puis à sa place */}
        <div className="splash-partnership flex max-w-full flex-col items-center gap-5">
          <button
            type="button"
            disabled={!url}
            onClick={() => url && window.open(url, "_blank", "noopener,noreferrer")}
            className="flex items-center justify-center gap-5 disabled:cursor-default"
            aria-label={url ? `Découvrir ${name}` : name}
          >
            <span className="flex h-20 items-center sm:h-24">{partnerLogo}</span>
            <span aria-hidden className="text-3xl font-light text-neutral-400">
              ×
            </span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icon-192.png" alt="Rouge & Noir" className="h-20 w-20 rounded-2xl shadow-lg sm:h-24 sm:w-24" />
          </button>
          {/* Sur une seule ligne : la taille du texte suit la largeur de l'écran */}
          {text && <p className="max-w-full whitespace-nowrap font-display text-[clamp(0.8rem,3.6vw,1.875rem)] font-bold uppercase leading-tight tracking-wide">{text}</p>}
        </div>
        <div className="splash-after w-72 max-w-full">
          <div className="h-2 overflow-hidden rounded-full bg-neutral-200">
            {/* la largeur suit le script ; l'animation CSS prend le relais tant qu'il n'a pas démarré */}
            <span className="partner-splash-bar block h-full rounded-full bg-rouge" style={pct > 0 ? { width: `${pct}%`, animation: "none" } : undefined} />
          </div>
          <p className="mt-2 text-xs font-semibold tabular-nums text-neutral-500">Chargement… {Math.round(pct)} %</p>
          {url && <p className="mt-3 text-xs font-semibold text-rouge">Découvrir {name} ↗</p>}
        </div>
      </div>
    </div>
  );
}
