"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

const SEEN = "rn-partner-splash";
/** Déroulé (ms) — à garder en phase avec les délais CSS de globals.css (.splash-*) */
const LOGO_ALONE = 1200; // logo Rouge & Noir seul, en grand
const LOGO_MOVE = 700; // il rejoint sa place dans le partenariat (encore en grand)
const BAR_START = 3600; // partenariat en grand, puis à sa place : la barre démarre
const LOADING = 5000;

/** Script lancé avant l'affichage : déjà vu dans cette visite → l'écran de chargement n'apparaît pas du tout */
export const SPLASH_SEEN_SCRIPT = `try{if(sessionStorage.getItem("${SEEN}"))document.documentElement.setAttribute("data-splash-seen","")}catch(e){}`;

/**
 * Écran de chargement « partenaire » avant l'accès au site, plein écran et opaque (le site n'est pas visible derrière) :
 * 1. le logo Rouge & Noir seul, en grand, au centre ;
 * 2. il glisse jusqu'à sa place dans le partenariat (affiché en grand), pendant que le logo du partenaire, le « × »
 *    et la phrase (sur une seule ligne) apparaissent ;
 * 3. le partenariat rétrécit jusqu'à sa place habituelle ; la mention « Partenaire » et la barre apparaissent ;
 * 4. barre de chargement sur 5 secondes ; puis le site.
 * Tout est réglé en CSS (visible dès la première image) ; le script ne fait que le déplacement du logo et la barre.
 * Une seule fois par visite (onglet). Un clic sur les logos ouvre le site du partenaire s'il y en a un.
 */
export function PartnerSplash({ partnerLogo, text, url, name }: { partnerLogo: ReactNode; text: string; url: string; name: string }) {
  const [open, setOpen] = useState(true);
  const [pct, setPct] = useState(0);
  const big = useRef<HTMLImageElement>(null);
  const slot = useRef<HTMLImageElement>(null);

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
    // départ commun du déroulé CSS et des minuteurs ci-dessous (voir globals.css)
    root.setAttribute("data-splash-go", "");
    let raf = 0;
    // 2. le grand logo rejoint sa place dans le partenariat (mesurée pendant qu'il est encore agrandi)
    const move = window.setTimeout(() => {
      const b = big.current,
        sl = slot.current;
      if (!b || !sl) return;
      const rb = b.getBoundingClientRect(),
        rs = sl.getBoundingClientRect();
      b.style.transition = `transform ${LOGO_MOVE}ms cubic-bezier(.65,0,.35,1), border-radius ${LOGO_MOVE}ms`;
      b.style.transformOrigin = "50% 50%";
      // Safari : forcer un rendu entre la pose de la transition et le déplacement, sinon il saute directement à la fin
      void b.offsetWidth;
      b.style.transform = `translate(${rs.left + rs.width / 2 - (rb.left + rb.width / 2)}px, ${rs.top + rs.height / 2 - (rb.top + rb.height / 2)}px) scale(${rs.width / rb.width})`;
    }, LOGO_ALONE);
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
          // fin du chargement : l'animation de fin de match peut s'afficher
          window.dispatchEvent(new Event("partner-splash-done"));
        }
      };
      raf = requestAnimationFrame(tick);
    }, BAR_START);
    return () => {
      window.clearTimeout(move);
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
      root.removeAttribute("data-splash-on");
      root.removeAttribute("data-splash-go");
    };
  }, []);

  if (!open) return null;

  return (
    <div className="partner-splash fixed inset-0 z-[100] overflow-hidden bg-page text-noir" role="status" aria-live="polite" aria-label={`Chargement — partenaire : ${name}`}>
      <div className="flex h-full flex-col items-center justify-center gap-6 px-4 text-center">
        {/* Le partenariat : en grand d'abord, puis à sa place */}
        <div className="splash-partnership flex max-w-full flex-col items-center gap-5">
          <button
            type="button"
            disabled={!url}
            onClick={() => url && window.open(url, "_blank", "noopener,noreferrer")}
            className="flex items-center justify-center gap-5 disabled:cursor-default"
            aria-label={url ? `Découvrir ${name}` : name}
          >
            <span className="splash-join flex h-20 items-center sm:h-24">{partnerLogo}</span>
            <span aria-hidden className="splash-join text-3xl font-light text-neutral-400">
              ×
            </span>
            {/* place du logo Rouge & Noir : le grand logo vient s'y poser, puis cède la place */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img ref={slot} src="/icon-192.png" alt="Rouge & Noir" className="splash-slot h-20 w-20 rounded-2xl shadow-lg sm:h-24 sm:w-24" />
          </button>
          {/* Sur une seule ligne : la taille du texte suit la largeur de l'écran */}
          {text && <p className="splash-join max-w-full whitespace-nowrap font-display text-[clamp(0.8rem,3.6vw,1.875rem)] font-bold uppercase leading-tight tracking-wide">{text}</p>}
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
      {/* 1. le logo Rouge & Noir seul, en grand, au centre */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={big}
        src="/icon-512.png"
        alt=""
        aria-hidden
        className="splash-big pointer-events-none absolute left-1/2 top-1/2 -ml-[min(22vmin,130px)] -mt-[min(22vmin,130px)] h-[min(44vmin,260px)] w-[min(44vmin,260px)] rounded-[2rem] shadow-2xl"
      />
    </div>
  );
}
