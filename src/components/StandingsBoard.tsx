"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { COMPETITIONS, type CompetitionCode } from "@/lib/competitions";
import { buildStandings } from "@/lib/scoring/ranking";
import { Avatar } from "./Avatar";
import { CompetitionBadge } from "./CompetitionBadge";
import { LeagueAvatar } from "./LeagueAvatar";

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
  rewards?: { ranks: string[]; last: string } | null;
}

/** Classement recalculé dans le navigateur selon les compétitions cochées (même règle que partout). */
function computeRows(view: BoardView, selected: CompetitionCode[]): BoardRow[] {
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
  const c = MEDAL[rank];
  // 4e et suivants : même emplacement (centré, même largeur), sans cercle
  if (!c) return <span className="inline-grid h-7 w-7 place-items-center leading-none">{rank}</span>;
  return (
    <span className="inline-grid h-7 w-7 place-items-center rounded-full border-[3px] leading-none" style={{ borderColor: c }}>
      {rank}
    </span>
  );
}

/**
 * « Ma place » : fait défiler jusqu'à ma ligne du classement affiché (ou ma place sur le podium) et la fait
 * clignoter brièvement. La recherche se fait dans le même tableau que la tuile (la page en contient deux).
 */
function goToMyRow(from: HTMLElement, userId: string) {
  const board = from.closest("[data-board]") ?? document;
  const row = board.querySelector<HTMLElement>(`[data-row="${userId}"]`);
  if (!row) return;
  row.scrollIntoView({ behavior: "smooth", block: "center" });
  row.classList.remove("row-flash");
  void row.offsetWidth; // relance l'animation si on clique plusieurs fois
  row.classList.add("row-flash");
}

/** Ordinateur : récompense de la place (1er → 10e) et/ou du dernier, dans le classement de la ligue. */
function RewardCell({ rewards, rank, lastRank }: { rewards: { ranks: string[]; last: string }; rank: number; lastRank: number }) {
  const top = rank >= 1 && rank <= 10 ? rewards.ranks[rank - 1] : "";
  const last = rank === lastRank && rank > 1 ? rewards.last : "";
  if (!top && !last) return null;
  return (
    <span className="flex flex-col gap-0.5 leading-tight">
      {top && (
        <span className="flex items-start gap-1.5">
          <svg aria-hidden viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 shrink-0 text-[#C9A24A]">
            <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" />
            <path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" />
          </svg>
          <span className="min-w-0 truncate" title={top}>{top}</span>
        </span>
      )}
      {last && (
        <span className="flex items-start gap-1.5 text-rouge">
          <span className="shrink-0 font-display text-xs font-bold uppercase">Dernier :</span>
          <span className="min-w-0 truncate" title={last}>{last}</span>
        </span>
      )}
    </span>
  );
}

/** Podium (Général R&N), sans marches : 2e à gauche, 1er au centre (plus haut), 3e à droite (plus bas que le 2e). */
function Podium({ rows, all, me }: { rows: BoardRow[]; all: BoardRow[]; me: string | null }) {
  const [first, second, third] = rows;
  const place = (r: BoardRow | undefined, rank: 1 | 2 | 3, lift: string, size: number) =>
    r ? (
      <Link
        href={`/joueur/${r.userId}`}
        title={`Voir le profil de ${r.pseudo}`}
        data-row={r.userId}
        className={`flex w-28 min-w-0 flex-col items-center gap-1 rounded-xl sm:w-32 ${lift}`}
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
          <span className={`truncate text-sm font-semibold ${r.userId === me ? "text-rouge" : ""}`}>{r.pseudo}</span>
        </span>
        <span className="font-display text-lg font-bold leading-none">{r.totalPoints} pts</span>
      </Link>
    ) : (
      <span className="w-28 sm:w-32" />
    );
  // Ma place : tuile à droite du podium (contour neutre, ou or / argent / bronze si je suis sur le podium)
  const mine = me ? all.find((r) => r.userId === me) : undefined;
  const medal = mine ? MEDAL[mine.rank] : undefined;
  // hauteurs : le 1er le plus haut, puis le 2e, puis le 3e
  return (
    <div className="mt-6 flex flex-col items-center gap-4 sm:flex-row sm:items-stretch sm:justify-center sm:gap-6">
      <div className="flex items-end justify-center gap-1 pb-2 sm:gap-2">
        {place(second, 2, "mb-6", 60)}
        {place(first, 1, "mb-12", 76)}
        {place(third, 3, "mb-0", 56)}
      </div>
      {/* Ordinateur : « Ma place » en tuile horizontale ; un clic amène sur ma ligne du classement */}
      {mine && (
        <button
          type="button"
          onClick={(e) => goToMyRow(e.currentTarget, mine.userId)}
          title="Aller à ma place dans le classement"
          className="hidden items-center gap-4 self-center rounded-xl border-4 bg-[var(--color-surface)] px-5 py-3 text-left shadow-sm transition-shadow hover:shadow-md lg:flex"
          style={{ borderColor: medal ?? "var(--color-neutral-200)" }}
        >
          <span className="text-[10px] font-bold uppercase leading-tight tracking-widest text-neutral-500">
            Ma
            <br />
            place
          </span>
          <Avatar userId={mine.userId} pseudo={mine.pseudo} at={mine.avatarAt} size={44} />
          <span className="whitespace-nowrap font-display text-3xl font-black leading-none">
            {mine.rank === 1 ? "1er" : `${mine.rank}e`}
            <span className="text-lg font-bold text-neutral-500"> / {all.length}</span>
            {mine.tied && <span className="ml-1 align-middle text-xs font-normal text-neutral-500">ex æquo</span>}
          </span>
          <span className="whitespace-nowrap rounded-lg bg-neutral-100 px-2.5 py-1.5 font-display text-2xl font-bold leading-none">{mine.totalPoints} pts</span>
        </button>
      )}
      {/* Téléphone et tablette : tuile verticale inchangée */}
      {mine && (
        <Link
          href={`/joueur/${mine.userId}`}
          title="Mon classement"
          className="flex w-44 lg:hidden flex-col items-center justify-center gap-1 rounded-xl border-4 bg-[var(--color-surface)] px-3 py-3 text-center shadow-sm"
          style={{ borderColor: medal ?? "var(--color-neutral-200)" }}
        >
          <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">Ma place</span>
          <Avatar userId={mine.userId} pseudo={mine.pseudo} at={mine.avatarAt} size={44} />
          <span className="font-display text-3xl font-black leading-none">
            {mine.rank === 1 ? "1er" : `${mine.rank}e`}
            {mine.tied && <span className="ml-1 align-middle text-xs font-normal text-neutral-500">ex æquo</span>}
          </span>
          <span className="max-w-full truncate text-sm font-semibold text-rouge">{mine.pseudo}</span>
          <span className="font-display text-lg font-bold leading-none">{mine.totalPoints} pts</span>
          <span className="text-[10px] text-neutral-500">sur {all.length} joueur{all.length > 1 ? "s" : ""}</span>
        </Link>
      )}
    </div>
  );
}

/** Classements des ligues et général : changement instantané (tout est déjà chargé), avec glissement. */
export function StandingsBoard({
  views,
  initial,
  me,
  logos,
  forcedKey,
  hideSelector = false,
  hideHeading = false,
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
}) {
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
          {/* Compétitions jouées : cocher / décocher pour recalculer le classement */}
          {/* Mobile : les cases sous l'intitulé ; ordinateur : sur la même ligne */}
          <fieldset className="flex flex-col gap-1.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2">
            <legend className="sr-only">Compétitions prises en compte</legend>
            <span className="text-xs font-bold uppercase tracking-wide text-neutral-500">Compétitions</span>
            <span className="flex flex-wrap items-center gap-2">
            {view.competitions.map((c) => {
              const on = selected.includes(c);
              const last = on && selected.length === 1;
              return (
                <label
                  key={c}
                  title={last ? "Au moins une compétition doit rester cochée" : undefined}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2 py-1 text-xs transition-colors ${
                    on ? "border-noir bg-neutral-50 font-semibold text-noir" : "border-neutral-300 text-neutral-400"
                  } ${last ? "cursor-not-allowed" : ""}`}
                >
                  <input type="checkbox" checked={on} disabled={last} onChange={() => toggle(c)} className="sr-only" />
                  <span className={on ? "" : "opacity-40 grayscale"}>
                    <CompetitionBadge code={c} logo={logos[c]} />
                  </span>
                  <span className="hidden sm:inline">{COMPETITIONS[c].label}</span>
                  <span className="sm:hidden">{({ LIGUE_1: "L1", EUROPA_LEAGUE: "EL", COUPE_DE_FRANCE: "CDF" } as const)[c]}</span>
                  <span aria-hidden className={on ? "text-rouge" : "text-transparent"}>✓</span>
                </label>
              );
            })}
            </span>
          </fieldset>
          {/* Général R&N : recherche (ordinateur : barre en haut à droite ; téléphone : loupe qui ouvre la barre) */}
          {view.key === "general" && rows.length > 0 && searchOpen && <div className="lg:hidden">{searchInput(true)}</div>}
          {view.key === "general" && rows.length > 0 && (
            <div className="relative">
              <div className="absolute right-0 top-0 z-10 hidden w-72 lg:block">{searchInput(false)}</div>
              {!searchOpen && (
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  aria-label="Rechercher un joueur"
                  className="absolute right-0 top-0 z-10 grid h-10 w-10 place-items-center rounded-full border border-neutral-200 bg-surface text-neutral-600 shadow-sm lg:hidden"
                >
                  <svg aria-hidden viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                    <circle cx="11" cy="11" r="7" />
                    <path d="m20 20-3.5-3.5" />
                  </svg>
                </button>
              )}
              {found ? <div className="hidden h-12 lg:block" /> : <Podium rows={rows.slice(0, 3)} all={rows} me={me} />}
            </div>
          )}
          {found && found.length === 0 ? (
            <p className="card text-sm text-neutral-600">Aucun joueur ne correspond à « {query.trim()} ».</p>
          ) : rows.length === 0 ? (
            <p className="card text-sm text-neutral-600">Aucun participant pour le moment.</p>
          ) : !found && view.key === "general" && rows.length <= 3 ? null : (
            <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-surface shadow-sm">
              <table className="w-full text-sm sm:min-w-[640px]">
                <thead className="whitespace-nowrap bg-neutral-50 text-left text-[10px] uppercase tracking-wide text-neutral-500">
                  <tr>
                    <th scope="col" className={td}>Rang</th>
                    <th scope="col" className={td}>Pseudo</th>
                    <th scope="col" className={`${td} text-right`}>Points</th>
                    <th scope="col" className={`${td} text-right`}>Exacts</th>
                    <th scope="col" className={`${td} hidden text-right sm:table-cell`} title="Bons écarts">Écarts</th>
                    <th scope="col" className={`${td} hidden text-right sm:table-cell`} title="Bons résultats">Résultats</th>
                    <th scope="col" className={`${td} hidden text-right sm:table-cell`}>Buteurs</th>
                    <th scope="col" className={`${td} hidden text-right sm:table-cell`} title="Matchs avec un pronostic saisi">Joués</th>
                    {view.rewards && (
                      <th scope="col" className={`${td} hidden pl-4 lg:table-cell lg:w-2/5`} title="Les récompenses de la ligue">
                        Récompense
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {(found ?? (view.key === "general" ? rows.slice(3) : rows)).map((s) => (
                    <tr key={s.userId} data-row={s.userId} className={s.userId === me ? "bg-red-50/60" : undefined}>
                      <td className={`${td} font-display text-lg font-bold`}>
                        <RankMark rank={s.rank} />
                        {s.tied && <span className="ml-1 text-xs font-normal text-neutral-500">ex æquo</span>}
                      </td>
                      <td className={`${td} font-medium`}>
                        <Link href={`/joueur/${s.userId}`} className="flex items-center gap-2 hover:underline" title={`Voir le profil de ${s.pseudo}`}>
                          <Avatar userId={s.userId} pseudo={s.pseudo} at={s.avatarAt} size={26} />
                          {s.pseudo}
                        </Link>
                      </td>
                      <td className={`${td} text-right font-display text-lg font-bold`}>{s.totalPoints}</td>
                      <td className={`${td} text-right`}>{s.exactScores}</td>
                      <td className={`${td} hidden text-right sm:table-cell`}>{s.goalDiffs}</td>
                      <td className={`${td} hidden text-right sm:table-cell`}>{s.outcomes}</td>
                      <td className={`${td} hidden text-right sm:table-cell`}>{s.scorers}</td>
                      <td className={`${td} hidden text-right sm:table-cell`}>{s.played}</td>
                      {view.rewards && (
                        <td className={`${td} hidden max-w-0 pl-4 text-sm lg:table-cell`}>
                          <RewardCell rewards={view.rewards} rank={s.rank} lastRank={rows[rows.length - 1]?.rank ?? 0} />
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="text-xs text-neutral-500">{view.note}</p>
        </div>
      </div>
    </div>
  );
}

