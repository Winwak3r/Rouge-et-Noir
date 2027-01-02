// Le Triskell côté serveur : lecture des données et calcul des soldes (barème : triskell-rules.ts).
import { Prisma } from "@prisma/client";
import { cache } from "react";
import { prisma } from "@/lib/db";
import { COMPETITIONS } from "@/lib/competitions";
import { shopItem } from "@/lib/triskell-shop";
import { buildLedger, parisDay, type TkLedger, type TkResult, type TkSeason } from "@/lib/triskell-rules";

// Le client Prisma ou celui d'une transaction (achat dans la boutique)
type Db = Prisma.TransactionClient;

const OPEN_STATUSES = ["SCHEDULED", "LIVE", "INTERRUPTED", "POSTPONED"] as const;

/** Saisons, avec leur fin (plus aucun match à jouer). */
async function loadSeasons(db: Db): Promise<TkSeason[]> {
  const [seasons, open, last] = await Promise.all([
    db.season.findMany({ select: { id: true, label: true, startYear: true, isCurrent: true } }),
    db.match.groupBy({ by: ["seasonId"], where: { status: { in: [...OPEN_STATUSES] } }, _count: { _all: true } }),
    db.match.groupBy({ by: ["seasonId"], where: { status: "FINISHED" }, _max: { kickoffAt: true } }),
  ]);
  const openBy = new Map(open.map((o) => [o.seasonId, o._count._all]));
  const lastBy = new Map(last.map((l) => [l.seasonId, l._max.kickoffAt]));
  return seasons.map((s) => {
    const endedAt = lastBy.get(s.id) ?? null;
    return {
      id: s.id,
      label: s.label,
      startYear: s.startYear,
      ended: Boolean(endedAt) && (!s.isCurrent || (openBy.get(s.id) ?? 0) === 0),
      endedAt,
    };
  });
}

const resultSelect = {
  userId: true,
  matchId: true,
  category: true,
  correctScorer: true,
  match: {
    select: {
      kickoffAt: true,
      seasonId: true,
      competition: true,
      matchday: true,
      stage: true,
      rennesIsHome: true,
      homeTeam: { select: { name: true } },
      awayTeam: { select: { name: true } },
    },
  },
} satisfies Prisma.PredictionResultSelect;

type ResultRow = Prisma.PredictionResultGetPayload<{ select: typeof resultSelect }>;

/** Matchs confirmés, hors simulation (un résultat fictif ne rapporte rien). */
const realMatch = { resultConfirmedAt: { not: null }, simulation: { equals: Prisma.AnyNull } } satisfies Prisma.MatchWhereInput;

function toResult(r: ResultRow): TkResult {
  const m = r.match;
  const round = m.matchday ? `J${m.matchday}` : m.stage;
  return {
    matchId: r.matchId,
    kickoffAt: m.kickoffAt,
    seasonId: m.seasonId,
    category: r.category,
    correctScorer: r.correctScorer,
    label: `${m.homeTeam.name} – ${m.awayTeam.name} · ${COMPETITIONS[m.competition].label}${round ? `, ${round}` : ""}`,
  };
}

/** Date du 3e prono saisi de chaque filleul. */
async function referralThirds(db: Db, filleulIds: string[]) {
  if (filleulIds.length === 0) return new Map<string, Date>();
  const rows = await db.predictionResult.findMany({
    where: { userId: { in: filleulIds }, category: { not: "MISSING" }, match: realMatch },
    select: { userId: true, match: { select: { kickoffAt: true } } },
  });
  const by = new Map<string, Date[]>();
  for (const r of rows) by.set(r.userId, [...(by.get(r.userId) ?? []), r.match.kickoffAt]);
  const out = new Map<string, Date>();
  for (const [id, dates] of by) {
    if (dates.length < 3) continue;
    out.set(id, dates.sort((a, b) => a.getTime() - b.getTime())[2]);
  }
  return out;
}

const purchaseSelect = { id: true, userId: true, item: true, label: true, cost: true, status: true, createdAt: true, handledAt: true } as const;

/** Nom affiché d'un achat : pour un thème, son nom actuel dans la boutique (un thème renommé, comme « Hermine plain »
 *  devenu « La vague bretonne », s'affiche sous son nouveau nom dans l'historique) ; sinon le nom enregistré à l'achat. */
function withCurrentLabel<T extends { item: string; label: string }>(p: T): T {
  const it = shopItem(p.item);
  return it?.kind === "cosmetic" ? { ...p, label: it.name } : p;
}

/** Relevé complet d'un joueur. `db` : à passer dans une transaction (achat). */
export async function triskellLedger(userId: string, db: Db = prisma): Promise<TkLedger> {
  const [user, results, seasons, filleuls, purchases, visits, grants] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { createdAt: true, referredById: true } }),
    db.predictionResult.findMany({ where: { userId, match: realMatch }, select: resultSelect }),
    loadSeasons(db),
    db.user.findMany({ where: { referredById: userId }, select: { id: true, pseudo: true } }),
    db.triskellPurchase.findMany({ where: { userId }, select: purchaseSelect }).then((l) => l.map(withCurrentLabel)),
    db.triskellVisit.findMany({ where: { userId }, select: { day: true } }),
    db.triskellGrant.findMany({ where: { userId }, select: { amount: true, label: true, createdAt: true } }),
  ]);
  const thirds = await referralThirds(db, filleuls.map((f) => f.id));
  return buildLedger({
    createdAt: user?.createdAt ?? new Date(),
    referredById: user?.referredById ?? null,
    results: results.map(toResult),
    seasons,
    referrals: filleuls.map((f) => ({ pseudo: f.pseudo, thirdAt: thirds.get(f.id) ?? null })),
    purchases,
    visits: visits.map((v) => v.day),
    grants,
  });
}

/** Solde du joueur connecté (une seule fois par requête : en-tête, Mon compte, boutique). */
export const myTriskells = cache(async (userId: string) => triskellLedger(userId));

/** Enregistre la visite du jour (bonus de connexion) : une ligne par joueur et par jour, sans doublon. */
export const recordVisit = cache(async (userId: string) => {
  await prisma.triskellVisit.createMany({ data: [{ userId, day: parisDay() }], skipDuplicates: true });
});

/** Relevés de tous les joueurs (administration). */
export async function allTriskellLedgers() {
  const [users, results, seasons, purchases, visits, grants] = await Promise.all([
    prisma.user.findMany({
      select: { id: true, pseudo: true, email: true, isActive: true, createdAt: true, referredById: true },
      orderBy: { pseudo: "asc" },
    }),
    prisma.predictionResult.findMany({ where: { match: realMatch }, select: resultSelect }),
    loadSeasons(prisma),
    prisma.triskellPurchase.findMany({ select: purchaseSelect }).then((l) => l.map(withCurrentLabel)),
    prisma.triskellVisit.findMany({ select: { userId: true, day: true } }),
    prisma.triskellGrant.findMany({ select: { userId: true, amount: true, label: true, createdAt: true } }),
  ]);
  const visitsBy = new Map<string, string[]>();
  for (const v of visits) visitsBy.set(v.userId, [...(visitsBy.get(v.userId) ?? []), v.day]);
  const resultsBy = new Map<string, TkResult[]>();
  const thirdBy = new Map<string, Date[]>();
  for (const r of results) {
    resultsBy.set(r.userId, [...(resultsBy.get(r.userId) ?? []), toResult(r)]);
    if (r.category !== "MISSING") thirdBy.set(r.userId, [...(thirdBy.get(r.userId) ?? []), r.match.kickoffAt]);
  }
  const third = (id: string) => {
    const d = thirdBy.get(id);
    return d && d.length >= 3 ? d.sort((a, b) => a.getTime() - b.getTime())[2] : null;
  };
  const purchasesBy = new Map<string, typeof purchases>();
  for (const p of purchases) purchasesBy.set(p.userId, [...(purchasesBy.get(p.userId) ?? []), p]);

  return users.map((u) => ({
    user: u,
    ledger: buildLedger({
      createdAt: u.createdAt,
      referredById: u.referredById,
      results: resultsBy.get(u.id) ?? [],
      seasons,
      referrals: users.filter((f) => f.referredById === u.id).map((f) => ({ pseudo: f.pseudo, thirdAt: third(f.id) })),
      purchases: purchasesBy.get(u.id) ?? [],
      visits: visitsBy.get(u.id) ?? [],
      grants: grants.filter((g) => g.userId === u.id),
    }),
  }));
}

/** Code de parrainage du joueur (créé à la première demande) : 6 caractères faciles à lire. */
export async function ensureReferralCode(userId: string): Promise<string> {
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { referralCode: true } });
  if (u?.referralCode) return u.referralCode;
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (let i = 0; i < 8; i++) {
    const code = Array.from({ length: 6 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
    try {
      await prisma.user.update({ where: { id: userId }, data: { referralCode: code } });
      return code;
    } catch (e) {
      if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")) throw e;
    }
  }
  throw new Error("Impossible de créer un code de parrainage.");
}
