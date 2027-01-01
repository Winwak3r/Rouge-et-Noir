// Données de l'animation « fin de match » : dernier résultat publié, mon prono, mes trésors, mon rang par ligue.
import { prisma } from "@/lib/db";
import { loadBoard } from "@/lib/board-data";
import { clubLogo } from "@/lib/club-logo";
import { clubLogosMode } from "@/lib/club-logo-mode";
import { playerPhotoUrl } from "@/lib/player-photo";
import { buildStandings } from "@/lib/scoring/ranking";
import { shortPlayerName } from "@/lib/player-name";
import { COMPETITIONS } from "@/lib/competitions";
import type { BonusKind } from "@/lib/scoring/bonus";

export interface RecapData {
  matchId: string;
  key: string; // match + date de publication du résultat : l'animation est rejouée si le résultat est republié
  home: { name: string; logo: string | null; goals: number };
  away: { name: string; logo: string | null; goals: number };
  competition: string; // « Ligue 1 »…
  kickoff: string; // date et heure du coup d'envoi (ISO)
  /** Buteurs du match, par équipe (initiale + nom, minute) */
  scorers: { home: string[]; away: string[] };
  my: {
    score: string; // dans l'ordre domicile - extérieur
    scorer: { name: string; photo: string | null } | null;
    noScorer: boolean;
    scorePoints: number;
    scorerPoints: number;
    total: number;
  } | null;
  bonuses: Array<{ leagueId: string; leagueName: string; kind: BonusKind; points: number }>;
  /** Rennes reçoit-il ? (verdict victoire / nul / défaite) */
  rennesIsHome: boolean;
  /** Catégorie de mon prono de score */
  category: "EXACT" | "GOAL_DIFF" | "OUTCOME" | "WRONG" | "MISSING";
  /**
   * Lignes « Dans tes ligues » : le Général R&N d'abord (si j'y suis classé), puis mes ligues concernées.
   * points = mes points de ce match dans ce classement (trésor compris) ; rank / rankBefore = rang après / avant ce match.
   */
  rows: Array<{
    key: string;
    name: string;
    imageAt: number | null;
    general: boolean;
    points: number;
    rank: number | null;
    rankBefore: number | null;
    bonus: { kind: BonusKind; points: number } | null;
  }>;
  leagues: Array<{ leagueId: string; name: string; imageAt: number | null; rank: number | null; points: number }>;
}

/** Dernier résultat publié (ou le match donné : écran partagé) */
export async function loadRecap(userId: string, matchId?: string): Promise<RecapData | null> {
  const match = await prisma.match.findFirst({
    where: { ...(matchId ? { id: matchId } : {}), status: "FINISHED", resultConfirmedAt: { not: null }, regHomeScore: { not: null }, regAwayScore: { not: null } },
    orderBy: { kickoffAt: "desc" },
    include: { homeTeam: true, awayTeam: true },
  });
  if (!match || !match.resultConfirmedAt) return null;
  const [pred, result, uses, mode, board, goals] = await Promise.all([
    prisma.prediction.findUnique({
      where: { userId_matchId: { userId, matchId: match.id } },
      include: { scorer: { select: { name: true, photoUrl: true, externalId: true, officialPhotoUrl: true, customPhotoAt: true, id: true } } },
    }),
    prisma.predictionResult.findUnique({ where: { userId_matchId: { userId, matchId: match.id } } }),
    prisma.bonusUse.findMany({ where: { userId, matchId: match.id }, include: { league: { select: { name: true } } } }),
    clubLogosMode(),
    loadBoard(),
    prisma.matchGoal.findMany({ where: { matchId: match.id }, orderBy: [{ minute: "asc" }, { extraMinute: "asc" }] }),
  ]);
  // Pas de pronostic sur ce match : pas d'animation
  if (!pred || !result) return null;

  // Ligues concernées par ce match : celles qui jouent sa compétition et existaient déjà au coup d'envoi
  const concerned = await prisma.league.findMany({
    where: {
      id: { in: board.views.filter((v) => v.key !== "general").map((v) => v.key) },
      competitions: { has: match.competition },
      createdAt: { lte: match.kickoffAt },
      // ligue terminée avant ce match : il ne compte plus
      OR: [{ endsAt: null }, { endsAt: { gte: match.kickoffAt } }],
    },
    select: { id: true },
  });
  const concernedIds = new Set(concerned.map((l) => l.id));
  // Rang avant / après ce match, et mes points de ce match, dans chaque classement concerné
  const rankIn = (v: (typeof board.views)[number], withoutMatch: boolean) =>
    buildStandings(
      v.players.map((p) => ({ userId: p.userId, pseudo: p.pseudo })),
      withoutMatch ? v.results.filter((r) => r.matchId !== match.id) : v.results,
    ).find((r) => r.userId === userId)?.rank ?? null;
  const rows: RecapData["rows"] = board.views
    .filter((v) => v.key === "general" || concernedIds.has(v.key))
    .filter((v) => v.players.some((p) => p.userId === userId))
    .map((v) => {
      const use = uses.find((u) => u.leagueId === v.key);
      const mine = v.results.find((r) => r.userId === userId && r.matchId === match.id);
      return {
        key: v.key,
        name: v.name,
        imageAt: v.imageAt,
        general: v.key === "general",
        points: mine?.totalPoints ?? result.totalPoints,
        rank: rankIn(v, false),
        rankBefore: rankIn(v, true),
        bonus: use && v.key !== "general" ? { kind: use.kind, points: use.points ?? 0 } : null,
      };
    });

  const leagues = board.views
    .filter((v) => v.key !== "general" && concernedIds.has(v.key))
    .map((v) => {
      const st = buildStandings(
        v.players.map((p) => ({ userId: p.userId, pseudo: p.pseudo })),
        v.results,
      );
      const me = st.find((r) => r.userId === userId);
      return { leagueId: v.key, name: v.name, imageAt: v.imageAt, rank: me?.rank ?? null, points: me?.totalPoints ?? 0 };
    });

  return {
    matchId: match.id,
    key: `${match.id}:${match.resultConfirmedAt.getTime()}`,
    competition: COMPETITIONS[match.competition].label,
    kickoff: match.kickoffAt.toISOString(),
    scorers: (() => {
      const line = (g: (typeof goals)[number]) =>
        `${shortPlayerName(g.scorerName)}${g.minute != null ? ` ${g.minute}’${g.extraMinute ? `+${g.extraMinute}` : ""}` : ""}${g.isOwnGoal ? " (csc)" : ""}`;
      // un but compte pour Rennes ou pour l'adversaire : on le range du côté de l'équipe qui en profite
      const rennesSide = match.rennesIsHome ? "home" : "away";
      const out = { home: [] as string[], away: [] as string[] };
      for (const g of goals) out[g.forRennes ? rennesSide : rennesSide === "home" ? "away" : "home"].push(line(g));
      return out;
    })(),
    // score affiché : après prolongation s'il y en a eu, sinon temps réglementaire
    home: { name: match.homeTeam.name, logo: clubLogo(match.homeTeam, mode), goals: match.aetHomeScore ?? match.regHomeScore! },
    away: { name: match.awayTeam.name, logo: clubLogo(match.awayTeam, mode), goals: match.aetAwayScore ?? match.regAwayScore! },
    my: {
      score: match.rennesIsHome ? `${pred.rennesGoals} - ${pred.opponentGoals}` : `${pred.opponentGoals} - ${pred.rennesGoals}`,
      scorer: pred.scorer ? { name: pred.scorer.name, photo: playerPhotoUrl(pred.scorer) } : null,
      noScorer: pred.noScorerPick,
      scorePoints: result.scorePoints,
      scorerPoints: result.scorerPoints,
      total: result.totalPoints,
    },
    bonuses: uses.filter((u) => concernedIds.has(u.leagueId)).map((u) => ({ leagueId: u.leagueId, leagueName: u.league.name, kind: u.kind, points: u.points ?? 0 })),
    leagues,
    rennesIsHome: match.rennesIsHome,
    category: result.category,
    rows,
  };
}
