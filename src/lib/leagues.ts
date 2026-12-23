// Ligues : appartenance, ligue active, périmètre des classements.
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { GENERAL_KEY, GENERAL_NAME, MAX_LEAGUES, VIEW_COOKIE, canJoinAnother, generateInviteCode } from "@/lib/league-rules";

export interface LeagueScope {
  leagueId: string;
  name: string;
  imageAt: number | null;
  memberIds: Set<string>; // joueurs actifs de la ligue (comptes actifs, non suspendus)
  isAdmin: boolean;
  /** Création de la ligue : seuls les matchs joués ensuite comptent dans son classement (tout le monde part de 0). */
  since: Date | null;
  /** Vue « Général R&N » (tous les joueurs des ligues) plutôt qu'une vraie ligue. */
  general: boolean;
  /** Compétitions jouées dans la ligue (null : toutes). */
  competitions: string[] | null;
}

/**
 * Filtre Prisma des résultats comptant dans la vue : matchs joués après la création de la ligue,
 * dans les compétitions qu'elle a choisies (aucun filtre pour « Général R&N »).
 */
export function scopeResultFilter(scope: { since: Date | null; competitions: string[] | null } | null | undefined) {
  if (!scope || (!scope.since && !scope.competitions)) return {};
  return {
    match: {
      ...(scope.since ? { kickoffAt: { gte: scope.since } } : {}),
      ...(scope.competitions ? { competition: { in: scope.competitions as ("LIGUE_1" | "EUROPA_LEAGUE" | "COUPE_DE_FRANCE")[] } } : {}),
    },
  };
}

/** Filtre Prisma des résultats comptant dans une ligue (matchs dont le coup d'envoi suit sa création). */
export const sinceFilter = (since: Date | null | undefined) => (since ? { match: { kickoffAt: { gte: since } } } : {});

/** Joueurs du classement « Général » : inscrits dans au moins une ligue ET ayant pronostiqué au moins un match. */
export async function generalPlayers(): Promise<Set<string>> {
  const rows = await prisma.user.findMany({
    where: { isActive: true, leagues: { some: { isActive: true } }, predictions: { some: {} } },
    select: { id: true },
  });
  return new Set(rows.map((r) => r.id));
}

/** Ligues du joueur (y compris celles où il est suspendu, pour l'informer). */
export async function myLeagues(userId: string) {
  return prisma.leagueMember.findMany({
    where: { userId },
    orderBy: { joinedAt: "asc" },
    include: { league: { include: { _count: { select: { members: { where: { isActive: true } } } } } } },
  });
}

/**
 * Ligue affichée : celle choisie pendant la session (cookie), sinon la ligue « par défaut » du compte
 * (activeLeagueId), sinon la première rejointe. Avec ses membres actifs.
 */
export async function activeLeagueScope(user: { id: string; activeLeagueId: string | null }): Promise<LeagueScope | null> {
  const memberships = await prisma.leagueMember.findMany({ where: { userId: user.id, isActive: true }, orderBy: { joinedAt: "asc" } });
  if (memberships.length === 0) return null;
  const viewed = (await cookies()).get(VIEW_COOKIE)?.value;
  if (viewed === GENERAL_KEY) {
    return {
      leagueId: GENERAL_KEY,
      name: GENERAL_NAME,
      imageAt: null,
      memberIds: await generalPlayers(),
      isAdmin: false,
      since: null,
      general: true,
      competitions: null,
    };
  }
  const current =
    memberships.find((m) => m.leagueId === viewed) ??
    memberships.find((m) => m.leagueId === user.activeLeagueId) ??
    memberships[0];
  const league = await prisma.league.findUniqueOrThrow({
    where: { id: current.leagueId },
    include: { members: { where: { isActive: true, user: { isActive: true } }, select: { userId: true } } },
  });
  return {
    leagueId: league.id,
    name: league.name,
    imageAt: league.imageUpdatedAt?.getTime() ?? null,
    memberIds: new Set(league.members.map((m) => m.userId)),
    isAdmin: current.role === "ADMIN",
    since: league.createdAt,
    general: false,
    competitions: league.competitions,
  };
}

/** Crée une ligue : le créateur en devient administrateur, elle devient sa ligue active. */
/** « Les récompenses de la ligue » : du 1er au 10e (10 cases), puis le dernier. Toutes facultatives. */
export interface LeagueRewards {
  ranks: string[];
  last: string;
  /** Photos des récompenses : place (« 1 » … « 10 », « last ») → date de la photo (pour son adresse) */
  images?: Record<string, number>;
}

/** Photos des récompenses de plusieurs ligues : ligue → { place → date } */
export async function rewardImageVersions(leagueIds: string[]): Promise<Map<string, Record<string, number>>> {
  const map = new Map<string, Record<string, number>>();
  if (leagueIds.length === 0) return map;
  // Jamais bloquant : sans les photos (table absente, base indisponible…), les pages s'affichent quand même
  const rows = await prisma.leagueRewardImage
    .findMany({ where: { leagueId: { in: leagueIds } }, select: { leagueId: true, slot: true, updatedAt: true } })
    .catch((e: unknown) => {
      console.error("[reward-images] lecture impossible", e);
      return [];
    });
  for (const r of rows) map.set(r.leagueId, { ...(map.get(r.leagueId) ?? {}), [r.slot]: r.updatedAt.getTime() });
  return map;
}
export const REWARD_MAX = 80;

/** Lit les 11 cases du formulaire (reward_1 … reward_10, reward_last) ; null si toutes sont vides. */
export function parseRewards(get: (k: string) => string): LeagueRewards | null {
  const clean = (v: string) => v.replace(/\s+/g, " ").trim().slice(0, REWARD_MAX);
  const ranks = Array.from({ length: 10 }, (_, i) => clean(get(`reward_${i + 1}`)));
  const last = clean(get("reward_last"));
  return ranks.some(Boolean) || last ? { ranks, last } : null;
}

/** Récompenses enregistrées (colonne JSON) → objet propre, ou null si aucune. */
export function readRewards(v: unknown): LeagueRewards | null {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const o = v as { ranks?: unknown; last?: unknown };
  const ranks = Array.from({ length: 10 }, (_, i) => (Array.isArray(o.ranks) && typeof o.ranks[i] === "string" ? (o.ranks[i] as string) : ""));
  const last = typeof o.last === "string" ? o.last : "";
  return ranks.some(Boolean) || last ? { ranks, last } : null;
}

/**
 * Récompenses verrouillées dès le coup d'envoi du premier match comptant pour la ligue (match de l'une de ses
 * compétitions, joué depuis sa création). Avant : l'administrateur peut les modifier ; après : tout le monde les voit.
 */
export async function rewardsLocked(league: { createdAt: Date; competitions: ("LIGUE_1" | "EUROPA_LEAGUE" | "COUPE_DE_FRANCE")[] }) {
  const first = await prisma.match.findFirst({
    where: {
      competition: { in: league.competitions },
      kickoffAt: { gte: league.createdAt, lte: new Date() },
      status: { notIn: ["POSTPONED", "CANCELLED"] },
    },
    select: { id: true },
  });
  return !!first;
}

type Comp = "LIGUE_1" | "EUROPA_LEAGUE" | "COUPE_DE_FRANCE";

/**
 * Compétitions verrouillées dans « Gérer » : celles dont un match a commencé depuis la création de la ligue
 * (que la ligue les joue ou non ; matchs reportés ou annulés exclus) ne peuvent plus être cochées ni décochées. Tout est débloqué quand la saison est finie pour la
 * ligue, c'est-à-dire après le dernier match de la saison des compétitions qu'elle joue.
 */
export async function lockedCompetitions(league: { createdAt: Date; competitions: Comp[] }): Promise<Comp[]> {
  const leagueComps = league.competitions;
  const season = await prisma.season.findFirst({ where: { isCurrent: true }, select: { id: true } });
  if (!season) return [];
  const now = new Date();
  // Saison terminée pour la ligue : ses compétitions ont des matchs, et plus aucun n'est à venir ni en cours
  if (leagueComps.length) {
    const mine = { seasonId: season.id, competition: { in: leagueComps } };
    const [any, remaining] = await Promise.all([
      prisma.match.findFirst({ where: mine, select: { id: true } }),
      prisma.match.findFirst({
        where: { ...mine, OR: [{ kickoffAt: { gt: now } }, { status: { in: ["SCHEDULED", "LIVE", "INTERRUPTED"] } }] },
        select: { id: true },
      }),
    ]);
    if (any && !remaining) return [];
  }
  const started = await prisma.match.groupBy({
    by: ["competition"],
    where: { seasonId: season.id, kickoffAt: { gte: league.createdAt, lte: now }, status: { notIn: ["POSTPONED", "CANCELLED"] } },
  });
  return started.map((r) => r.competition as Comp);
}

export async function createLeague(
  userId: string,
  name: string,
  extra: {
    description?: string | null;
    competitions?: ("LIGUE_1" | "EUROPA_LEAGUE" | "COUPE_DE_FRANCE")[];
    rewards?: LeagueRewards | null;
  } = {},
) {
  if (!canJoinAnother(await prisma.leagueMember.count({ where: { userId } }))) {
    throw new Error(`Tu participes déjà à ${MAX_LEAGUES} ligues (le maximum).`);
  }
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const league = await prisma.league.create({
        data: {
          name,
          description: extra.description ?? null,
          ...(extra.competitions ? { competitions: extra.competitions } : {}),
          ...(extra.rewards ? { rewards: { ranks: extra.rewards.ranks, last: extra.rewards.last } } : {}),
          inviteCode: generateInviteCode(),
          createdById: userId,
          members: { create: { userId, role: "ADMIN" } },
        },
      });
      await prisma.user.updateMany({ where: { id: userId, activeLeagueId: null }, data: { activeLeagueId: league.id } });
      return league;
    } catch (e) {
      if (attempt === 4) throw e; // code déjà pris (très improbable) : on retente
    }
  }
  throw new Error("Création impossible.");
}

/** Rejoint une ligue par son code. Renvoie la ligue, ou un message d'erreur. */
export async function joinLeague(userId: string, code: string): Promise<{ ok: true; name: string; leagueId: string } | { ok: false; error: string }> {
  const league = await prisma.league.findUnique({ where: { inviteCode: code } });
  if (!league) return { ok: false, error: "Code de ligue inconnu. Vérifie-le auprès de l’administrateur de la ligue." };
  const existing = await prisma.leagueMember.findUnique({ where: { leagueId_userId: { leagueId: league.id, userId } } });
  if (existing && !existing.isActive) return { ok: false, error: "Ton accès à cette ligue a été suspendu par son administrateur." };
  if (!existing) {
    if (!canJoinAnother(await prisma.leagueMember.count({ where: { userId } }))) {
      return { ok: false, error: `Tu participes déjà à ${MAX_LEAGUES} ligues : quittes-en une pour rejoindre celle-ci.` };
    }
    await prisma.leagueMember.create({ data: { leagueId: league.id, userId } });
  }
  await prisma.user.updateMany({ where: { id: userId, activeLeagueId: null }, data: { activeLeagueId: league.id } });
  return { ok: true, name: league.name, leagueId: league.id };
}

/** Le joueur est-il administrateur de cette ligue ? */
export async function isLeagueAdmin(userId: string, leagueId: string): Promise<boolean> {
  const m = await prisma.leagueMember.findUnique({ where: { leagueId_userId: { leagueId, userId } } });
  return Boolean(m && m.isActive && m.role === "ADMIN");
}
