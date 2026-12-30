"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode, type TouchEvent } from "react";
import { createPortal } from "react-dom";
import type { CompetitionCode } from "@/lib/competitions";
import { LeagueAvatar } from "./LeagueAvatar";
import { StandingsBoard, computeRows, type BoardView } from "./StandingsBoard";
import type { Prize } from "@/lib/prizes";
import { onPageScroll } from "@/lib/page-scroll";

/** Ce qui s'affiche sous les pastilles pour la ligue choisie */
export interface LeaguePanel {
  /** Ligne d'infos : description · joueurs, puis Inviter / Gérer / menu « ⋯ » */
  line: ReactNode;
  /** Mes Trésors du Terroir restants (pastilles), s'il y en a */
  tresors: ReactNode | null;
}

const T = "font-display text-xl font-bold uppercase tracking-wide text-rouge sm:text-2xl";

/**
 * « Mes Ligues » :
 *  - ordinateur : colonne « Mes classements » à gauche (rang et points dans chaque ligue), fixe au défilement ;
 *    à droite, le nom de la ligue, ses infos et boutons (Inviter, Gérer, « ⋯ »), ses Trésors, puis le classement ;
 *  - téléphone : avatars ronds des ligues (rang en badge) ; balayer le classement change de ligue (repères : ligues
 *    voisines et points) ; au défilement, barre fixe avec le nom de la ligue et les petits avatars.
 */
export function LeagueHub(props: {
  views: BoardView[];
  initial: string;
  me: string | null;
  logos: Partial<Record<CompetitionCode, string>>;
  panels: Record<string, LeaguePanel>;
  /** Ligues dont je suis administrateur */
  adminKeys?: string[];
  /** Général R&N : les lots de fin de saison (sous le podium) */
  prizes?: Prize[];
  /** « Classement présenté par » (partenaire) */
  rankSponsor?: ReactNode;
}) {
  const router = useRouter();
  const [sel, setSel] = useState(props.views.some((v) => v.key === props.initial) ? props.initial : props.views[0]?.key);
  const [top, setTop] = useState(0);
  const [showBar, setShowBar] = useState(false);
  const [mounted, setMounted] = useState(false);
  const barMark = useRef<HTMLDivElement>(null);
  const BAR_H = 52;

  const choose = (key: string) => {
    if (key === sel) return;
    setSel(key);
  };

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    const head = document.querySelector("header");
    if (!head) return;
    const measure = () => setTop(head.getBoundingClientRect().height);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(head);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const b = barMark.current?.getBoundingClientRect().top ?? Infinity;
        setShowBar(b < top);
      });
    };
    onScroll();
    const offScroll = onPageScroll(onScroll);
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      offScroll();
      window.removeEventListener("resize", onScroll);
    };
  }, [top]);

  const back = () => {
    const fromSite = document.referrer.startsWith(window.location.origin);
    if (fromSite && window.history.length > 1) router.back();
    else router.push("/");
  };

  const image = (v: BoardView, size: number) =>
    v.key === "general" ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src="/icon-192.png" alt="" className="h-full w-full object-cover" />
    ) : (
      <LeagueAvatar leagueId={v.key} name={v.name} at={v.imageAt} size={size} radius={0} className="!h-full !w-full !ring-0" />
    );

  // Mon rang et mes points dans chaque ligue (toutes ses compétitions)
  const mine = useMemo(() => {
    const out = new Map<string, { rank: string; of: number; pts: number }>();
    if (!props.me) return out;
    for (const v of props.views) {
      const rows = computeRows(v, v.competitions);
      const r = rows.find((x) => x.userId === props.me);
      if (r) out.set(v.key, { rank: r.rank === 1 ? "1er" : `${r.rank}e`, of: rows.length, pts: r.totalPoints });
    }
    return out;
  }, [props.views, props.me]);

  const idx = Math.max(0, props.views.findIndex((v) => v.key === sel));
  const current = props.views[idx];
  const prev = props.views[idx - 1];
  const next = props.views[idx + 1];
  const isAdmin = (key: string) => props.adminKeys?.includes(key) ?? false;
  /** Nom court sous les avatars du téléphone */
  const short = (v: BoardView) => (v.key === "general" ? "Général" : v.name);

  const crown = (
    <svg aria-label="Administrateur" role="img" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" className="inline shrink-0 align-[-1px] opacity-70">
      <title>Administrateur</title>
      <path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z" />
    </svg>
  );
  const globe = (size: number) => (
    <svg aria-hidden viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
    </svg>
  );
  const avatar = (v: BoardView, cls: string, iconSize: number) =>
    v.key === "general" ? (
      <span className={`grid shrink-0 place-items-center rounded-full bg-neutral-100 text-neutral-700 ${cls}`}>{globe(iconSize)}</span>
    ) : (
      <span className={`block shrink-0 overflow-hidden rounded-full border border-neutral-200 ${cls}`}>{image(v, 48)}</span>
    );

  /** Ordinateur : colonne « Mes classements » (le Général R&N en haut, puis mes ligues), qui reste visible au défilement */
  const sidebar = (
    <nav aria-label="Mes classements" className="space-y-1">
      <p className="px-2 pb-1 text-[11px] font-bold uppercase tracking-widest text-neutral-500">Mes classements</p>
      <div role="tablist" aria-orientation="vertical" aria-label="Ligue affichée" className="space-y-0.5">
        {props.views.map((v, i) => {
          const on = v.key === sel;
          const m = mine.get(v.key);
          return (
            <div key={v.key}>
              <button
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => choose(v.key)}
                className={`flex w-full items-center gap-2.5 rounded-lg py-2 pl-2 pr-2 text-left transition-colors ${
                  on ? "bg-neutral-100 shadow-[inset_3px_0_0_var(--color-rouge)]" : "hover:bg-neutral-50"
                }`}
              >
                {avatar(v, "h-9 w-9", 18)}
                <span className="min-w-0 flex-1">
                  <span className={`block truncate text-sm ${on ? "font-bold text-noir" : "text-neutral-700"}`}>
                    {v.name} {isAdmin(v.key) && crown}
                  </span>
                  {m && (
                    <span className="block text-xs text-neutral-500">
                      {m.rank} sur {m.of} · {m.pts} pts
                    </span>
                  )}
                </span>
              </button>
              {i === 0 && v.key === "general" && props.views.length > 1 && <div aria-hidden className="mx-2 my-1.5 border-t border-neutral-200" />}
            </div>
          );
        })}
      </div>
      <a href="/ligues/nouvelle" className="mt-1 flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-semibold text-green-700 hover:bg-neutral-50">
        <svg aria-hidden viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
          <path d="M12 5v14M5 12h14" />
        </svg>
        Créer / rejoindre
      </a>
    </nav>
  );

  /** Téléphone : avatars ronds (rang en badge), la ligue en cours entourée de rouge */
  const avatars = (small: boolean) => (
    <div role="tablist" aria-label="Ligue affichée" className={`flex gap-3 overflow-x-auto [scrollbar-width:none] ${small ? "" : "-mx-4 px-4 pb-1 pt-1"}`}>
      {props.views.map((v) => {
        const on = v.key === sel;
        const m = mine.get(v.key);
        return (
          <button
            key={v.key}
            type="button"
            role="tab"
            aria-selected={on}
            aria-label={`${v.name}${m ? `, ${m.rank}` : ""}`}
            onClick={() => choose(v.key)}
            className={`flex shrink-0 flex-col items-center gap-1 ${small ? "" : "w-16"}`}
          >
            <span className={`relative rounded-full border-2 p-0.5 ${on ? "border-rouge" : "border-transparent"}`}>
              {avatar(v, small ? "h-7 w-7" : "h-12 w-12", small ? 14 : 22)}
              {m && !small && (
                <span
                  className={`absolute -bottom-1 -right-1.5 rounded-full border px-1 text-[10px] font-bold leading-4 ${
                    on ? "border-rouge bg-rouge text-white" : "border-neutral-300 bg-[var(--color-surface)] text-neutral-600"
                  }`}
                >
                  {m.rank}
                </span>
              )}
            </span>
            {!small && <span className={`max-w-16 truncate text-[11px] ${on ? "font-bold text-noir" : "text-neutral-500"}`}>{short(v)}</span>}
          </button>
        );
      })}
    </div>
  );

  // Téléphone : balayer le classement vers la gauche ou la droite change de ligue.
  // Seulement au doigt, un geste nettement horizontal (≥ 60 px), pas depuis les bords de l'écran (retour de l'iPhone),
  // et pas sur ce qui défile déjà de côté (pastilles de compétitions, tableaux…).
  const swipe = useRef<{ x: number; y: number; ok: boolean } | null>(null);
  const onTouchStart = (e: TouchEvent) => {
    const t = e.touches[0];
    const edge = t.clientX < 24 || t.clientX > window.innerWidth - 24;
    const scroller = (e.target as HTMLElement).closest(".overflow-x-auto, [data-noswipe], input, textarea, select");
    swipe.current = { x: t.clientX, y: t.clientY, ok: !edge && !scroller && window.innerWidth < 1024 };
  };
  const onTouchEnd = (e: TouchEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s?.ok) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - s.x,
      dy = t.clientY - s.y;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const target = dx < 0 ? next : prev;
    if (target) choose(target.key);
  };

  const panel = props.panels[sel] ?? { line: null, tresors: null };

  return (
    <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start lg:gap-8">
      {/* Ordinateur : la colonne des classements, fixe au défilement */}
      <aside className="hidden lg:sticky lg:block" style={{ top: top + 16 }}>
        {sidebar}
      </aside>

      <div className="min-w-0 space-y-4">
        {/* 1. Téléphone : les avatars des ligues ; ordinateur : le nom de la ligue choisie */}
        <div ref={barMark} className="space-y-3">
          <div className="lg:hidden">{avatars(false)}</div>
          <h2 className="hidden font-display text-3xl font-bold uppercase leading-none tracking-wide text-noir lg:block">{current.name}</h2>
          {/* 2. Infos et boutons de la ligue choisie, puis ses Trésors du Terroir */}
          <div key={sel} className="page-enter space-y-2">
            {panel.line}
            {panel.tresors}
          </div>
        </div>

        <div className="border-t border-neutral-200" />

        {/* 3. Le classement (au doigt, balayer pour changer de ligue) */}
        <section className="space-y-3" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <h2 className={T}>Classement</h2>
            {props.rankSponsor}
          </div>
          {/* Téléphone : ligues voisines et points de repère (le balayage se devine) */}
          {props.views.length > 1 && (
            <div className="flex items-center justify-between gap-2 text-xs text-neutral-500 lg:hidden">
              <button type="button" onClick={() => prev && choose(prev.key)} disabled={!prev} className="min-w-0 flex-1 truncate text-left disabled:invisible">
                ‹ {prev ? short(prev) : ""}
              </button>
              <span aria-hidden className="flex shrink-0 items-center gap-1">
                {props.views.map((v, i) => (
                  <span key={v.key} className={`h-1.5 rounded-full transition-all ${i === idx ? "w-4 bg-rouge" : "w-1.5 bg-neutral-300"}`} />
                ))}
              </span>
              <button type="button" onClick={() => next && choose(next.key)} disabled={!next} className="min-w-0 flex-1 truncate text-right disabled:invisible">
                {next ? short(next) : ""} ›
              </button>
            </div>
          )}
          <StandingsBoard views={props.views} initial={sel} forcedKey={sel} hideSelector hideHeading me={props.me} logos={props.logos} prizes={props.prizes} />
        </section>
      </div>

      {/* Téléphone : barre fixe au défilement (avatars), rendue dans <body> ; sur ordinateur la colonne suffit */}
      {mounted &&
        createPortal(
          <div
            aria-hidden={!showBar}
            className={`fixed inset-x-0 z-[25] border-b border-neutral-200 bg-[var(--header-bg)] shadow-sm transition-all duration-300 lg:hidden ${
              showBar ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-2 opacity-0"
            }`}
            style={{ top, height: BAR_H }}
          >
            <div className="mx-auto flex h-full max-w-5xl items-center gap-2 px-4">
              <button type="button" onClick={back} aria-label="Retour" tabIndex={showBar ? 0 : -1} className="-ml-1 grid h-9 w-9 shrink-0 place-items-center rounded-full text-noir hover:bg-neutral-100 hover:text-rouge">
                <svg aria-hidden viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 12H5M12 19l-7-7 7-7" />
                </svg>
              </button>
              <span aria-hidden className="h-6 w-px shrink-0 bg-neutral-300" />
              <span className="min-w-0 shrink truncate font-display text-lg font-bold uppercase tracking-wide text-noir">{current.name}</span>
              <div className="ml-auto min-w-0 shrink-0">{avatars(true)}</div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
