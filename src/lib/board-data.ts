import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { formatDate } from "@/lib/dates";
import { activeLeagueScope, generalPlayers, readRewards, rewardImageVersions, settleMyLeagueRewards } from "@/lib/leagues";
import { getLeagueLogos } from "@/lib/league-logos";
import { withBonuses } from "@/lib/scoring/bonus";
import type { BoardView } from "@/components/StandingsBoard";

/** Données des classements de toutes mes ligues + « Général R&N » (page Mes Ligues). */
export async function loadBoard(vue?: string) {
  const me = await getCurrentUser();
  // Règle du dernier au verrouillage des récompenses (avant de les lire)
  if (me) await settleMyLeagueRewards(me.id).catch(() => undefined);
  const [scope, memberships, generalIds] = await Promise.all([
    me ? activeLeagueScope(me) : null,
    me
      ? prisma.leagueMember.findMany({
          where: { userId: me.id, isActive: true },
          orderBy: { joinedAt: "asc" },
          include: {
            league: {
              include: { members: { where: { isActive: true, user: { isActive: true } }, select: { userId: true, role: true } } },
            },
          },
        })
      : [],
    generalPlayers(),
  ]);

  // Toutes les données nécessaires en deux requêtes
  const everyone = new Set<string>([...generalIds, ...memberships.flatMap((m) => m.league.members.map((x) => x.userId))]);
  const [users, results] = await Promise.all([
    prisma.user.findMany({ where: { isActive: true, id: { in: [...everyone] } }, select: { id: true, pseudo: true, avatarUpdatedAt: true } }),
    prisma.predictionResult.findMany({
      where: { user: { isActive: true }, userId: { in: [...everyone] } },
      select: { userId: true, matchId: true, category: true, totalPoints: true, correctScorer: true, match: { select: { kickoffAt: true, competition: true } } },
    }),
  ]);
  const avatarOf = new Map(users.map((u) => [u.id, u.avatarUpdatedAt?.getTime() ?? null]));

  type Code = "LIGUE_1" | "EUROPA_LEAGUE" | "COUPE_DE_FRANCE";
  const ALL: Code[] = ["LIGUE_1", "EUROPA_LEAGUE", "COUPE_DE_FRANCE"];
  // Données de chaque vue : joueurs + résultats bruts ; le classement est calculé dans le navigateur
  // (ce qui permet de le recalculer instantanément selon les compétitions cochées).
  const bonusRows = await prisma.bonusUse.findMany({
    where: { leagueId: { in: memberships.map((m) => m.leagueId) }, points: { not: null } },
    select: { leagueId: true, userId: true, matchId: true, points: true },
  });
  const viewData = (ids: Set<string>, since: Date | null, competitions: Code[], leagueId?: string, until?: Date | null) => ({
    competitions,
    players: users.filter((u) => ids.has(u.id)).map((u) => ({ userId: u.id, pseudo: u.pseudo, avatarAt: avatarOf.get(u.id) ?? null })),
    results: withBonuses(
      results.filter(
        (r) => ids.has(r.userId) && (!since || r.match.kickoffAt >= since) && (!until || r.match.kickoffAt <= until) && competitions.includes(r.match.competition),
      ),
      leagueId ? bonusRows.filter((b) => b.leagueId === leagueId) : [], // le Général R&N reste sans bonus
    )
      .map((r) => ({ userId: r.userId, matchId: r.matchId, category: r.category, totalPoints: r.totalPoints, correctScorer: r.correctScorer, competition: r.match.competition })),
  });

  // Récompenses de chaque ligue : montrées dans son classement dès qu'elles sont saisies
  const photos = await rewardImageVersions(memberships.map((m) => m.leagueId));
  const rewardsOf = new Map(
    memberships.map((m) => {
      const r = readRewards(m.league.rewards);
      return [m.leagueId, r ? { ...r, images: photos.get(m.leagueId) ?? {} } : null] as const;
    }),
  );

  // Le classement général Rouge & Noir en premier, puis les ligues du joueur
  const views: BoardView[] = [
    {
      key: "general",
      name: "Général R&N",
      imageAt: null,
      note: "Tous les joueurs du site, dès le résultat définitif du premier match qu’ils ont pronostiqué, sur toute la saison.",
      ...viewData(generalIds, null, ALL),
      // Pas encore classé : affiché en fin de classement, sans position
      pending:
        me && !generalIds.has(me.id) ? { userId: me.id, pseudo: me.pseudo, avatarAt: me.avatarUpdatedAt?.getTime() ?? null } : null,
    },
    ...memberships.map((m) => ({
      rewards: rewardsOf.get(m.leagueId) ?? null,
      key: m.leagueId,
      name: m.league.name,
      imageAt: m.league.imageUpdatedAt?.getTime() ?? null,
      note: m.league.endsAt
        ? `Classement de la ligue depuis sa création jusqu’au ${formatDate(m.league.endsAt)} : tous ses joueurs sont partis de 0 point.`
        : "Classement de la ligue depuis sa création : tous ses joueurs sont partis de 0 point.",
      ...viewData(new Set(m.league.members.map((x) => x.userId)), m.league.createdAt, m.league.competitions, m.leagueId, m.league.endsAt),
      adminIds: m.league.members.filter((x) => x.role === "ADMIN").map((x) => x.userId),
    })),
  ];
  // Mes Ligues s'ouvre toujours sur le Général R&N ; une autre ligue seulement si l'adresse la demande
  // (?vue=<ligue>, une seule fois, juste après avoir rejoint une ligue par invitation)
  const initial = vue && views.some((v) => v.key === vue) ? vue : "general";
  const logos = await getLeagueLogos();

  return { views, initial, me, logos, scope };
}
