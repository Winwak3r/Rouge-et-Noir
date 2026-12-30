"use client";

import Link from "next/link";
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
  const chips = useRef(new Map<string, HTMLElement>());
  const BAR_H = 52;

  const choose = (key: string) => {
    if (key === sel) return;
    setSel(key);
    // téléphone : la pastille choisie reste visible dans la rangée qui défile
    chips.current.get(key)?.scrollIntoView({ behavior: "smooth", inline: "nearest", block: "nearest" });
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

  // Mon rang dans chaque ligue (toutes ses compétitions), affiché en haut à droite de sa pastille
  const myRank = useMemo(() => {
    const out = new Map<string, string>();
    if (!props.me) return out;
    for (const v of props.views) {
      const r = computeRows(v, v.competitions).find((x) => x.userId === props.me);
      if (r) out.set(v.key, r.rank === 1 ? "1er" : `${r.rank}e`);
    }
    return out;
  }, [props.views, props.me]);

  /** Pastille d'une ligue : image ronde + nom (+ couronne si administrateur) ; remplie de rouge si choisie */
  const chip = (v: BoardView, small: boolean) => {
    const on = v.key === sel;
    const admin = props.adminKeys?.includes(v.key);
    const rank = myRank.get(v.key);
    const button = (
      <button
        key={v.key}
        ref={small ? undefined : (el) => void (el ? chips.current.set(v.key, el) : chips.current.delete(v.key))}
        type="button"
        role="tab"
        aria-selected={on}
        title={v.name}
        onClick={() => choose(v.key)}
        className={`relative inline-flex shrink-0 items-center gap-1.5 rounded-full border text-[13px] transition-colors ${small ? "h-8 p-0.5 sm:pr-3" : "h-8 py-0.5 pl-0.5 pr-3"} ${
          on ? "border-rouge bg-rouge font-bold text-white" : "border-neutral-300 bg-[var(--color-surface)] text-neutral-600 hover:border-neutral-500 hover:text-noir"
        }`}
      >
        <span className={`block h-7 w-7 shrink-0 overflow-hidden rounded-full border ${on ? "border-white/60" : "border-neutral-200"} bg-white`}>{image(v, 28)}</span>
        <span className={`max-w-[11rem] truncate ${small ? "hidden sm:inline" : ""}`}>{v.name}</span>
        {admin && !small && (
          <svg aria-label="Administrateur" role="img" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" className="shrink-0 opacity-80">
            <title>Administrateur</title>
            <path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z" />
          </svg>
        )}
        {/* Mon rang : en haut à droite, à cheval sur le bord de la pastille */}
        {rank && !small && (
          <span
            aria-label={`Ton classement : ${rank}`}
            className="pointer-events-none absolute -right-1.5 -top-2.5 rounded-full bg-rouge px-1.5 font-sans text-[11px] font-extrabold leading-[18px] tracking-tight text-white shadow-sm ring-2 ring-[var(--color-page)] tabular-nums"
          >
            {rank}
          </span>
        )}
      </button>
    );
    // Séparateur entre le classement général et les ligues perso
    return v.key === "general" && props.views.length > 1 ? (
      <span key={v.key} className="flex shrink-0 items-center gap-2">
        {button}
        <span aria-hidden className={`w-px shrink-0 bg-neutral-300 ${small ? "h-5" : "mx-1 h-6"}`} />
      </span>
    ) : (
      button
    );
  };

  const panel = props.panels[sel] ?? { line: null, tresors: null };

  return (
    <div className="space-y-4">
      {/* 1. Les ligues : une rangée qui défile sur téléphone, qui passe à la ligne sur ordinateur */}
      <div ref={barMark} className="space-y-3">
        <div role="tablist" aria-label="Ligue affichée" className="-mx-4 flex items-center gap-x-2.5 gap-y-3 overflow-x-auto px-4 pb-1 pt-3 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          {props.views.map((v) => chip(v, false))}
          {/* Aucune ligue perso : pastille en pointillés verts pour créer ou rejoindre une ligue */}
          {props.views.length === 1 && (
            <Link
              href="/ligues/nouvelle"
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border-[1.5px] border-dashed border-green-600 bg-transparent py-0.5 pl-0.5 pr-3 text-[13px] font-semibold text-green-600 transition-colors hover:border-green-700 hover:text-green-700"
            >
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border-[1.5px] border-dashed border-current">
                <svg aria-hidden viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </span>
              Créer / rejoindre
            </Link>
          )}
        </div>
        {/* 2. Une seule bande grise : infos de la ligue choisie, ses Trésors et ses boutons */}
        <div key={sel} className="page-enter relative z-20 rounded-xl bg-neutral-100 px-3 py-2">
          {panel.line}
          {panel.tresors}
        </div>
      </div>

      {/* 3. Le classement : titre, partenaire, compétitions et loupe sur une seule ligne */}
      <section className="pt-1">
        <StandingsBoard
          views={props.views}
          initial={sel}
          forcedKey={sel}
          hideSelector
          hideHeading
          me={props.me}
          logos={props.logos}
          prizes={props.prizes}
          toolbarStart={
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
              <h2 className={T}>Classement</h2>
              {props.rankSponsor}
            </div>
          }
        />
      </section>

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
              <div role="tablist" aria-label="Ligue affichée" className="ml-1 flex min-w-0 gap-1.5 overflow-x-auto sm:gap-2">
                {props.views.map((v) => chip(v, true))}
              </div>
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
