import type { UnsubscribeRow } from "@/components/LeagueUnsubscribeList";
import { COMPETITIONS } from "@/lib/competitions";
import { prisma } from "@/lib/db";
import { myLeagues } from "@/lib/leagues";
import { playerLeagueRows } from "@/lib/player-profile";

/** Ligues actives du joueur (toutes, ou une seule) avec son classement : pour se désinscrire. */
export async function unsubscribeRows(userId: string, onlyLeagueId?: string): Promise<UnsubscribeRow[]> {
  const active = (await myLeagues(userId)).filter((m) => m.isActive && (!onlyLeagueId || m.leagueId === onlyLeagueId));
  if (active.length === 0) return [];
  const [standings, admins] = await Promise.all([
    playerLeagueRows(userId),
    prisma.leagueMember.groupBy({
      by: ["leagueId"],
      where: { leagueId: { in: active.map((m) => m.leagueId) }, role: "ADMIN", isActive: true },
      _count: { _all: true },
    }),
  ]);
  const adminsBy = new Map(admins.map((a) => [a.leagueId, a._count._all]));
  return active.map((m) => {
    const s = standings.find((x) => x.key === m.leagueId);
    const isAdmin = m.role === "ADMIN";
    return {
      leagueId: m.leagueId,
      name: m.league.name,
      imageAt: m.league.imageUpdatedAt?.getTime() ?? null,
      members: m.league._count.members,
      competitions: m.league.competitions.map((c) => COMPETITIONS[c].label).join(", ") || "Toutes les compétitions",
      isAdmin,
      soleAdmin: isAdmin && (adminsBy.get(m.leagueId) ?? 0) <= 1,
      rank: s?.rank ?? null,
      of: s?.of ?? m.league._count.members,
      points: s?.points ?? 0,
    };
  });
}
