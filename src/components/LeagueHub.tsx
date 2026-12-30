"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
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
 * « Mes Ligues », version épurée (ordinateur et téléphone) :
 *  1. les ligues en pastilles (la ligue choisie entourée de rouge) ;
 *  2. une ligne d'infos de la ligue choisie avec ses boutons (Inviter, Gérer, « ⋯ »), puis ses Trésors du Terroir ;
 *  3. le classement (titre et partenaire sur la même ligne).
 * Au défilement : barre fixe avec les petites pastilles et le bouton « + ».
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

  const [sheet, setSheet] = useState(false);
  useEffect(() => {
    if (!sheet) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setSheet(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [sheet]);

  const general = props.views.find((v) => v.key === "general");
  const leagues = props.views.filter((v) => v.key !== "general");
  const current = props.views.find((v) => v.key === sel) ?? props.views[0];
  const isAdmin = (key: string) => props.adminKeys?.includes(key) ?? false;

  const crown = (
    <svg aria-label="Administrateur" role="img" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" className="shrink-0 opacity-70">
      <title>Administrateur</title>
      <path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z" />
    </svg>
  );
  const globe = (
    <svg aria-hidden viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
    </svg>
  );
  const avatar = (v: BoardView, cls: string) =>
    v.key === "general" ? (
      <span className={`grid shrink-0 place-items-center rounded-full bg-neutral-100 text-neutral-700 ${cls}`}>
        {globe}
      </span>
    ) : (
      <span className={`block shrink-0 overflow-hidden rounded-full border border-neutral-200 ${cls}`}>{image(v, 32)}</span>
    );

  /** Ordinateur : le Général R&N à part, puis mes ligues dans une barre segmentée (la ligue choisie en rouge) */
  const pcBar = (small: boolean) => (
    <div role="tablist" aria-label="Ligue affichée" className={`flex min-w-0 items-center gap-1.5 ${small ? "" : "flex-wrap"}`}>
      {general && (
        <button
          type="button"
          role="tab"
          aria-selected={sel === "general"}
          onClick={() => choose("general")}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-sm transition-colors ${small ? "h-8" : "h-9"} ${
            sel === "general" ? "border-rouge bg-rouge font-bold text-white" : "border-neutral-300 text-neutral-600 hover:border-neutral-500 hover:text-noir"
          }`}
        >
          {globe}
          Général R&amp;N
          {mine.get("general") && <span className={sel === "general" ? "text-white/85" : "text-neutral-400"}>· {mine.get("general")!.rank}</span>}
        </button>
      )}
      {leagues.length > 0 && <span aria-hidden className="mx-1 h-6 w-px shrink-0 bg-neutral-300" />}
      {leagues.length > 0 && (
        <div className={`flex min-w-0 gap-0.5 rounded-xl bg-neutral-100 p-0.5 ${small ? "overflow-x-auto [scrollbar-width:none]" : "flex-wrap"}`}>
          {leagues.map((v) => {
            const on = v.key === sel;
            const m = mine.get(v.key);
            return (
              <button
                key={v.key}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => choose(v.key)}
                title={v.name}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-[10px] pl-1 pr-2.5 text-sm transition-colors ${small ? "h-7" : "h-8"} ${
                  on ? "bg-rouge font-bold text-white shadow-sm" : "text-neutral-600 hover:bg-[var(--color-surface)] hover:text-noir"
                }`}
              >
                {avatar(v, small ? "h-5 w-5" : "h-6 w-6")}
                <span className="max-w-[11rem] truncate">{v.name}</span>
                {isAdmin(v.key) && crown}
                {m && <span className={on ? "text-white/85" : "text-neutral-400"}>· {m.rank}</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );

  /** Téléphone : un bouton avec la ligue en cours (rang, points) qui ouvre la liste en bas d'écran */
  const mobileButton = (small: boolean) => {
    const m = mine.get(current.key);
    return (
      <button
        type="button"
        onClick={() => setSheet(true)}
        aria-haspopup="dialog"
        className={`flex min-w-0 items-center gap-2.5 rounded-xl border-2 border-rouge bg-[var(--color-surface)] text-left ${small ? "h-9 flex-1 px-2" : "w-full px-2.5 py-2"}`}
      >
        {avatar(current, small ? "h-6 w-6" : "h-8 w-8")}
        <span className="min-w-0 flex-1">
          <span className={`block truncate font-bold text-noir ${small ? "text-sm" : "text-base"}`}>{current.name}</span>
          {!small && m && (
            <span className="block text-xs text-neutral-500">
              {m.rank} sur {m.of} · {m.pts} pts
            </span>
          )}
        </span>
        <svg aria-hidden viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-neutral-600">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
    );
  };

  const panel = props.panels[sel] ?? { line: null, tresors: null };

  return (
    <div className="space-y-4">
      {/* 1. Les ligues : une rangée qui défile sur téléphone, qui passe à la ligne sur ordinateur */}
      <div ref={barMark} className="space-y-3">
        <div className="hidden sm:block">{pcBar(false)}</div>
        <div className="sm:hidden">{mobileButton(false)}</div>
        {/* 2. Infos et boutons de la ligue choisie, puis ses Trésors du Terroir */}
        <div key={sel} className="page-enter space-y-2">
          {panel.line}
          {panel.tresors}
        </div>
      </div>

      <div className="border-t border-neutral-200" />

      {/* 3. Le classement */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <h2 className={T}>Classement</h2>
          {props.rankSponsor}
        </div>
        <StandingsBoard views={props.views} initial={sel} forcedKey={sel} hideSelector hideHeading me={props.me} logos={props.logos} prizes={props.prizes} />
      </section>

      {/* Téléphone : liste des ligues en bas d'écran */}
      {mounted &&
        sheet &&
        createPortal(
          <div className="fixed inset-0 z-[60] sm:hidden" onClick={() => setSheet(false)}>
            <div className="absolute inset-0 bg-black/45" />
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Choisir une ligue"
              onClick={(e) => e.stopPropagation()}
              className="absolute inset-x-0 bottom-0 max-h-[80vh] overflow-y-auto rounded-t-2xl bg-[var(--color-surface)] px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-2 shadow-2xl"
            >
              <div aria-hidden className="mx-auto mb-2 h-1 w-10 rounded-full bg-neutral-300" />
              {props.views.map((v, i) => {
                const on = v.key === sel;
                const m = mine.get(v.key);
                return (
                  <button
                    key={v.key}
                    type="button"
                    onClick={() => {
                      choose(v.key);
                      setSheet(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left text-[15px] hover:bg-neutral-100 ${on ? "font-bold text-noir" : "text-neutral-700"} ${
                      i === 0 && v.key === "general" ? "mb-1 border-b border-neutral-200" : ""
                    }`}
                  >
                    {avatar(v, "h-8 w-8")}
                    <span className="flex min-w-0 flex-1 items-center gap-1.5">
                      <span className="truncate">{v.name}</span>
                      {isAdmin(v.key) && crown}
                    </span>
                    {on ? (
                      <svg aria-label="Ligue affichée" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-rouge">
                        <path d="M5 12l5 5L20 7" />
                      </svg>
                    ) : (
                      m && <span className="shrink-0 text-xs text-neutral-500">{m.rank}</span>
                    )}
                  </button>
                );
              })}
              <a href="/ligues/nouvelle" className="mt-1 flex items-center gap-3 border-t border-neutral-200 px-2 pb-1 pt-3 text-[15px] font-semibold text-green-700">
                <svg aria-hidden viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                Créer / rejoindre une ligue
              </a>
            </div>
          </div>,
          document.body,
        )}

      {/* Barre fixe au défilement, rendue dans <body> */}
      {mounted &&
        createPortal(
          <div
            aria-hidden={!showBar}
            className={`fixed inset-x-0 z-[25] border-b border-neutral-200 bg-[var(--header-bg)] shadow-sm transition-all duration-300 ${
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
              <span className="shrink-0 font-display text-xl font-bold uppercase tracking-wide text-rouge sm:text-2xl">Mes Ligues</span>
              <div className="ml-1 hidden min-w-0 flex-1 sm:block">{pcBar(true)}</div>
              <div className="ml-1 flex min-w-0 flex-1 sm:hidden">{mobileButton(true)}</div>
              <a
                href="/ligues/nouvelle"
                aria-label="Créer ou rejoindre une ligue"
                title="Créer ou rejoindre une ligue"
                tabIndex={showBar ? 0 : -1}
                className="ml-auto grid h-9 w-9 shrink-0 place-items-center rounded-full bg-green-600 text-white shadow-sm transition-colors hover:bg-green-700"
              >
                <svg aria-hidden viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </a>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
