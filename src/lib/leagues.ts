// Ligues : appartenance, ligue active, périmètre des classements.
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { Prisma } from "@prisma/client";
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
  /** Fin de la ligue : les matchs suivants ne comptent plus (null : fin de saison). */
  until?: Date | null;
}

/**
 * Filtre Prisma des résultats comptant dans la vue : matchs joués après la création de la ligue,
 * dans les compétitions qu'elle a choisies (aucun filtre pour « Général R&N »).
 */
export function scopeResultFilter(scope: { since: Date | null; competitions: string[] | null; until?: Date | null } | null | undefined) {
  if (!scope || (!scope.since && !scope.competitions && !scope.until)) return {};
  return {
    match: {
      ...(scope.since || scope.until
        ? { kickoffAt: { ...(scope.since ? { gte: scope.since } : {}), ...(scope.until ? { lte: scope.until } : {}) } }
        : {}),
      ...(scope.competitions ? { competition: { in: scope.competitions as ("LIGUE_1" | "EUROPA_LEAGUE" | "COUPE_DE_FRANCE")[] } } : {}),
    },
  };
}

/** Filtre Prisma des résultats comptant dans une ligue (matchs dont le coup d'envoi suit sa création). */
export const sinceFilter = (since: Date | null | undefined) => (since ? { match: { kickoffAt: { gte: since } } } : {});

/**
 * Joueurs du classement « Général R&N » : tout compte actif (avec ou sans ligue) entre au classement
 * dès que le résultat du premier match qu'il a pronostiqué est définitif.
 */
export async function generalPlayers(): Promise<Set<string>> {
  const rows = await prisma.user.findMany({
    where: { isActive: true, predictions: { some: { match: { status: "FINISHED", resultConfirmedAt: { not: null } } } } },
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
    until: league.endsAt,
  };
}

/** Crée une ligue : le créateur en devient administrateur, elle devient sa ligue active. */
/** « Les récompenses de la ligue » : du 1er au 10e (10 cases), puis le dernier. Toutes facultatives. */
export interface LeagueRewards {
  ranks: string[];
  last: string;
  /** Photos des récompenses : place (« 1 » … « 10 », « last ») → date de la photo (pour son adresse) */
  images?: Record<string, number>;
  /**
   * Règle du dernier, appliquée au verrouillage : nombre de joueurs à ce moment-là, et place (2e à 10e)
   * qui a reçu le gage du dernier (null : ligue de plus de 10 joueurs, ou pas de gage).
   */
  settled?: { players: number; rank: number | null };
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
  const st = (o as { settled?: { players?: unknown; rank?: unknown } }).settled;
  const settled =
    st && typeof st.players === "number" ? { players: st.players, rank: typeof st.rank === "number" ? st.rank : null } : undefined;
  return ranks.some(Boolean) || last ? { ranks, last, ...(settled ? { settled } : {}) } : null;
}

/**
 * Règle du dernier (ligues de 10 joueurs ou moins), appliquée une fois, au verrouillage des récompenses :
 * le gage du dernier devient la récompense de sa place au classement (2e à 10e, selon le nombre de joueurs),
 * avec sa photo. Sans effet au-delà de 10 joueurs. Appelée avant l'affichage des récompenses.
 */
export async function settleLeagueRewards(leagueId: string): Promise<void> {
  const league = await prisma.league.findUnique({ where: { id: leagueId }, select: { id: true, rewards: true, createdAt: true, competitions: true } });
  const r = league ? readRewards(league.rewards) : null;
  if (!league || !r || r.settled || !(await rewardsLocked(league))) return;
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "League" WHERE id = ${leagueId} FOR UPDATE`;
    const fresh = readRewards((await tx.league.findUnique({ where: { id: leagueId }, select: { rewards: true } }))?.rewards);
    if (!fresh || fresh.settled) return; // déjà fait entre-temps
    const players = await tx.leagueMember.count({ where: { leagueId, isActive: true, user: { isActive: true } } });
    const ranks = [...fresh.ranks];
    let last = fresh.last;
    let rank: number | null = null;
    if (players >= 2 && players <= 10 && last) {
      rank = players;
      ranks[rank - 1] = last;
      last = "";
      // la photo suit le gage ; l'ancienne photo de cette place disparaît avec sa récompense
      const photo = await tx.leagueRewardImage.findUnique({ where: { leagueId_slot: { leagueId, slot: "last" } } });
      await tx.leagueRewardImage.deleteMany({ where: { leagueId, slot: String(rank) } });
      if (photo) {
        await tx.leagueRewardImage.create({ data: { leagueId, slot: String(rank), data: photo.data, type: photo.type } });
        await tx.leagueRewardImage.delete({ where: { leagueId_slot: { leagueId, slot: "last" } } });
      }
    }
    await tx.league.update({ where: { id: leagueId }, data: { rewards: { ranks, last, settled: { players, rank } } } });
  });
}

/** Règle du dernier pour toutes les ligues d'un joueur qui ont des récompenses pas encore réglées. */
export async function settleMyLeagueRewards(userId: string): Promise<void> {
  const rows = await prisma.league.findMany({
    where: { rewards: { not: Prisma.DbNull }, members: { some: { userId, isActive: true } } },
    select: { id: true, rewards: true },
  });
  await Promise.all(
    rows
      .filter((l) => !readRewards(l.rewards)?.settled)
      .map((l) => settleLeagueRewards(l.id).catch((e) => console.error("[rewards] règle du dernier impossible", e))),
  );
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
    endsAt?: Date | null;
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
          endsAt: extra.endsAt ?? null,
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

/** Durée de validité d'une invitation à usage unique */
export const INVITE_DAYS = 7;

/**
 * Qui peut inviter dans une ligue : les administrateurs toujours ; les autres joueurs seulement si l'administrateur
 * l'autorise ET qu'il n'y a qu'un seul administrateur (à 2 administrateurs ou plus, seuls eux invitent).
 */
export function invitePolicy(league: { membersCanInvite: boolean }, adminCount: number) {
  const locked = adminCount >= 2;
  return { locked, membersCanInvite: !locked && league.membersCanInvite };
}

export async function canInvite(userId: string, leagueId: string): Promise<boolean> {
  const [m, league, admins] = await Promise.all([
    prisma.leagueMember.findUnique({ where: { leagueId_userId: { leagueId, userId } } }),
    prisma.league.findUnique({ where: { id: leagueId }, select: { membersCanInvite: true } }),
    prisma.leagueMember.count({ where: { leagueId, role: "ADMIN", isActive: true } }),
  ]);
  if (!m || !m.isActive || !league) return false;
  return m.role === "ADMIN" || invitePolicy(league, admins).membersCanInvite;
}

/** Nouvelle invitation à usage unique (code de 8 caractères, valable 7 jours). */
export async function createInvite(leagueId: string, createdById: string) {
  const expiresAt = new Date(Date.now() + INVITE_DAYS * 24 * 3600 * 1000);
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateInviteCode();
    const clash = await prisma.league.findUnique({ where: { inviteCode: code }, select: { id: true } });
    if (clash) continue;
    try {
      return await prisma.leagueInvite.create({ data: { code, leagueId, createdById, expiresAt } });
    } catch (e) {
      if (attempt === 4) throw e;
    }
  }
  throw new Error("Création de l’invitation impossible.");
}

/**
 * Ligue d'un code : invitation à usage unique (lien, QR code, code transmis par un joueur),
 * ou code permanent de la ligue (affiche d'invitation des administrateurs).
 */
export async function findInvite(code: string) {
  const invite = await prisma.leagueInvite.findUnique({ where: { code }, include: { league: { select: { id: true, name: true } } } });
  if (invite) return { league: invite.league, invite };
  const league = await prisma.league.findUnique({ where: { inviteCode: code }, select: { id: true, name: true } });
  return league ? { league, invite: null } : null;
}

/** Rejoint une ligue par son code. Une invitation à usage unique est consommée par le premier joueur qui l'utilise. */
export async function joinLeague(userId: string, code: string): Promise<{ ok: true; name: string; leagueId: string } | { ok: false; error: string; reason: "invalide" | "suspendu" | "utilisee" | "expiree" | "maximum" }> {
  const found = await findInvite(code);
  if (!found) return { ok: false, reason: "invalide", error: "Code de ligue inconnu. Vérifie-le auprès de la personne qui t’a invité." };
  const { league, invite } = found;
  const existing = await prisma.leagueMember.findUnique({ where: { leagueId_userId: { leagueId: league.id, userId } } });
  if (existing && !existing.isActive) return { ok: false, reason: "suspendu", error: "Ton accès à cette ligue a été suspendu par son administrateur." };
  if (existing) {
    await prisma.user.updateMany({ where: { id: userId, activeLeagueId: null }, data: { activeLeagueId: league.id } });
    return { ok: true, name: league.name, leagueId: league.id }; // déjà membre : l'invitation n'est pas consommée
  }
  if (invite) {
    if (invite.usedAt) return { ok: false, reason: "utilisee", error: "Cette invitation a déjà été utilisée. Demande une nouvelle invitation à la personne qui te l’a envoyée." };
    if (invite.expiresAt < new Date()) return { ok: false, reason: "expiree", error: "Cette invitation a expiré. Demande une nouvelle invitation à la personne qui te l’a envoyée." };
  }
  if (!canJoinAnother(await prisma.leagueMember.count({ where: { userId } }))) {
    return { ok: false, reason: "maximum", error: `Tu participes déjà à ${MAX_LEAGUES} ligues : quittes-en une pour rejoindre celle-ci.` };
  }
  if (invite) {
    // Consommation atomique : si deux personnes utilisent le même lien en même temps, une seule entre
    const taken = await prisma.leagueInvite.updateMany({ where: { code: invite.code, usedAt: null }, data: { usedAt: new Date(), usedById: userId } });
    if (taken.count === 0) return { ok: false, reason: "utilisee", error: "Cette invitation a déjà été utilisée. Demande une nouvelle invitation à la personne qui te l’a envoyée." };
  }
  await prisma.leagueMember.create({ data: { leagueId: league.id, userId } });
  await prisma.user.updateMany({ where: { id: userId, activeLeagueId: null }, data: { activeLeagueId: league.id } });
  return { ok: true, name: league.name, leagueId: league.id };
}

/** Le joueur est-il administrateur de cette ligue ? */
export async function isLeagueAdmin(userId: string, leagueId: string): Promise<boolean> {
  const m = await prisma.leagueMember.findUnique({ where: { leagueId_userId: { leagueId, userId } } });
  return Boolean(m && m.isActive && m.role === "ADMIN");
}
