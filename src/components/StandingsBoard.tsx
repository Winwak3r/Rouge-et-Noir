"use client";

import { AdminKey } from "./AdminKey";
import Link from "next/link";
import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { RewardPhotoButton } from "./RewardPhoto";
import { rewardImageSrc } from "@/lib/reward-image";
import { COMPETITIONS, type CompetitionCode } from "@/lib/competitions";
import { buildStandings } from "@/lib/scoring/ranking";
import { Avatar } from "./Avatar";
import { LeagueAvatar } from "./LeagueAvatar";
import { PartnerSheet, PrizeCard, PrizesOnly, usePartnerSheet } from "./PodiumPrizes";
import type { Prize } from "@/lib/prizes";

export interface BoardRow {
  rank: number;
  tied: boolean;
  userId: string;
  pseudo: string;
  avatarAt: number | null;
  totalPoints: number;
  exactScores: number;
  goalDiffs: number;
  outcomes: number;
  scorers: number;
  missing: number;
  played: number; // matchs avec un pronostic saisi (score et/ou buteur)
}

export interface BoardResult {
  userId: string;
  category: "EXACT" | "GOAL_DIFF" | "OUTCOME" | "WRONG" | "MISSING";
  totalPoints: number;
  correctScorer: boolean;
  competition: CompetitionCode;
  /** Match du résultat (animation de fin de match : rang avant / après) */
  matchId?: string;
}

export interface BoardView {
  key: string; // identifiant de ligue, ou « general »
  name: string;
  imageAt: number | null;
  note: string;
  competitions: CompetitionCode[]; // compétitions jouées dans la vue
  players: Array<{ userId: string; pseudo: string; avatarAt: number | null }>;
  results: BoardResult[]; // résultats comptant dans la vue (déjà limités à sa période)
  /** « Les récompenses de la ligue », dès qu'elles sont saisies */
  rewards?: { ranks: string[]; last: string; images?: Record<string, number> } | null;
  /** Administrateurs de la ligue : clé dorée à droite de leur nom */
  adminIds?: string[];
  /** Général R&N : moi, pas encore classé (aucun match pronostiqué au résultat définitif) → en fin de tableau, « – » */
  pending?: { userId: string; pseudo: string; avatarAt: number | null } | null;
}

/** Classement recalculé dans le navigateur selon les compétitions cochées (même règle que partout). */
export function computeRows(view: BoardView, selected: CompetitionCode[]): BoardRow[] {
  const avatar = new Map(view.players.map((p) => [p.userId, p.avatarAt]));
  return buildStandings(
    view.players.map((p) => ({ userId: p.userId, pseudo: p.pseudo })),
    view.results.filter((r) => selected.includes(r.competition)),
  ).map((s) => ({ ...s, avatarAt: avatar.get(s.userId) ?? null, played: s.scoredMatches - s.missing }));
}

const td = "px-2 py-2 sm:px-2 sm:py-2.5";

// Médailles (tons des Jeux de Paris 2024) : or, argent, bronze
const MEDAL: Record<number, string> = { 1: "#C9A24A", 2: "#B6BCC4", 3: "#A86B45" };

/** Rang : chiffre entouré d'un cercle or / argent / bronze pour les 3 premiers. */
function RankMark({ rank }: { rank: number }) {
  // pas encore classé
  if (rank === 0) return <span className="inline-grid h-7 w-7 place-items-center leading-none text-neutral-400">–</span>;
  const c = MEDAL[rank];
  // 4e et suivants : même emplacement (centré, même largeur), sans cercle
  if (!c) return <span className="inline-grid h-7 w-7 place-items-center leading-none">{rank}</span>;
  return (
    <span className="inline-grid h-7 w-7 place-items-center rounded-full border-[3px] leading-none" style={{ borderColor: c }}>
      {rank}
    </span>
  );
}

/** Ordinateur : récompense de la place (1er → 10e) et/ou du dernier, avec l'icône de sa photo s'il y en a une. */
function RewardCell({
  leagueId,
  rewards,
  rank,
  lastRank,
}: {
  leagueId: string;
  rewards: { ranks: string[]; last: string; images?: Record<string, number> };
  rank: number;
  lastRank: number;
}) {
  const top = rank >= 1 && rank <= 10 ? rewards.ranks[rank - 1] : "";
  const last = rank === lastRank && rank > 1 ? rewards.last : "";
  if (!top && !last) return null;
  const photo = (slot: string, text: string) => {
    const at = rewards.images?.[slot];
    return at ? <RewardPhotoButton src={rewardImageSrc(leagueId, slot, at)} title={text} /> : null;
  };
  return (
    <span className="flex flex-col gap-0.5 leading-tight">
      {top && (
        <span className="flex items-center gap-1.5">
          <svg aria-hidden viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-[#C9A24A]">
            <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" />
            <path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" />
          </svg>
          <span className="min-w-0 truncate" title={top}>{top}</span>
          {photo(String(rank), top)}
        </span>
      )}
      {last && (
        <span className="flex items-center gap-1.5 text-rouge">
          <span className="shrink-0 font-display text-[11px] font-bold uppercase">Dernier :</span>
          <span className="min-w-0 truncate" title={last}>{last}</span>
          {photo("last", last)}
        </span>
      )}
    </span>
  );
}

/** Colonnes du détail (PC/tablette) : intitulé en en-tête, chiffre seul dans les lignes */
const STAT_COLS = [
  { key: "exactScores", label: "Score exact", title: "Scores exacts" },
  { key: "goalDiffs", label: "Écart exact", title: "Écarts exacts" },
  { key: "outcomes", label: "Équipe exacte", title: "Équipes exactes" },
  { key: "scorers", label: "Buteur", title: "Buteurs trouvés" },
] as const;

/** Podium (Général R&N), sans marches : 2e à gauche, 1er au centre (plus haut), 3e à droite (plus bas que le 2e). */
function Podium({ rows, me, prizes = [], onPrize }: { rows: BoardRow[]; me: string | null; prizes?: Prize[]; onPrize: (p: Prize) => void }) {
  const [first, second, third] = rows;
  const withPrize = prizes.length > 0;
  const prizeOf = (rank: number) => prizes.find((p) => p.rank === rank);
  const place = (r: BoardRow | undefined, rank: 1 | 2 | 3, lift: string, size: number) => {
    const prize = prizeOf(rank);
    // Avec les lots : le joueur, puis la carte du lot de sa place juste en dessous
    if (withPrize)
      return (
        <div className={`flex w-[32%] max-w-[11rem] flex-col items-center gap-2 lg:max-w-[17rem] ${lift}`}>
          {r ? (
            <Link href={`/joueur/${r.userId}`} title={`Voir le profil de ${r.pseudo}`} data-row={r.userId} className="flex w-full min-w-0 flex-col items-center gap-1 lg:gap-1.5">
              <span className="rounded-full border-4 p-0.5" style={{ borderColor: MEDAL[rank] }}>
                <Avatar userId={r.userId} pseudo={r.pseudo} at={r.avatarAt} size={rank === 1 ? 60 : 50} />
              </span>
              <span className="flex max-w-full items-center gap-1.5">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 font-display text-xs font-bold leading-none lg:h-7 lg:w-7 lg:text-sm" style={{ borderColor: MEDAL[rank] }}>
                  {rank}
                </span>
                <span className={`truncate text-sm font-semibold lg:text-xl lg:font-bold ${r.userId === me ? "text-rouge" : ""}`}>{r.pseudo}</span>
              </span>
              {/* PC : points et matchs joués, en grand */}
              <span className="flex items-baseline gap-2 whitespace-nowrap font-display font-bold leading-none">
                <span className="text-xl">{r.totalPoints} pts</span>
                <span className="hidden text-lg text-neutral-500 lg:inline">
                  · {r.played} match{r.played > 1 ? "s" : ""}
                </span>
              </span>
            </Link>
          ) : (
            <span className="h-24" />
          )}
          {prize && <PrizeCard p={prize} onOpen={onPrize} big={rank === 1} />}
        </div>
      );
    return r ? (
      <Link
        href={`/joueur/${r.userId}`}
        title={`Voir le profil de ${r.pseudo}`}
        data-row={r.userId}
        className={`flex w-28 min-w-0 flex-col items-center gap-1 rounded-xl sm:w-32 lg:w-56 lg:gap-1.5 ${lift}`}
      >
        <span className="rounded-full border-4 p-0.5" style={{ borderColor: MEDAL[rank] }}>
          <Avatar userId={r.userId} pseudo={r.pseudo} at={r.avatarAt} size={size} />
        </span>
        <span className="flex max-w-full items-center gap-1.5">
          <span
            className="grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 font-display text-xs font-bold leading-none"
            style={{ borderColor: MEDAL[rank] }}
          >
            {rank}
          </span>
          <span className={`truncate text-sm font-semibold lg:text-xl lg:font-bold ${r.userId === me ? "text-rouge" : ""}`}>{r.pseudo}</span>
        </span>
        <span className="flex items-baseline gap-2 whitespace-nowrap font-display font-bold leading-none">
          <span className="text-xl">{r.totalPoints} pts</span>
          <span className="hidden text-lg text-neutral-500 lg:inline">
            · {r.played} match{r.played > 1 ? "s" : ""}
          </span>
        </span>
      </Link>
    ) : (
      <span className="w-28 sm:w-32" />
    );
  };
  // Podium compact : le 1er au centre, très légèrement au-dessus ; le 2e et le 3e sur la même ligne
  return (
    <div className={`mt-3 flex items-end justify-center pb-1 ${withPrize ? "gap-2 sm:gap-4 lg:gap-6" : "gap-2 sm:gap-6"}`}>
      {place(second, 2, "mb-0", 56)}
      {place(first, 1, "mb-4", 68)}
      {place(third, 3, "mb-0", 56)}
    </div>
  );
}

/** Classements des ligues et général : changement instantané (tout est déjà chargé), avec glissement. */
export function StandingsBoard({
  views,
  initial,
  me,
  forcedKey,
  hideSelector = false,
  hideHeading = false,
  prizes = [],
  toolbarStart,
}: {
  views: BoardView[];
  initial: string;
  me: string | null;
  logos: Partial<Record<CompetitionCode, string>>;
  /** Vue imposée par la page (sélecteur externe) */
  forcedKey?: string;
  hideSelector?: boolean;
  /** Masquer l'image et le nom de la ligue au-dessus du tableau */
  hideHeading?: boolean;
  /** Général R&N : les lots de fin de saison (sous le podium) */
  prizes?: Prize[];
  /** Début de la barre d'outils (titre « Classement » et partenaire), sur la même ligne que les compétitions */
  toolbarStart?: ReactNode;
}) {
  const [openRow, setOpenRow] = useState<string | null>(null);
  const sheet = usePartnerSheet();
  const [key, setKey] = useState(initial);
  // Compétitions cochées, par vue (toutes celles de la vue au départ)
  const [picked, setPicked] = useState<Record<string, CompetitionCode[]>>({});
  const [direction, setDirection] = useState<"left" | "right" | null>(null);
  const changes = useRef(0);
  // Le choix affiché est piloté ICI, jamais par les nouvelles données du serveur : une réponse arrivée
  // en retard (ligue précédente) ne peut plus faire revenir le classement en arrière.
  // Seul un choix fait dans la liste de l'en-tête est suivi (événement envoyé par LeagueSwitcher).
  const keyRef = useRef(key);
  keyRef.current = key;
  useEffect(() => {
    const onHeader = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (id && id !== keyRef.current && views.some((v) => v.key === id)) {
        setDirection(views.findIndex((v) => v.key === id) > views.findIndex((v) => v.key === keyRef.current) ? "right" : "left");
        changes.current++;
        setKey(id);
      }
    };
    window.addEventListener("league-view", onHeader);
    return () => window.removeEventListener("league-view", onHeader);
  }, [views]);
  const choose = (id: string) => {
    if (id === keyRef.current) return;
    setDirection(views.findIndex((v) => v.key === id) > views.findIndex((v) => v.key === keyRef.current) ? "right" : "left");
    changes.current++;
    setKey(id);
  };
  // Sélecteur externe (page Mes Ligues) : on suit la ligue choisie
  useEffect(() => {
    if (forcedKey) choose(forcedKey);
  }, [forcedKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const view = views.find((v) => v.key === key) ?? views[0];
  const selected = picked[view.key] ?? view.competitions;
  const rows = useMemo(() => computeRows(view, selected), [view, selected]);

  // Général R&N : recherche d'un joueur, filtrée à chaque lettre (sans tenir compte des accents ni des majuscules)
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false); // téléphone : barre ouverte par la loupe
  useEffect(() => {
    setQuery("");
    setSearchOpen(false);
  }, [view.key]);
  const fold = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const q = view.key === "general" ? fold(query.trim()) : "";
  const found = q ? rows.filter((r) => fold(r.pseudo).includes(q)) : null;
  // Moi, pas encore classé : dernière ligne, sans position, tout à 0
  const pendingRow: BoardRow | null =
    view.pending && (!q || fold(view.pending.pseudo).includes(q))
      ? ({
          ...view.pending,
          rank: 0,
          tied: false,
          totalPoints: 0,
          exactScores: 0,
          goalDiffs: 0,
          outcomes: 0,
          scorers: 0,
          scoredMatches: 0,
          missing: 0,
          played: 0,
        } as unknown as BoardRow)
      : null;
  const searchInput = (mobile: boolean) => (
    <label className="relative block">
      <span className="sr-only">Rechercher un joueur</span>
      <svg aria-hidden viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        autoFocus={mobile}
        placeholder="recherche un joueur"
        className={`input w-full py-2 pl-9 placeholder:italic focus:placeholder:text-transparent ${mobile ? "pr-10" : ""}`}
      />
      {mobile && (
        <button
          type="button"
          onClick={() => {
            setQuery("");
            setSearchOpen(false);
          }}
          aria-label="Fermer la recherche"
          className="absolute right-1.5 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-neutral-500 hover:bg-neutral-100"
        >
          <svg aria-hidden viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      )}
    </label>
  );
  // Les lots ne valent que pour le classement complet : affichés seulement quand toutes les compétitions sont cochées
  const allComps = view.competitions.every((c) => selected.includes(c));
  const shownPrizes = allComps ? prizes : [];
  // Podium des joueurs : dès qu'il y a des points (sinon, en début de saison, les lots seuls « À gagner »)
  const podiumShown = view.key === "general" && rows.length > 0 && (rows[0].totalPoints > 0 || shownPrizes.length === 0);
  const toggle = (c: CompetitionCode) =>
    setPicked((p) => {
      const cur = p[view.key] ?? view.competitions;
      const next = cur.includes(c) ? cur.filter((x) => x !== c) : view.competitions.filter((x) => x === c || cur.includes(x));
      return next.length === 0 ? p : { ...p, [view.key]: next }; // au moins une compétition
    });

  const icon = (v: BoardView, size: number) =>
    v.key === "general" ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src="/icon-192.png" alt="" width={size} height={size} className="shrink-0 rounded" style={{ width: size, height: size }} />
    ) : (
      <LeagueAvatar leagueId={v.key} name={v.name} at={v.imageAt} size={size} />
    );

  return (
    <div data-board className="space-y-4">
      {/* Choix du classement à afficher : boutons sur ordinateur, liste déroulante sur mobile */}
      {views.length > 1 && !hideSelector && (
        <>
          <div role="tablist" aria-label="Classement à afficher" className="hidden flex-wrap gap-2 sm:flex">
            {views.map((v) => (
              <button
                key={v.key}
                type="button"
                role="tab"
                aria-selected={v.key === view.key}
                onClick={() => choose(v.key)}
                className={`inline-flex items-center gap-2 rounded-md border py-1 pl-1 pr-3 text-sm font-semibold transition-colors ${
                  v.key === view.key ? "border-rouge bg-rouge text-white" : "border-neutral-300 bg-[var(--color-surface)] hover:border-neutral-500"
                }`}
              >
                {icon(v, 26)}
                {v.name}
              </button>
            ))}
          </div>
          <label className="block sm:hidden">
            <span className="sr-only">Classement à afficher</span>
            <select value={view.key} onChange={(e) => choose(e.target.value)} className="input font-semibold">
              {views.map((v) => (
                <option key={v.key} value={v.key}>
                  {v.name}
                </option>
              ))}
            </select>
          </label>
        </>
      )}
      <div className="overflow-hidden">
        <div key={`${view.key}-${changes.current}`} className={`space-y-3 ${direction === "right" ? "slide-from-right" : direction === "left" ? "slide-from-left" : ""}`}>
          {!hideHeading && (
            <h2 className="flex items-center gap-3 font-display text-2xl font-bold uppercase tracking-wide">
              {icon(view, 36)}
              {view.name}
            </h2>
          )}
          {/* Compétitions jouées (cocher / décocher pour recalculer le classement), et la loupe du Général à droite */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            {toolbarStart}
            {/* Téléphone : les compétitions sur une seule ligne (libellés courts, plus serrés) */}
            <fieldset className="flex min-w-0 flex-1 flex-nowrap items-center justify-end gap-1 sm:flex-wrap sm:gap-1.5">
              <legend className="sr-only">Compétitions prises en compte</legend>
              {view.competitions.length > 1 &&
                view.competitions.map((c) => {
                  const on = selected.includes(c);
                  const last = on && selected.length === 1;
                  return (
                    <label
                      key={c}
                      title={last ? "Au moins une compétition doit rester cochée" : on ? "Retirer cette compétition du classement" : "Ajouter cette compétition au classement"}
                      className={`inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-2 py-1 text-[11px] transition-colors min-[380px]:text-xs sm:px-3 ${
                        on ? "bg-neutral-100 font-semibold text-noir" : "text-neutral-400 hover:text-neutral-600"
                      } ${last ? "cursor-not-allowed" : ""}`}
                    >
                      <input type="checkbox" checked={on} disabled={last} onChange={() => toggle(c)} className="sr-only" />
                      <span className="hidden sm:inline">{COMPETITIONS[c].label}</span>
                      <span className="sm:hidden">{({ LIGUE_1: "Ligue 1", EUROPA_LEAGUE: "Europa", COUPE_DE_FRANCE: "Coupe" } as const)[c]}</span>
                      {on && (
                        <span aria-hidden className="text-rouge">
                          ✓
                        </span>
                      )}
                    </label>
                  );
                })}
            </fieldset>
            {view.key === "general" && rows.length > 0 && !searchOpen && (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Rechercher un joueur"
                title="Rechercher un joueur"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-neutral-200 bg-surface text-neutral-600 hover:text-noir"
              >
                <svg aria-hidden viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
              </button>
            )}
          </div>
          {view.key === "general" && rows.length > 0 && searchOpen && searchInput(true)}
          {/* Général R&N : qui offre les lots, puis le podium avec le lot de chaque place */}
          {view.key === "general" &&
            !found &&
            (podiumShown ? (
              <Podium rows={rows.slice(0, 3)} me={me} prizes={shownPrizes} onPrize={sheet.show} />
            ) : shownPrizes.length > 0 ? (
              <PrizesOnly prizes={shownPrizes} onOpen={sheet.show} />
            ) : null)}
          {found && found.length === 0 && !pendingRow ? (
            <p className="card text-sm text-neutral-600">Aucun joueur ne correspond à « {query.trim()} ».</p>
          ) : rows.length === 0 && !pendingRow ? (
            <p className="card text-sm text-neutral-600">Aucun participant pour le moment.</p>
          ) : !found && podiumShown && rows.length <= 3 && !pendingRow ? null : (
            <div className="overflow-hidden rounded-xl border border-neutral-200 bg-surface shadow-sm">
              {/* Rang, joueur, points en gros ; le détail regroupé (sur téléphone : en touchant la ligne) */}
              <table className="w-full text-sm">
                <thead className="whitespace-nowrap bg-neutral-50 text-left text-[10px] uppercase tracking-wide text-neutral-500">
                  <tr>
                    <th scope="col" className={`${td} w-12`}>Rang</th>
                    <th scope="col" className={td}>Joueur</th>
                    <th scope="col" className={`${td} text-right`}>Points</th>
                    {/* Une colonne étroite par critère, chiffre seul dans les lignes */}
                    {STAT_COLS.map((c) => (
                      <th key={c.key} scope="col" className={`${td} hidden w-[4.5rem] whitespace-normal !px-1 text-center leading-tight sm:table-cell`} title={c.title}>
                        {c.label}
                      </th>
                    ))}
                    {view.rewards && (
                      <th scope="col" className={`${td} hidden pl-4 lg:table-cell lg:w-1/4`} title="Les récompenses de la ligue">
                        Récompense
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {[...(found ?? (podiumShown ? rows.slice(3) : rows)), ...(pendingRow ? [pendingRow] : [])].map((s) => {
                    const mine = s.userId === me;
                    // Téléphone : détail avec libellés, sous la ligne touchée
                    const detail = (
                      <span className="grid grid-cols-2 items-baseline gap-x-3 gap-y-0.5 text-xs text-neutral-500">
                        {(
                          [
                            [s.exactScores, "score exact", "scores exacts"],
                            [s.goalDiffs, "écart exact", "écarts exacts"],
                            [s.outcomes, "équipe exacte", "équipes exactes"],
                            [s.scorers, "buteur", "buteurs"],
                          ] as const
                        ).map(([n, one, many]) => (
                          <span key={one} className="inline-flex items-baseline gap-1 whitespace-nowrap">
                            <strong className="font-display text-sm font-bold tabular-nums text-noir">{n}</strong>
                            {n > 1 ? many : one}
                          </span>
                        ))}
                      </span>
                    );
                    return (
                      <Fragment key={s.userId}>
                        <tr
                          data-row={s.userId}
                          onClick={() => setOpenRow((o) => (o === s.userId ? null : s.userId))}
                          className={`cursor-pointer sm:cursor-default ${mine ? "bg-red-50/60 shadow-[inset_3px_0_0_var(--color-rouge)]" : ""}`}
                        >
                          <td className={`${td} font-display text-lg font-bold`}>
                            <RankMark rank={s.rank} />
                          </td>
                          <td className={`${td} min-w-0`}>
                            <Link
                              href={`/joueur/${s.userId}`}
                              onClick={(e) => e.stopPropagation()}
                              className="flex min-w-0 items-center gap-2 hover:underline"
                              title={`Voir le profil de ${s.pseudo}`}
                            >
                              <Avatar userId={s.userId} pseudo={s.pseudo} at={s.avatarAt} size={28} />
                              <span className="min-w-0">
                                <span className={`flex items-center gap-1.5 ${mine ? "font-bold" : "font-medium"}`}>
                                  <span className="truncate">{s.pseudo}</span>
                                  {view.adminIds?.includes(s.userId) && <AdminKey size={17} />}
                                </span>
                                <span className="block text-[11px] font-normal text-neutral-500">
                                  {s.played} match{s.played > 1 ? "s" : ""}
                                </span>
                              </span>
                            </Link>
                          </td>
                          <td className={`${td} text-right font-display text-xl font-bold tabular-nums`}>{s.totalPoints}</td>
                          {STAT_COLS.map((c) => (
                            <td key={c.key} className={`${td} hidden !px-1 text-center font-display text-base font-bold tabular-nums sm:table-cell ${s[c.key] > 0 ? "" : "text-neutral-400"}`}>
                              {s[c.key]}
                            </td>
                          ))}
                          {view.rewards && (
                            <td className={`${td} hidden max-w-0 pl-4 text-xs lg:table-cell`}>
                              <RewardCell leagueId={view.key} rewards={view.rewards} rank={s.rank} lastRank={rows[rows.length - 1]?.rank ?? 0} />
                            </td>
                          )}
                        </tr>
                        {/* Téléphone : le détail sous la ligne touchée */}
                        {openRow === s.userId && (
                          <tr className={`sm:hidden ${mine ? "bg-red-50/60" : "bg-neutral-50"}`}>
                            <td colSpan={3} className="px-3 pb-2.5 pt-0">
                              {detail}
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <p className="text-xs text-neutral-500">{view.note}</p>
          <PartnerSheet p={sheet.open} onClose={sheet.close} />
        </div>
      </div>
    </div>
  );
}

