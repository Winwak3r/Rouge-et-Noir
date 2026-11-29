"use server";

import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";

/** État du pronostic d'un joueur, sans jamais révéler le score, le buteur ni les bonus. */
export type PickerState = "complete" | "score" | "none";

export interface PickersLeague {
  id: string;
  name: string;
  imageAt: number | null;
  players: Array<{ id: string; pseudo: string; avatarAt: number | null; state: PickerState }>;
}

const ORDER: Record<PickerState, number> = { complete: 0, score: 1, none: 2 };

/**
 * Qui a pronostiqué ce match, ligue privée par ligue privée (seulement les ligues du joueur connecté
 * qui jouent la compétition du match). Seul l'état est renvoyé : complet, buteur manquant, rien.
 */
export async function matchPickersAction(matchId: string): Promise<PickersLeague[]> {
  const me = await requireUser();
  const match = await prisma.match.findUnique({ where: { id: matchId }, select: { competition: true } });
  if (!match) return [];
  const memberships = await prisma.leagueMember.findMany({
    where: { userId: me.id, isActive: true, league: { competitions: { has: match.competition } } },
    orderBy: { joinedAt: "asc" },
    select: {
      league: {
        select: {
          id: true,
          name: true,
          imageUpdatedAt: true,
          members: {
            where: { isActive: true, user: { isActive: true } },
            select: { user: { select: { id: true, pseudo: true, avatarUpdatedAt: true } } },
          },
        },
      },
    },
  });
  const userIds = [...new Set(memberships.flatMap((m) => m.league.members.map((x) => x.user.id)))];
  const preds = await prisma.prediction.findMany({
    where: { matchId, userId: { in: userIds } },
    select: { userId: true, scorerId: true, noScorerPick: true },
  });
  const stateOf = new Map<string, PickerState>(preds.map((p) => [p.userId, p.scorerId || p.noScorerPick ? "complete" : "score"]));
  return memberships.map(({ league }) => ({
    id: league.id,
    name: league.name,
    imageAt: league.imageUpdatedAt?.getTime() ?? null,
    players: league.members
      .map(({ user }) => ({
        id: user.id,
        pseudo: user.pseudo,
        avatarAt: user.avatarUpdatedAt?.getTime() ?? null,
        state: stateOf.get(user.id) ?? ("none" as PickerState),
      }))
      .sort((a, b) => ORDER[a.state] - ORDER[b.state] || a.pseudo.localeCompare(b.pseudo, "fr")),
  }));
}
