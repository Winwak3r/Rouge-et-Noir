"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

const SEEN = "rn-partner-splash";
/** Logo Rouge & Noir seul en grand, puis son déplacement vers sa place, puis la barre de chargement */
const INTRO = 1300;
const MOVE = 700;
const LOADING = 5000;

/** Script lancé avant l'affichage : déjà vu dans cette visite → l'écran de chargement n'apparaît pas du tout */
export const SPLASH_SEEN_SCRIPT = `try{if(sessionStorage.getItem("${SEEN}"))document.documentElement.setAttribute("data-splash-seen","")}catch(e){}`;

/**
 * Écran de chargement « partenaire » avant l'accès au site, plein écran et opaque (le site n'est pas visible derrière) :
 * 1. le logo Rouge & Noir seul, en grand, au centre ;
 * 2. il glisse et rétrécit jusqu'à sa place à côté du logo du partenaire, pendant que le reste apparaît ;
 * 3. mention « Partenaire », texte, barre de chargement sur 5 secondes ; puis le site.
 * Une seule fois par visite (onglet). Un clic sur les logos ouvre le site du partenaire s'il y en a un.
 * Rendu dès le serveur (pas d'éclair du site) ; sans JavaScript, il s'efface seul (CSS).
 */
export function PartnerSplash({ partnerLogo, text, url, name }: { partnerLogo: ReactNode; text: string; url: string; name: string }) {
  const [open, setOpen] = useState(true);
  const [phase, setPhase] = useState<"intro" | "move" | "partner">("intro");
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
    let raf = 0;
    const timers: number[] = [];
    // 2. le grand logo rejoint sa place (même taille et même position que le petit logo de la fenêtre partenaire)
    timers.push(
      window.setTimeout(() => {
        const b = big.current,
          s = slot.current;
        if (b && s) {
          const rb = b.getBoundingClientRect(),
            rs = s.getBoundingClientRect();
          const dx = rs.left + rs.width / 2 - (rb.left + rb.width / 2),
            dy = rs.top + rs.height / 2 - (rb.top + rb.height / 2);
          b.style.animation = "none"; // l'animation d'apparition ne doit pas bloquer le déplacement
          void b.offsetWidth;
          b.style.transition = `transform ${MOVE}ms cubic-bezier(.65,0,.35,1), border-radius ${MOVE}ms`;
          b.style.transform = `translate(${dx}px, ${dy}px) scale(${rs.width / rb.width})`;
        }
        setPhase("move");
      }, INTRO),
    );
    // 3. la fenêtre partenaire et la barre de chargement
    timers.push(
      window.setTimeout(() => {
        setPhase("partner");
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
      }, INTRO + MOVE),
    );
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      cancelAnimationFrame(raf);
      root.removeAttribute("data-splash-on");
    };
  }, []);

  if (!open) return null;
  const shown = phase !== "intro"; // le reste apparaît pendant le déplacement du logo

  return (
    <div className="partner-splash fixed inset-0 z-[100] bg-page text-noir" role="status" aria-live="polite" aria-label={`Chargement — partenaire : ${name}`}>
      <div className="flex h-full flex-col items-center justify-center gap-6 px-6 text-center">
        <span className={`rounded bg-neutral-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-neutral-500 transition-opacity duration-500 ${shown ? "opacity-100" : "opacity-0"}`}>
          Partenaire
        </span>
        <button
          type="button"
          disabled={!url}
          onClick={() => url && window.open(url, "_blank", "noopener,noreferrer")}
          className="flex items-center justify-center gap-5 disabled:cursor-default"
          aria-label={url ? `Découvrir ${name}` : name}
        >
          <span className={`flex h-20 items-center transition-all duration-500 sm:h-24 ${shown ? "translate-x-0 opacity-100" : "-translate-x-6 opacity-0"}`}>{partnerLogo}</span>
          <span aria-hidden className={`text-3xl font-light text-neutral-400 transition-opacity delay-200 duration-500 ${shown ? "opacity-100" : "opacity-0"}`}>
            ×
          </span>
          {/* place du logo Rouge & Noir : le grand logo vient s'y poser, puis cède la place */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={slot} src="/icon-192.png" alt="Rouge & Noir" className={`h-20 w-20 rounded-2xl shadow-lg sm:h-24 sm:w-24 ${phase === "partner" ? "" : "invisible"}`} />
        </button>
        <div className={`flex flex-col items-center gap-6 transition-all duration-500 ${shown ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"}`}>
          {text && <p className="max-w-md font-display text-2xl font-bold uppercase leading-tight tracking-wide sm:text-3xl">{text}</p>}
          <div className="w-72 max-w-full">
            <div className="h-2 overflow-hidden rounded-full bg-neutral-200">
              <span className="partner-splash-bar block h-full rounded-full bg-rouge" style={pct > 0 ? { width: `${pct}%`, animation: "none" } : undefined} />
            </div>
            <p className="mt-2 text-xs font-semibold tabular-nums text-neutral-500">Chargement… {Math.round(pct)} %</p>
          </div>
          {url && <p className="text-xs font-semibold text-rouge">Découvrir {name} ↗</p>}
        </div>
      </div>
      {/* 1. le logo Rouge & Noir en grand, au centre */}
      {phase !== "partner" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={big}
          src="/icon-512.png"
          alt=""
          aria-hidden
          className="partner-splash-big pointer-events-none absolute left-1/2 top-1/2 -ml-[min(22vmin,130px)] -mt-[min(22vmin,130px)] h-[min(44vmin,260px)] w-[min(44vmin,260px)] rounded-[2rem] shadow-2xl"
        />
      )}
    </div>
  );
}
