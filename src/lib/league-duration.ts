// Durée d'une ligue : jusqu'à la fin de la saison (endsAt vide) ou jusqu'à un jour choisi par l'administrateur.
import { prisma } from "@/lib/db";
import { parisLocalToDate } from "@/lib/dates";

type Competition = "LIGUE_1" | "EUROPA_LEAGUE" | "COUPE_DE_FRANCE";

/** « 2027-03-14 » → fin de ce jour à l'heure de Paris (23:59:59,999), ou null si la date est invalide. */
export function endOfParisDay(day: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const t = parisLocalToDate(`${day}T23:59`);
  return t ? new Date(t.getTime() + 59_999) : null;
}

/** Libellé d'un match : « Rennes – Lyon » */
export const matchLabel = (m: { homeTeam: { name: string }; awayTeam: { name: string } }) => `${m.homeTeam.name} – ${m.awayTeam.name}`;

/** Matchs du Stade Rennais de la saison en cours (à venir) : calendrier du choix de la date de fin. */
export async function upcomingSeasonMatches() {
  const rows = await prisma.match.findMany({
    where: { season: { isCurrent: true }, kickoffAt: { gte: new Date() }, status: { notIn: ["FINISHED", "CANCELLED"] } },
    orderBy: { kickoffAt: "asc" },
    select: { id: true, kickoffAt: true, competition: true, matchday: true, homeTeam: { select: { name: true } }, awayTeam: { select: { name: true } } },
  });
  return rows.map((m) => ({ id: m.id, kickoff: m.kickoffAt.toISOString(), competition: m.competition as string, label: matchLabel(m) }));
}

/** Nombre de matchs à venir entre maintenant et `until`, dans les compétitions choisies. */
export function countMatchesUntil(until: Date, competitions: string[]) {
  return prisma.match.count({
    where: {
      season: { isCurrent: true },
      kickoffAt: { gte: new Date(), lte: until },
      status: { notIn: ["FINISHED", "CANCELLED"] },
      competition: { in: competitions as Competition[] },
    },
  });
}

export interface LeagueEndNotice {
  leagueId: string;
  name: string;
  endsAt: string;
  /** Dernier match de la ligue (celui qui la termine) */
  lastMatch: string | null;
}

/**
 * Avertissement aux administrateurs : leurs ligues à durée limitée dont il ne reste que 2 matchs (ou moins) à jouer
 * avant la date de fin.
 */
export async function leagueEndNotices(userId: string): Promise<LeagueEndNotice[]> {
  const now = new Date();
  const leagues = await prisma.league.findMany({
    where: { endsAt: { gte: now }, members: { some: { userId, role: "ADMIN", isActive: true } } },
    select: { id: true, name: true, endsAt: true, createdAt: true, competitions: true },
  });
  const out: LeagueEndNotice[] = [];
  for (const l of leagues) {
    const window = await prisma.match.findMany({
      where: {
        season: { isCurrent: true },
        kickoffAt: { gte: l.createdAt, lte: l.endsAt! },
        competition: { in: l.competitions },
        status: { not: "CANCELLED" },
      },
      orderBy: { kickoffAt: "asc" },
      select: { kickoffAt: true, status: true, homeTeam: { select: { name: true } }, awayTeam: { select: { name: true } } },
    });
    const remaining = window.filter((m) => m.status !== "FINISHED").length;
    if (remaining > 2) continue;
    const last = window[window.length - 1];
    out.push({ leagueId: l.id, name: l.name, endsAt: l.endsAt!.toISOString(), lastMatch: last ? matchLabel(last) : null });
  }
  return out;
}
