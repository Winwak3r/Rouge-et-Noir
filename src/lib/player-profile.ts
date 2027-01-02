// Profil public d'un joueur : position dans chacune de ses ligues (et au Général R&N), avec l'évolution.
import { prisma } from "@/lib/db";
import { rankHistory, type RankPoint } from "@/lib/rank-history";
import { buildStandings } from "@/lib/scoring/ranking";
import { scopeResultFilter } from "@/lib/leagues";
import { leagueBonusPoints } from "@/lib/bonus-data";
import { withBonuses } from "@/lib/scoring/bonus";

export interface LeagueStanding {
  rank: number | null; // null tant que le joueur n'a aucun match noté dans la ligue
  of: number;
  points: number;
  history: RankPoint[];
  /** Points du 1er de la ligue, et du 2e (avance du joueur quand il est en tête) */
  leaderPoints: number;
  secondPoints: number | null;
  /** Points du joueur qui regarde le profil, s'il est dans cette ligue (et n'est pas le joueur lui-même) */
  viewerPoints: number | null;
}

type Competition = "LIGUE_1" | "EUROPA_LEAGUE" | "COUPE_DE_FRANCE";

/** Position d'un joueur parmi `memberIds` (matchs après `since`, dans `competitions`, bonus de `leagueId`). */
export async function leagueStanding(
  userId: string,
  scope: { memberIds: Set<string>; since: Date | null; competitions: string[] | null; leagueId: string | null; until?: Date | null },
  viewerId?: string | null,
): Promise<LeagueStanding> {
  const ids = { in: [...scope.memberIds] };
  const [participants, results, matches] = await Promise.all([
    prisma.user.findMany({ where: { isActive: true, id: ids }, select: { id: true, pseudo: true } }),
    prisma.predictionResult.findMany({
      where: { user: { isActive: true }, userId: ids, ...scopeResultFilter({ since: scope.since, competitions: scope.competitions, until: scope.until }) },
      select: { userId: true, matchId: true, category: true, totalPoints: true, correctScorer: true },
    }),
    prisma.match.findMany({
      where: {
        resultConfirmedAt: { not: null },
        results: { some: {} },
        ...(scope.since || scope.until
          ? { kickoffAt: { ...(scope.since ? { gte: scope.since } : {}), ...(scope.until ? { lte: scope.until } : {}) } }
          : {}),
        ...(scope.competitions ? { competition: { in: scope.competitions as Competition[] } } : {}),
      },
      orderBy: { kickoffAt: "asc" },
      select: { id: true, competition: true, matchday: true },
    }),
  ]);
  const people = participants.map((p) => ({ userId: p.id, pseudo: p.pseudo }));
  const rows = scope.leagueId ? withBonuses(results, await leagueBonusPoints(scope.leagueId)) : results;
  const standings = buildStandings(people, rows);
  const me = standings.find((x) => x.userId === userId);
  const sorted = standings.map((x) => x.totalPoints).sort((a, b) => b - a);
  const viewer = viewerId && viewerId !== userId ? standings.find((x) => x.userId === viewerId) : undefined;
  const history = rankHistory(
    userId,
    people,
    rows,
    matches.map((m) => ({
      id: m.id,
      label: m.competition === "LIGUE_1" ? `J${m.matchday ?? "?"}` : m.competition === "EUROPA_LEAGUE" ? "UEL" : "CdF",
    })),
  );
  return {
    rank: me && me.scoredMatches > 0 ? me.rank : null,
    of: participants.length,
    points: me?.totalPoints ?? 0,
    history,
    leaderPoints: sorted[0] ?? 0,
    secondPoints: sorted.length > 1 ? sorted[1] : null,
    viewerPoints: viewer ? viewer.totalPoints : null,
  };
}

/** Une ligne de « Les classements » : Général R&N ou ligue privée, avec la position et l'évolution du joueur. */
export interface PlayerLeagueRow extends LeagueStanding {
  key: string;
  name: string;
  general: boolean;
  imageAt: number | null;
}

/**
 * Positions d'un joueur dans toutes ses ligues (profil public et « Mon profil ») :
 * Général R&N d'abord, puis ses ligues dans l'ordre où il les a rejointes.
 */
export async function playerLeagueRows(userId: string, viewerId?: string | null): Promise<PlayerLeagueRow[]> {
  const { generalPlayers } = await import("@/lib/leagues");
  const { GENERAL_KEY, GENERAL_NAME } = await import("@/lib/league-rules");
  const [memberships, general] = await Promise.all([
    prisma.leagueMember.findMany({
      where: { userId, isActive: true },
      orderBy: { joinedAt: "asc" },
      select: {
        league: {
          select: {
            id: true,
            name: true,
            imageUpdatedAt: true,
            createdAt: true,
            endsAt: true,
            competitions: true,
            members: { where: { isActive: true, user: { isActive: true } }, select: { userId: true } },
          },
        },
      },
    }),
    generalPlayers(),
  ]);
  return Promise.all([
    ...(general.has(userId)
      ? [
          leagueStanding(userId, { memberIds: general, since: null, competitions: null, leagueId: null }, viewerId).then((s) => ({
            key: GENERAL_KEY,
            name: GENERAL_NAME,
            general: true,
            imageAt: null,
            ...s,
          })),
        ]
      : []),
    ...memberships.map((m) =>
      leagueStanding(userId, {
        memberIds: new Set(m.league.members.map((x) => x.userId)),
        since: m.league.createdAt,
        competitions: m.league.competitions,
        leagueId: m.league.id,
        until: m.league.endsAt,
        // écart avec le joueur qui regarde : calculé seulement s'il fait partie de cette ligue
      }, viewerId).then((s) => ({
        key: m.league.id,
        name: m.league.name,
        general: false,
        imageAt: m.league.imageUpdatedAt?.getTime() ?? null,
        ...s,
      })),
    ),
  ]);
}
