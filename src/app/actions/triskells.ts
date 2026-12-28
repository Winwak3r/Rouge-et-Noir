"use server";

import { Prisma, type BonusKind } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin, requireUser } from "@/lib/auth/session";
import { BONUS_INFO, BONUS_KINDS } from "@/lib/scoring/bonus";
import { SHOP, shopItem } from "@/lib/triskell-shop";
import { tk, nextDrawYear } from "@/lib/triskell-rules";
import { triskellLedger } from "@/lib/triskells";
import type { AdminState } from "./admin";

const str = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string).trim() : "");

function refresh() {
  revalidatePath("/triskells");
  revalidatePath("/compte");
  revalidatePath("/admin/triskells");
  revalidatePath("/", "layout"); // compteur de l'en-tête
}

class BuyError extends Error {}

/** Achat dans la boutique : solde, limites et stock vérifiés sous verrou (pas de double achat simultané). */
export async function buyTriskellItemAction(_: AdminState, form: FormData): Promise<AdminState> {
  const user = await requireUser();
  const item = shopItem(str(form, "item"));
  if (!item || !item.available) return { error: "Cet article n’est pas disponible." };
  const season = await prisma.season.findFirst({ where: { isCurrent: true }, select: { label: true } });
  if (!season) return { error: "La boutique ouvre avec la saison." };

  // Choix propres à l'article, vérifiés avant d'ouvrir la transaction
  let leagueId: string | null = null;
  let bonusKind: BonusKind | null = null;
  let details: string | null = null;
  let drawYear: number | null = null;
  if (item.kind === "bonus") {
    leagueId = str(form, "leagueId");
    const kind = str(form, "bonusKind") as BonusKind;
    if (!BONUS_KINDS.includes(kind)) return { error: "Choisis un trésor." };
    bonusKind = kind;
    const member = await prisma.leagueMember.findUnique({ where: { leagueId_userId: { leagueId, userId: user.id } } });
    if (!member?.isActive) return { error: "Choisis une de tes ligues." };
  }
  if (item.kind === "gift") {
    details = str(form, "details").slice(0, 400);
    if (details.length < 5) return { error: "Indique où recevoir ton cadeau (point de retrait, adresse ou remise en main propre)." };
  }
  if (item.kind === "draw") {
    drawYear = nextDrawYear(new Date());
    const done = await prisma.appSetting.findUnique({ where: { key: `triskell:draw:${drawYear}` } });
    if (done) return { error: `Le tirage de Noël ${drawYear} a déjà eu lieu.` };
  }

  try {
    await prisma.$transaction(async (tx) => {
      // Un achat à la fois par joueur
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`tk:${user.id}`}))`;
      const ledger = await triskellLedger(user.id, tx);
      if (ledger.balance < item.cost) {
        throw new BuyError(`Il te manque ${tk(item.cost - ledger.balance)}.`);
      }
      const mine = await tx.triskellPurchase.findMany({
        where: { userId: user.id, status: { not: "CANCELLED" }, season: season.label },
        select: { item: true, drawYear: true },
      });
      // Fond d'écran : acheté une seule fois, pour toujours
      if (item.wallpaper && (await tx.triskellPurchase.count({ where: { userId: user.id, item: item.id, status: { not: "CANCELLED" } } })) > 0) {
        throw new BuyError("Ce fond d’écran est déjà à toi : choisis-le dans Mon compte.");
      }
      if (item.perSeason && mine.filter((p) => p.item === item.id).length >= item.perSeason) {
        throw new BuyError("Tu as déjà pris cet article cette saison.");
      }
      if (item.kind === "draw" && (await tx.triskellPurchase.count({ where: { userId: user.id, item: item.id, drawYear, status: { not: "CANCELLED" } } })) > 0) {
        throw new BuyError("Tu as déjà ta chance pour ce tirage.");
      }
      if (item.kind === "gift") {
        const giftIds = new Set(["pack", "echarpe", "maillot"]);
        if (mine.some((p) => giftIds.has(p.item))) throw new BuyError("Un seul cadeau par joueur et par saison.");
        // Stock de la saison, tous joueurs confondus (verrou commun à l'article)
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`tk-stock:${item.id}`}))`;
        const taken = await tx.triskellPurchase.count({ where: { item: item.id, season: season.label, status: { not: "CANCELLED" } } });
        if (item.stock !== undefined && taken >= item.stock) throw new BuyError("Ce cadeau est épuisé pour la saison.");
      }
      await tx.triskellPurchase.create({
        data: {
          userId: user.id,
          item: item.id,
          label: item.kind === "bonus" && bonusKind ? `${item.name} (${BONUS_INFO[bonusKind].name})` : item.name,
          cost: item.cost,
          season: season.label,
          drawYear,
          status: item.kind === "gift" ? "PENDING" : "DONE",
          details,
          leagueId,
          bonusKind,
        },
      });
      if (item.kind === "bonus" && leagueId && bonusKind) {
        await tx.bonusGrant.create({ data: { userId: user.id, leagueId, kind: bonusKind, delta: 1 } });
      }
      // Nouveau fond d'écran : appliqué tout de suite
      if (item.wallpaper) await tx.user.update({ where: { id: user.id }, data: { wallpaper: item.wallpaper } });
    });
  } catch (e) {
    if (e instanceof BuyError) return { error: e.message };
    throw e;
  }
  refresh();
  if (item.kind === "bonus") revalidatePath("/ligues");
  return {
    message: item.wallpaper
      ? "C’est fait : ton nouveau fond d’écran est appliqué. Tu peux en changer dans Mon compte."
      : item.kind === "gift"
        ? "Commande enregistrée : l’équipe te recontacte pour l’envoi."
        : item.kind === "draw"
          ? "C’est noté : tu participes au tirage de Noël."
          : "C’est fait : ton trésor t’attend dans ta ligue.",
  };
}

/** Fond d'écran personnel : un fond acheté, ou celui du site (valeur vide). */
export async function setMyWallpaperAction(_: AdminState, form: FormData): Promise<AdminState> {
  const user = await requireUser();
  const key = str(form, "wallpaper");
  if (key) {
    const item = SHOP.find((i) => i.wallpaper === key);
    if (!item) return { error: "Fond d’écran inconnu." };
    const owned = await prisma.triskellPurchase.count({ where: { userId: user.id, item: item.id, status: { not: "CANCELLED" } } });
    if (!owned) return { error: "Ce fond d’écran s’achète d’abord dans la boutique des Triskells." };
  }
  await prisma.user.update({ where: { id: user.id }, data: { wallpaper: key || null } });
  revalidatePath("/", "layout");
  return { message: key ? "Fond d’écran appliqué." : "Retour au fond d’écran du site." };
}

// ─── Administration ─────────────────────────────────────────────────────────

async function audit(adminId: string, action: string, entityId: string, before: unknown, after: unknown) {
  await prisma.adminAuditLog.create({
    data: {
      adminId,
      action,
      entity: "TriskellPurchase",
      entityId,
      before: before as Prisma.InputJsonValue,
      after: after as Prisma.InputJsonValue,
    },
  });
}

/** Cadeau envoyé : la commande est close et l'adresse effacée. Annuler : les Triskells sont rendus. */
export async function handleTriskellOrderAction(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = str(form, "id");
  const mode = str(form, "mode");
  const p = await prisma.triskellPurchase.findUnique({ where: { id } });
  if (!p) return { error: "Commande introuvable." };
  if (mode === "cancel") {
    if (p.item === "tresor") return { error: "Un trésor déjà ajouté ne s’annule pas ici (Trésors du Terroir › Retirer 1)." };
    if (p.status === "CANCELLED") return { error: "Déjà annulée." };
    await prisma.triskellPurchase.update({ where: { id }, data: { status: "CANCELLED", handledAt: new Date(), details: null } });
    await audit(admin.id, "CANCEL_TRISKELL_PURCHASE", id, { status: p.status }, { status: "CANCELLED" });
    refresh();
    return { message: `Annulé : ${tk(p.cost)} rendus.` };
  }
  if (p.status !== "PENDING") return { error: "Cette commande n’est plus en attente." };
  await prisma.triskellPurchase.update({ where: { id }, data: { status: "DONE", handledAt: new Date(), details: null } });
  await audit(admin.id, "SEND_TRISKELL_GIFT", id, { status: "PENDING" }, { status: "DONE" });
  refresh();
  return { message: "Marqué comme envoyé (adresse effacée)." };
}

export interface DrawResult {
  userId: string;
  pseudo: string;
  at: string;
  tickets: number;
}

/** Tirage de Noël : un gagnant au hasard parmi les tickets de l'année. */
export async function runChristmasDrawAction(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const year = Number(str(form, "year"));
  if (!Number.isInteger(year)) return { error: "Année invalide." };
  const tickets = await prisma.triskellPurchase.findMany({
    where: { item: "tirage-noel", drawYear: year, status: { not: "CANCELLED" }, user: { isActive: true } },
    select: { userId: true, user: { select: { pseudo: true } } },
  });
  if (tickets.length === 0) return { error: "Aucun ticket pour ce tirage." };
  const { randomInt } = await import("node:crypto");
  const w = tickets[randomInt(tickets.length)];
  const value: DrawResult = { userId: w.userId, pseudo: w.user.pseudo, at: new Date().toISOString(), tickets: tickets.length };
  const key = `triskell:draw:${year}`;
  const before = await prisma.appSetting.findUnique({ where: { key } });
  await prisma.appSetting.upsert({
    where: { key },
    create: { key, value: value as unknown as Prisma.InputJsonValue },
    update: { value: value as unknown as Prisma.InputJsonValue },
  });
  await prisma.adminAuditLog.create({
    data: {
      adminId: admin.id,
      action: "TRISKELL_DRAW",
      entity: "AppSetting",
      entityId: key,
      before: before ? (before.value as Prisma.InputJsonValue) : Prisma.JsonNull,
      after: value as unknown as Prisma.InputJsonValue,
    },
  });
  refresh();
  return { message: `Gagnant : ${w.user.pseudo} (${tickets.length} tickets).` };
}

/** Crédit (ou retrait, montant négatif) de Triskells par un administrateur, avec son libellé dans l'historique. */
export async function grantTriskellsAction(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const userId = str(form, "userId");
  const amount = Number(str(form, "amount"));
  const label = str(form, "label").slice(0, 80);
  if (!Number.isInteger(amount) || amount === 0 || Math.abs(amount) > 100000) return { error: "Montant invalide (nombre entier, ± 100 000 au plus)." };
  if (label.length < 3) return { error: "Indique un libellé pour l’historique du joueur." };
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { pseudo: true } });
  if (!user) return { error: "Joueur introuvable." };
  const g = await prisma.triskellGrant.create({ data: { userId, amount, label, adminId: admin.id } });
  await prisma.adminAuditLog.create({
    data: { adminId: admin.id, action: "GRANT_TRISKELLS", entity: "TriskellGrant", entityId: g.id, before: Prisma.JsonNull, after: { userId, amount, label } },
  });
  refresh();
  return { message: `${amount > 0 ? "+" : "−"}${tk(Math.abs(amount))} pour ${user.pseudo} (« ${label} »).` };
}
