"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode, type TouchEvent } from "react";
import { MatchPickersButton, MatchPickersDialog } from "./MatchPickers";
import { BonusIcon } from "./BonusIcon";
import { LeagueAvatar } from "./LeagueAvatar";
import { PlayerPhoto } from "./PlayerPhoto";
import { BONUS_INFO, type BonusKind } from "@/lib/scoring/bonus";
import type { CompetitionCode } from "@/lib/competitions";
import type { Tone } from "@/lib/match-view";
import { useAccordionGroup } from "./AccordionGroup";
import { CompetitionBadge } from "./CompetitionBadge";
import { TeamLabel } from "./TeamLabel";

const BORDER: Record<CompetitionCode, string> = {
  LIGUE_1: "border-l-l1",
  EUROPA_LEAGUE: "border-l-uel",
  COUPE_DE_FRANCE: "border-l-cdf",
};
const TEXT: Record<CompetitionCode, string> = { LIGUE_1: "text-l1-txt", EUROPA_LEAGUE: "text-uel-txt", COUPE_DE_FRANCE: "text-cdf-txt" };
// Match ouvert : l'en-tête et le cadre prennent la couleur de la compétition.
const OPEN: Record<CompetitionCode, { bg: string; border: string; text: string }> = {
  LIGUE_1: { bg: "bg-l1", border: "border-y-l1 border-r-l1", text: "text-l1" },
  EUROPA_LEAGUE: { bg: "bg-[#C25400]", border: "border-y-[#C25400] border-r-[#C25400]", text: "text-[#c25400]" },
  COUPE_DE_FRANCE: { bg: "bg-cdf", border: "border-y-cdf border-r-cdf", text: "text-cdf" },
};

export interface MatchHeader {
  id: string;
  code: string; // « J9 », « 32e »…
  competition: CompetitionCode;
  competitionLabel: string; // « Ligue 1 · J9 », « Europa League · Phase de ligue »
  competitionLogo: string | null;
  dateLabel: string;
  home: { name: string; logo: string | null; rennes: boolean };
  away: { name: string; logo: string | null; rennes: boolean };
  score: { home: number; away: number; pens: string | null } | null;
  statusLabel: string;
  statusShort?: string; // libellé court sur mobile (« Pronos ouverts »)
  statusTone: Tone;
  live: string | null; // « En direct · 67’ »
  isNext: boolean;
  cancelled: boolean;
  playersCount: number; // joueurs ayant pronostiqué (au moins le score)
  playersTotal?: number; // joueurs inscrits sur le site
  /** complete : tout validé · score : score validé, aucun buteur à choisir · scorer : buteurs disponibles, à choisir · incomplete : rien */
  mine: "complete" | "score" | "scorer" | "incomplete" | null;
  /** Mon pronostic, rappelé dans l'en-tête : score, buteur (photo) et trésors jouées (avec la ligue) */
  myPick?: {
    score: string;
    scorer: { name: string; short: string; photo: string | null; number: number | null } | null;
    noScorer: boolean;
    bonuses: Array<{ kind: BonusKind; leagueId: string; leagueName: string; leagueImageAt: number | null }>;
  } | null;
}

/** Trésors jouées : l'icône du bonus, avec la photo de la ligue en médaillon. */
function PickBonuses({ list, size }: { list: NonNullable<MatchHeader["myPick"]>["bonuses"]; size: number }) {
  return (
    <span className="flex items-center gap-1">
      {list.map((b) => (
        <span key={b.leagueId} className="relative" title={`${BONUS_INFO[b.kind].name} · ${b.leagueName}`}>
          <BonusIcon kind={b.kind} size={size} />
          <LeagueAvatar
            leagueId={b.leagueId}
            name={b.leagueName}
            at={b.leagueImageAt}
            size={Math.round(size * 0.6)}
            radius={2}
            className="absolute -bottom-1 -right-1 !ring-1 ring-[var(--color-surface)]"
          />
        </span>
      ))}
    </span>
  );
}

/** Rappel de mon pronostic. Ordinateur : bloc compact à côté du match ; mobile : ligne sous la date. */
function MyPick({ p, open, variant }: { p: NonNullable<MatchHeader["myPick"]>; open: boolean; variant: "pc" | "mobile" }) {
  const muted = open ? "text-white/80" : "text-neutral-500";
  // « Aucun buteur rennais » : son badge, présenté comme une photo de joueur, numéro 0
  const photo = (size: number, card: boolean) =>
    p.scorer ? (
      <PlayerPhoto name={p.scorer.name} url={p.scorer.photo} size={size} shape={card ? "card" : "round"} number={card ? p.scorer.number : null} />
    ) : p.noScorer ? (
      <PlayerPhoto name="Aucun buteur rennais" url="/brand/aucun-buteur.png" size={size} shape={card ? "card" : "round"} number={null} />
    ) : (
      // Buteur pas encore choisi : vignette de la même forme qu'une photo de joueur, avec un « ? »
      <span
        role="img"
        aria-label="Buteur pas encore choisi"
        className={`grid shrink-0 place-items-center bg-neutral-200 font-display font-bold leading-none text-neutral-500 ring-1 ring-neutral-300 ${
          card ? "rounded-xl" : "rounded-full"
        }`}
        style={{ width: size, height: size, fontSize: Math.round(size * 0.55) }}
      >
        ?
      </span>
    );

  if (variant === "pc") {
    // Ordinateur : photo (avec numéro) · MON PRONO / score / nom du buteur · trésors
    return (
      <span className="flex w-[19rem] items-center gap-3">
        {photo(40, true)}
        <span className="min-w-0">
          <span className={`block text-[10px] font-bold uppercase tracking-wide ${muted}`}>Mon prono</span>
          <span className="block font-club text-xl font-semibold leading-none tabular-nums">{p.score}</span>
          <span className={`block max-w-[10rem] truncate text-xs ${muted}`}>{p.scorer ? p.scorer.name : p.noScorer ? "Aucun buteur rennais" : <em>Pronostic manquant</em>}</span>
        </span>
        {p.bonuses.length > 0 && <PickBonuses list={p.bonuses} size={30} />}
      </span>
    );
  }
  // Mobile : « Mon prono : 2 - 2 · (photo) M. Nagida · bonus »
  return (
    <span className={`mt-1.5 flex min-w-0 items-center gap-1.5 text-xs ${muted}`}>
      <span className={`shrink-0 font-bold ${open ? "text-white" : "text-noir"}`}>Mon prono :</span>
      <strong className={`shrink-0 font-club text-sm font-semibold tabular-nums ${open ? "text-white" : "text-noir"}`}>{p.score}</strong>
      <span aria-hidden>·</span>
      {photo(22, false)}
      {p.scorer ? (
        <span className="min-w-0 truncate">{p.scorer.short}</span>
      ) : p.noScorer ? (
        <span className="truncate">Aucun buteur</span>
      ) : (
        <em className="truncate">Prono manquant</em>
      )}
      {p.bonuses.length > 0 && (
        <>
          <span aria-hidden>·</span>
          <PickBonuses list={p.bonuses} size={20} />
        </>
      )}
    </span>
  );
}

/** Équipe : à domicile, le logo vient APRÈS le nom (symétrie avec l'équipe à l'extérieur, logo avant le nom). */
function Team({ t, open, home = false }: { t: MatchHeader["home"]; open: boolean; home?: boolean }) {
  const logo = t.logo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={t.logo} alt="" width={20} height={20} loading="lazy" className={`shrink-0 object-contain ${open ? "h-6 w-6 rounded-md bg-white p-0.5" : "h-5 w-5"}`} />
  ) : null;
  return (
    <span className={`inline-flex min-w-0 items-center gap-1.5 ${t.rennes ? "font-extrabold" : "font-semibold"}`}>
      {!home && logo}
      <TeamLabel name={t.name} rennes={t.rennes} className="truncate" />
      {home && logo}
    </span>
  );
}

export function MatchAccordion({ h, children, href }: { h: MatchHeader; children: ReactNode; href?: string }) {
  const group = useAccordionGroup();
  const router = useRouter();
  const onHeaderClick = () => {
    // Match à pronostiquer : page dédiée ; sinon l'accordéon s'ouvre
    if (href) router.push(href);
    else group?.toggle(h.id);
  };
  // Un match à pronostiquer ouvre sa page dédiée : son accordéon ne s'ouvre jamais (même via #match-… dans l'adresse)
  const open = !h.cancelled && !href && group?.openId === h.id;
  const ref = useRef<HTMLElement>(null);
  // Match à venir : « Qui a pronostiqué ? » (bouton sur ordinateur, glissement vers la gauche sur téléphone)
  const pickers = !!href && !h.cancelled;
  const [showPickers, setShowPickers] = useState(false);
  // Glissement : la tuile suit le doigt vers la gauche ; au-delà du seuil elle sort de l'écran par la gauche
  // pendant que la page des pronostiqueurs arrive par la droite ; elle revient à la fermeture.
  const touch = useRef<{ x: number; y: number; horizontal: boolean | null } | null>(null);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [slidOut, setSlidOut] = useState(false);
  const onTouchStart = (e: TouchEvent) => {
    touch.current = pickers ? { x: e.touches[0].clientX, y: e.touches[0].clientY, horizontal: null } : null;
  };
  const onTouchMove = (e: TouchEvent) => {
    const t = touch.current;
    if (!t) return;
    const dx = e.touches[0].clientX - t.x;
    const dy = e.touches[0].clientY - t.y;
    if (t.horizontal === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) t.horizontal = Math.abs(dx) > Math.abs(dy);
    if (!t.horizontal) return;
    setDragging(true);
    setDragX(Math.min(0, dx));
  };
  const onTouchEnd = () => {
    const t = touch.current;
    touch.current = null;
    setDragging(false);
    if (t?.horizontal && dragX < -60) {
      setSlidOut(true);
      setShowPickers(true);
    }
    setDragX(0);
  };
  // Fermeture : la tuile revient tout de suite (en même temps que la page s'efface), et vite
  const [returning, setReturning] = useState(false);
  const tileBack = () => {
    setReturning(true);
    setSlidOut(false);
    setTimeout(() => setReturning(false), 200);
  };
  const closePickers = () => {
    setShowPickers(false);
    setSlidOut(false);
  };
  const wasOpen = useRef(open);
  // À l'ouverture par un clic, on recadre sur le match (pas au chargement de la page).
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    if (open && !wasOpen.current) t = setTimeout(() => ref.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 320);
    wasOpen.current = open;
    return () => clearTimeout(t);
  }, [open]);

  const tone = open
    ? h.statusTone === "orange"
      ? "bg-white text-[#c25400]"
      : "bg-black/25 text-white"
    : {
        green: "bg-green-100 text-green-800",
        red: "bg-red-100 text-red-700",
        grey: "bg-neutral-200 text-neutral-700",
        orange: "bg-orange-100 text-orange-800",
      }[h.statusTone];

  const badges = (mobile: boolean) => (
    <>
      {h.live && (
        <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded px-2 py-0.5 font-semibold ${open ? "bg-white text-rouge" : "bg-rouge text-white"}`}>
          <span aria-hidden className={`animate-blink-slow h-1.5 w-1.5 rounded-full ${open ? "bg-rouge" : "bg-white"}`} />
          {h.live}
        </span>
      )}
      {!/^Pronostics/.test(h.statusLabel) && (
        <span className={`whitespace-nowrap rounded px-2 py-0.5 font-medium ${tone}`}>{mobile && h.statusShort ? h.statusShort : h.statusLabel}</span>
      )}
      {h.mine === "complete" && <span className="rounded bg-[#097D42] px-2 py-0.5 font-medium text-white">Complété</span>}
      {(h.mine === "score" || h.mine === "scorer") && (
        <span className="whitespace-nowrap rounded bg-[#FBBF24] px-2 py-0.5 font-medium text-[#3b2600]">Buteur à saisir</span>
      )}
      {h.mine === "incomplete" && (
        <span className={`rounded px-2 py-0.5 font-medium ${open ? `bg-white ${OPEN[h.competition].text}` : "bg-rouge text-white"}`}>À compléter</span>
      )}
      <span className={open ? "text-white/85" : "text-neutral-500"}>
        {mobile ? `${h.playersCount} J.` : `${h.playersCount} joueur${h.playersCount > 1 ? "s" : ""}`}
      </span>
    </>
  );

  return (
    <section
      ref={ref}
      id={`match-${h.id}`}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onTouchCancel={onTouchEnd}
      style={
        pickers && (dragging || slidOut || dragX || returning)
          ? {
              transform: `translateX(${slidOut ? "-110%" : `${dragX}px`})`,
              transition: dragging ? "none" : returning ? "transform 160ms ease-out" : "transform 300ms ease-out",
              touchAction: "pan-y",
            }
          : pickers
            ? { touchAction: "pan-y" }
            : undefined
      }
      className={`relative scroll-mt-40 rounded-lg border-y border-r border-l-[6px] bg-surface shadow-sm transition-[scale,transform,box-shadow] duration-[850ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] ${
        open ? "" : "hover:z-10 hover:scale-[1.04] hover:shadow-2xl"
      } ${BORDER[h.competition]} ${
        open ? OPEN[h.competition].border : "border-y-neutral-200 border-r-neutral-200"
      }`}
    >
      <button
        type="button"
        onClick={onHeaderClick}
        aria-expanded={open}
        disabled={h.cancelled}
        className={`relative flex w-full items-start gap-3 p-3 text-left transition-colors sm:p-4 ${
          open
            ? `rounded-tr-lg text-white ${OPEN[h.competition].bg}`
            : h.cancelled
              ? "cursor-default"
              : "match-head rounded-r-lg"
        }`}
      >
        <span className={`flex w-full items-start gap-3 ${h.cancelled ? "opacity-35" : ""}`}>
          <span className={`mt-0.5 w-10 shrink-0 font-display text-2xl font-black ${open ? "text-white/60" : "match-code"}`}>{h.code}</span>
          <span className="min-w-0 flex-1 md:w-[42%] md:flex-none">
            {/* Téléphone : badges (« Complété », « 2 J. »…) et, tout à droite sur la même ligne, l'indicateur
                « glisse vers la gauche pour voir qui a pronostiqué » (chevron + personnages, comme sur ordinateur) */}
            <span className="mb-1.5 flex items-center gap-2 text-xs sm:hidden">
              <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">{badges(true)}</span>
              {pickers && (
                <span aria-hidden className={`pointer-events-none -my-1 shrink-0 ${open ? "text-white" : "text-rouge"}`}>
                  <SwipeLeftIcon />
                </span>
              )}
            </span>
            <span className={`mb-1 flex items-center gap-1.5 text-sm ${open ? "text-white/85" : "text-neutral-600"}`}>
              <CompetitionBadge code={h.competition} logo={h.competitionLogo} className={open ? "ring-1 ring-white/60" : ""} />
              <span className={open ? "" : `font-medium ${TEXT[h.competition]}`}>{h.competitionLabel}</span>
              {h.score?.pens && <span>· {h.score.pens}</span>}
            </span>
            <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <Team t={h.home} open={open} home />
              <span className="font-display text-lg font-bold tabular-nums">
                {h.score ? `${h.score.home} - ${h.score.away}` : "–"}
              </span>
              <Team t={h.away} open={open} />
            </span>
            <span className={`mt-1 block text-xs ${open ? "text-white/80" : "text-neutral-500"}`}>{h.dateLabel}</span>
            {h.myPick && (
              <span className="md:hidden">
                <MyPick p={h.myPick} open={open} variant="mobile" />
              </span>
            )}
          </span>
          {h.myPick && (
            // à égale distance des infos du match et des statuts
            <span className="hidden min-w-0 flex-1 justify-center self-center md:flex">
              <MyPick p={h.myPick} open={open} variant="pc" />
            </span>
          )}
          {/* espace réservé même sans pronostic : les colonnes restent alignées d'un match à l'autre */}
          {!h.myPick && <span aria-hidden className="hidden flex-1 md:block" />}
          <span className="hidden shrink-0 flex-col items-end gap-1 text-xs sm:flex md:w-40">{badges(false)}</span>
          {/* Flèche seulement pour un accordéon (pas pour un match qui ouvre sa page) */}
          {!href && (
            <span aria-hidden className={`mt-1 transition-transform ${open ? "rotate-180" : ""}`}>
              ▾
            </span>
          )}
        </span>
        {h.cancelled && (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="-rotate-3 rounded border-2 border-rouge bg-surface/80 px-4 py-1 text-xl font-black uppercase tracking-[0.3em] text-rouge">
              Annulé
            </span>
          </span>
        )}
      </button>
      {pickers && (
        <>
          {/* Ordinateur : petit bouton rond, calé dans le coin inférieur droit */}
          <span className="absolute bottom-1.5 right-1.5 z-10 hidden sm:block">
            <MatchPickersButton matchId={h.id} title={pickersTitle(h)} />
          </span>
        </>
      )}
      {showPickers && <MatchPickersDialog matchId={h.id} title={pickersTitle(h)} onClose={closePickers} onClosing={tileBack} />}
      {/* Ouverture : la hauteur se déploie, puis les rubriques apparaissent l'une après l'autre (dévoilement progressif) */}
      {!href && (
      <div className={`grid transition-all duration-300 ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`} inert={!open}>
        <div className="overflow-hidden">
          <div className={`space-y-6 border-t border-neutral-200 p-4 ${open ? "disclose" : "opacity-0"}`}>
            {children}
          </div>
        </div>
      </div>
      )}
    </section>
  );
}

// « dimanche 22 novembre à 17:15 » → « 22 NOV · 17H15 »
const MONTHS: Record<string, string> = {
  janvier: "JAN", février: "FÉV", mars: "MARS", avril: "AVR", mai: "MAI", juin: "JUIN",
  juillet: "JUIL", août: "AOÛT", septembre: "SEPT", octobre: "OCT", novembre: "NOV", décembre: "DÉC",
};
function shortDate(label: string): string | null {
  const m = /(\d{1,2})(?:er)?\s+([a-zéû]+)(?:\s+\d{4})?\s+à\s+(\d{1,2})[:h](\d{2})/i.exec(label);
  if (!m) return null;
  return `${m[1]} ${MONTHS[m[2].toLowerCase()] ?? m[2].slice(0, 3).toUpperCase()} · ${m[3]}H${m[4]}`;
}

/** État de mon prono, en icône : vert coché (complété) · jaune crayon (buteur à saisir) · rouge « ! » (à compléter). */
function PickStateIcon({ mine }: { mine: MatchHeader["mine"] }) {
  if (!mine) return null;
  const conf = {
    complete: { bg: "bg-[#097D42]", label: "Pronostic complété", path: <path d="M6 12.5l4 4 8-9" /> },
    score: { bg: "bg-[#F59E0B]", label: "Buteur à saisir", path: <path d="M14.5 5.5l4 4L9 19H5v-4z M12.5 7.5l4 4" /> },
    scorer: { bg: "bg-[#F59E0B]", label: "Buteur à saisir", path: <path d="M14.5 5.5l4 4L9 19H5v-4z M12.5 7.5l4 4" /> },
    incomplete: { bg: "bg-rouge", label: "Pronostic à compléter", path: <path d="M12 6v7 M12 17.5v.5" /> },
  }[mine];
  return (
    <span title={conf.label} aria-label={conf.label} role="img" className={`grid aspect-square h-[22px] w-[22px] shrink-0 place-items-center rounded-full ${conf.bg} text-white shadow-md ring-2 ring-[var(--header-bg)]`}>
      <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {conf.path}
      </svg>
    </span>
  );
}

/**
 * Téléphone : « glisse vers la gauche pour voir qui a pronostiqué » : chevron vers la gauche + les deux
 * personnages (même symbole que le bouton rond de l'ordinateur). Une seule petite animation, puis figé.
 */
function SwipeLeftIcon() {
  return (
    <svg viewBox="0 0 34 20" width="34" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="swipe-hint">
      {/* chevron vers la gauche */}
      <path d="M7 4.5 1.8 10 7 15.5" />
      {/* deux personnages (icône du bouton « Qui a pronostiqué ? » sur ordinateur), dessinés en 20 × 20 */}
      <g transform="translate(11 -1) scale(0.92)">
        <circle cx="9" cy="8" r="3.2" />
        <path d="M3 19c.6-3.2 3-5 6-5s5.4 1.8 6 5" />
        <circle cx="17" cy="9" r="2.5" />
        <path d="M16 14.2c2.6.2 4.4 1.8 5 4.8" />
      </g>
    </svg>
  );
}

/** « J13 · Stade Rennais – RC Lens » : sous-titre de la fenêtre « Qui a pronostiqué ? » */
const pickersTitle = (h: MatchHeader) => `${h.code} · ${h.home.name} – ${h.away.name}`;

// Cartes : « SRFC » à la place de « Stade Rennais »
const srfc = (t: MatchHeader["home"]): MatchHeader["home"] => (t.rennes ? { ...t, name: "SRFC" } : t);

/** Carte compacte d'un match à venir (accueil, ordinateur) : un clic ouvre la page du match. */
export function MatchCard({ h, href }: { h: MatchHeader; href: string }) {
  const tone = {
    green: "bg-green-100 text-green-800",
    red: "bg-red-100 text-red-700",
    grey: "bg-neutral-200 text-neutral-700",
    orange: "bg-orange-100 text-orange-800",
  }[h.statusTone];
  const when = shortDate(h.dateLabel);
  return (
    <div className="group relative h-full pt-3 transition-transform duration-[850ms] ease-out hover:z-10 hover:scale-[1.04]">
      {/* État de mon prono (icône ronde), à droite de la date */}
      {h.mine && (
        <span className="absolute right-3 top-0.5 z-10">
          <PickStateIcon mine={h.mine} />
        </span>
      )}
      {/* Date et heure, à cheval sur le coin supérieur droit de la carte */}
      {when && (
        <span className="card-date absolute right-11 top-0 z-10 overflow-hidden whitespace-nowrap rounded-md border border-neutral-300 bg-[var(--header-bg)] px-2.5 py-1 font-display text-lg font-bold uppercase leading-none tracking-wide shadow-md transition-[color,border-color] duration-300 ease-out group-hover:border-transparent group-hover:text-white">
          {/* couleur de la compétition qui apparaît au survol */}
          <span aria-hidden className={`absolute inset-0 opacity-0 transition-opacity duration-300 ease-out group-hover:opacity-100 ${OPEN[h.competition].bg}`} />
          <span className="relative">
          {when}
          </span>
        </span>
      )}
    <Link
      href={href}
      className={`match-head relative flex h-full flex-col gap-1.5 overflow-hidden rounded-lg border-y border-l-[6px] border-r border-y-neutral-200 border-r-neutral-200 p-3 shadow-sm transition-shadow duration-[850ms] ease-out group-hover:shadow-2xl ${BORDER[h.competition]}`}
    >
      {/* Journée et compétition */}
      <span className="relative -mx-3 -mt-3 flex items-center gap-2 px-3 pb-2 pt-4">
        <span className="match-code relative font-display text-xl font-black">{h.code}</span>
        <span className="relative">
          <CompetitionBadge code={h.competition} logo={h.competitionLogo} />
        </span>
        <span className={`relative min-w-0 truncate text-xs font-medium ${TEXT[h.competition]}`}>
          {h.competitionLabel}
        </span>
      </span>
      {/* Statut du match et du prono, puis nombre de joueurs : une seule ligne */}
      <span className="flex items-center gap-1.5 overflow-hidden whitespace-nowrap text-[10px]">
        {h.live && (
          <span className="inline-flex items-center gap-1 rounded bg-rouge px-1.5 py-0.5 font-semibold text-white">
            <span aria-hidden className="animate-blink-slow h-1.5 w-1.5 rounded-full bg-white" />
            {h.live}
          </span>
        )}
        {!/^Pronostics/.test(h.statusLabel) && <span className={`rounded px-1.5 py-0.5 font-medium ${tone}`}>{h.statusShort ?? h.statusLabel}</span>}
        <span className="text-neutral-500" title="Joueurs ayant pronostiqué ce match / joueurs inscrits sur le site">
          {h.playersCount}
          {h.playersTotal ? `/${h.playersTotal}` : ""} joueur{(h.playersTotal ?? h.playersCount) > 1 ? "s" : ""}
        </span>
      </span>
      {/* La rencontre et le prono, avec un léger retrait */}
      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 pl-3">
        <Team t={srfc(h.home)} open={false} home />
        <span className="font-display text-lg font-bold">{h.score ? `${h.score.home} - ${h.score.away}` : "–"}</span>
        <Team t={srfc(h.away)} open={false} />
      </span>
      {/* Prono saisi : Mon prono, remplacé au survol par « Pronostiquer ce match → » ; sinon ce lien d'emblée */}
      <span className="relative mt-auto grid min-h-[3.6rem] items-center border-t border-neutral-300 pl-3 pt-2">
        {h.myPick ? (
          <>
            <span className="col-start-1 row-start-1 transition-opacity duration-300 ease-out group-hover:opacity-0">
              <MyPick p={h.myPick} open={false} variant="pc" />
            </span>
            <span
              aria-hidden
              className={`col-start-1 row-start-1 translate-y-1 text-xs font-semibold opacity-0 transition-[opacity,transform] duration-300 ease-out group-hover:translate-y-0 group-hover:opacity-100 ${TEXT[h.competition]}`}
            >
              {h.mine === "complete" ? "Modifier mon pronostic →" : "Pronostiquer ce match →"}
            </span>
          </>
        ) : (
          <span className={`text-xs font-semibold ${TEXT[h.competition]}`}>Pronostiquer ce match →</span>
        )}
      </span>
    </Link>
      {/* Qui a pronostiqué ? (en bas à droite de la carte) */}
      {!h.cancelled && (
        <span className="absolute bottom-1.5 right-1.5 z-20">
          <MatchPickersButton matchId={h.id} title={pickersTitle(h)} />
        </span>
      )}
    </div>
  );
}
