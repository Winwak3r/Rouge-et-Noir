"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getCurrentUser, requireUser } from "@/lib/auth/session";
import { cookies } from "next/headers";
import {
  GENERAL_KEY,
  MAX_LEAGUES,
  MIN_LEAGUE_MATCHES,
  VIEW_COOKIE,
  WELCOME_COOKIE,
  canJoinAnother,
  canLoseAdmin,
  codeFromInput,
  generateInviteCode,
  validateCompetitions,
  validateLeagueDescription,
  validateLeagueName,
} from "@/lib/league-rules";
import { createLeague, isLeagueAdmin, joinLeague, lockedCompetitions, parseRewards, rewardsLocked } from "@/lib/leagues";
import { Prisma } from "@prisma/client";
import { countMatchesUntil, endOfParisDay } from "@/lib/league-duration";

export interface LeagueState {
  error?: string;
  success?: string;
  leagueId?: string;
}

const str = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string) : "");
const refresh = () => {
  for (const p of ["/", "/classement", "/ligue", "/ligues", "/compte", "/admin/ligues"]) revalidatePath(p);
};

/** Crée une ligue (3 ligues au plus par joueur). L'image est envoyée ensuite par le navigateur. */
export async function createLeagueAction(_: LeagueState, form: FormData): Promise<LeagueState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Connecte-toi d’abord." };
  const v = validateLeagueName(str(form, "name"));
  if (!v.ok) return { error: v.error };
  const d = validateLeagueDescription(str(form, "description"));
  if (!d.ok) return { error: d.error };
  const c = validateCompetitions(form.getAll("competitions").map(String));
  if (!c.ok) return { error: c.error };
  if (!canJoinAnother(await prisma.leagueMember.count({ where: { userId: user.id } }))) {
    return { error: `Tu participes déjà à ${MAX_LEAGUES} ligues (le maximum) : quittes-en une pour en créer une nouvelle.` };
  }
  // Durée : fin de saison (par défaut) ou une partie de la saison jusqu'au jour choisi
  let endsAt: Date | null = null;
  if (str(form, "duration") === "partial") {
    endsAt = endOfParisDay(str(form, "endsOn"));
    if (!endsAt) return { error: "Choisis dans le calendrier le jour de fin de ta ligue." };
    if (endsAt.getTime() <= Date.now()) return { error: "Le jour de fin doit être aujourd’hui ou plus tard." };
    if ((await countMatchesUntil(endsAt, c.competitions)) < MIN_LEAGUE_MATCHES) {
      return { error: `Une ligue sur une partie de la saison doit compter au moins ${MIN_LEAGUE_MATCHES} matchs : choisis un jour de fin plus lointain.` };
    }
  }
  const league = await createLeague(user.id, v.name, {
    endsAt,
    description: d.description,
    competitions: c.competitions,
    rewards: parseRewards((k) => str(form, k)),
  });
  await viewLeague(league.id);
  refresh();
  return { success: `Ligue « ${league.name} » créée.`, leagueId: league.id };
}

export async function joinLeagueAction(_: LeagueState, form: FormData): Promise<LeagueState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Connecte-toi d’abord." };
  const code = codeFromInput(str(form, "code"));
  if (!code) return { error: "Code invalide : 8 lettres et chiffres, ou le lien d’invitation." };
  const r = await joinLeague(user.id, code);
  if (!r.ok) return { error: r.error };
  await viewLeague(r.leagueId);
  await welcome(r.leagueId);
  refresh();
  return { success: `Bienvenue dans la ligue « ${r.name} » !` };
}

/** Déclenche la fenêtre « Bienvenue dans la ligue » au prochain affichage. */
async function welcome(leagueId: string) {
  (await cookies()).set(WELCOME_COOKIE, leagueId, { sameSite: "lax", path: "/", maxAge: 600 });
}

/** Fenêtre de bienvenue fermée. */
export async function dismissWelcomeAction(): Promise<void> {
  (await cookies()).delete(WELCOME_COOKIE);
}

async function viewLeague(leagueId: string) {
  // cookie de session : à la reconnexion, retour à la ligue par défaut
  (await cookies()).set(VIEW_COOKIE, leagueId, { httpOnly: true, sameSite: "lax", path: "/", secure: process.env.NODE_ENV === "production" });
}

/** Ligue consultée pendant la session (liste de l'en-tête, boutons du classement). */
export async function viewLeagueAction(leagueId: string): Promise<void> {
  const user = await requireUser();
  if (leagueId !== GENERAL_KEY) {
    const m = await prisma.leagueMember.findUnique({ where: { leagueId_userId: { leagueId, userId: user.id } } });
    if (!m?.isActive) return;
  }
  await viewLeague(leagueId);
  revalidatePath("/", "layout"); // en-tête et pronostics des autres joueurs à jour
}

/** Ligue « par défaut » : celle affichée à chaque connexion. */
export async function setDefaultLeagueAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const leagueId = str(form, "leagueId");
  const m = await prisma.leagueMember.findUnique({ where: { leagueId_userId: { leagueId, userId: user.id } } });
  if (!m?.isActive) return;
  await prisma.user.update({ where: { id: user.id }, data: { activeLeagueId: leagueId } });
  await viewLeague(leagueId);
  revalidatePath("/", "layout");
}

/** Quitter une ligue (impossible pour le dernier admin s'il reste des joueurs). */
export async function leaveLeagueAction(_: LeagueState, form: FormData): Promise<LeagueState> {
  const user = await requireUser();
  const leagueId = str(form, "leagueId");
  const m = await prisma.leagueMember.findUnique({ where: { leagueId_userId: { leagueId, userId: user.id } } });
  if (!m) return { error: "Tu n’es pas dans cette ligue." };
  const [admins, members] = await Promise.all([
    prisma.leagueMember.count({ where: { leagueId, role: "ADMIN", isActive: true } }),
    prisma.leagueMember.count({ where: { leagueId } }),
  ]);
  if (members > 1 && !canLoseAdmin(admins, m.role === "ADMIN")) {
    return { error: "Tu es le seul administrateur : nomme d’abord un autre administrateur de la ligue." };
  }
  await prisma.leagueMember.delete({ where: { leagueId_userId: { leagueId, userId: user.id } } });
  if (members === 1) await prisma.league.delete({ where: { id: leagueId } }); // dernier joueur : la ligue disparaît
  if (user.activeLeagueId === leagueId) await prisma.user.update({ where: { id: user.id }, data: { activeLeagueId: null } });
  refresh();
  return { success: "Tu as quitté la ligue." };
}

// ─── Administration d'une ligue (admins de la ligue) ────────────────────────

async function requireLeagueAdminFor(form: FormData) {
  const user = await requireUser();
  const leagueId = str(form, "leagueId");
  if (!leagueId || !(await isLeagueAdmin(user.id, leagueId))) return null;
  return { user, leagueId };
}

/** Nom, description et compétitions de la ligue. */
export async function renameLeagueAction(_: LeagueState, form: FormData): Promise<LeagueState> {
  const ctx = await requireLeagueAdminFor(form);
  if (!ctx) return { error: "Réservé aux administrateurs de la ligue." };
  const v = validateLeagueName(str(form, "name"));
  if (!v.ok) return { error: v.error };
  const d = validateLeagueDescription(str(form, "description"));
  if (!d.ok) return { error: d.error };
  // Compétitions commencées depuis la création de la ligue : leur choix est figé (on garde l'état actuel, coché ou non)
  const current = await prisma.league.findUnique({ where: { id: ctx.leagueId }, select: { competitions: true, createdAt: true } });
  if (!current) return { error: "Ligue introuvable." };
  const locked = await lockedCompetitions(current);
  const asked = form.getAll("competitions").map(String);
  const merged = [
    ...asked.filter((x) => !locked.includes(x as (typeof locked)[number])),
    ...current.competitions.filter((x) => locked.includes(x)),
  ];
  const c = validateCompetitions([...new Set(merged)]);
  if (!c.ok) return { error: c.error };
  await prisma.league.update({ where: { id: ctx.leagueId }, data: { name: v.name, description: d.description, competitions: c.competitions } });
  refresh();
  return { success: "Informations enregistrées." };
}

/** « Les récompenses de la ligue » : modifiables par un administrateur jusqu'au premier match de la ligue. */
export async function updateRewardsAction(_: LeagueState, form: FormData): Promise<LeagueState> {
  const ctx = await requireLeagueAdminFor(form);
  if (!ctx) return { error: "Réservé aux administrateurs de la ligue." };
  const league = await prisma.league.findUnique({ where: { id: ctx.leagueId }, select: { createdAt: true, competitions: true } });
  if (!league) return { error: "Ligue introuvable." };
  if (await rewardsLocked(league)) return { error: "Le premier match de la ligue a commencé : les récompenses sont verrouillées." };
  const rewards = parseRewards((k) => str(form, k));
  await prisma.league.update({
    where: { id: ctx.leagueId },
    data: { rewards: rewards ? { ranks: rewards.ranks, last: rewards.last } : Prisma.DbNull },
  });
  refresh();
  return { success: rewards ? "Récompenses enregistrées." : "Récompenses effacées." };
}

/** Nouveau code d'invitation : l'ancien lien et l'ancien QR code ne fonctionnent plus. */
export async function regenerateInviteAction(_: LeagueState, form: FormData): Promise<LeagueState> {
  const ctx = await requireLeagueAdminFor(form);
  if (!ctx) return { error: "Réservé aux administrateurs de la ligue." };
  await prisma.league.update({ where: { id: ctx.leagueId }, data: { inviteCode: generateInviteCode() } });
  refresh();
  return { success: "Nouveau lien d’invitation créé : l’ancien ne fonctionne plus." };
}

/** Donner ou retirer le rôle d'administrateur de la ligue (il reste toujours au moins un admin). */
export async function toggleLeagueAdminAction(_: LeagueState, form: FormData): Promise<LeagueState> {
  const ctx = await requireLeagueAdminFor(form);
  if (!ctx) return { error: "Réservé aux administrateurs de la ligue." };
  const userId = str(form, "userId");
  const m = await prisma.leagueMember.findUnique({ where: { leagueId_userId: { leagueId: ctx.leagueId, userId } }, include: { user: true } });
  if (!m) return { error: "Joueur introuvable dans la ligue." };
  const admins = await prisma.leagueMember.count({ where: { leagueId: ctx.leagueId, role: "ADMIN", isActive: true } });
  if (m.role === "ADMIN" && !canLoseAdmin(admins, true)) return { error: "Il doit rester au moins un administrateur." };
  if (m.role !== "ADMIN" && !m.isActive) return { error: "Réactive d’abord ce joueur." };
  // Nommé administrateur : il en sera prévenu par une fenêtre à sa prochaine visite (sauf s'il se nomme lui-même)
  const promote = m.role !== "ADMIN";
  await prisma.leagueMember.update({
    where: { leagueId_userId: { leagueId: ctx.leagueId, userId } },
    data: { role: promote ? "ADMIN" : "MEMBER", adminNotice: promote && userId !== ctx.user.id },
  });
  refresh();
  return { success: m.role === "ADMIN" ? `${m.user.pseudo} n’est plus administrateur.` : `${m.user.pseudo} est administrateur de la ligue.` };
}

/** Fenêtre « Tu es administrateur » vue : elle ne réapparaît plus. */
export async function dismissAdminNoticeAction(): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  await prisma.leagueMember.updateMany({ where: { userId: user.id, adminNotice: true }, data: { adminNotice: false } });
}

/** Suspendre / réactiver un joueur dans la ligue (il disparaît du classement de la ligue). */
export async function toggleLeagueMemberAction(_: LeagueState, form: FormData): Promise<LeagueState> {
  const ctx = await requireLeagueAdminFor(form);
  if (!ctx) return { error: "Réservé aux administrateurs de la ligue." };
  const userId = str(form, "userId");
  if (userId === ctx.user.id) return { error: "Tu ne peux pas te suspendre toi-même." };
  const m = await prisma.leagueMember.findUnique({ where: { leagueId_userId: { leagueId: ctx.leagueId, userId } }, include: { user: true } });
  if (!m) return { error: "Joueur introuvable dans la ligue." };
  await prisma.leagueMember.update({
    where: { leagueId_userId: { leagueId: ctx.leagueId, userId } },
    data: { isActive: !m.isActive, ...(m.isActive ? { role: "MEMBER" } : {}) },
  });
  refresh();
  return { success: m.isActive ? `${m.user.pseudo} est suspendu dans la ligue.` : `${m.user.pseudo} est réactivé.` };
}

/** Retirer un joueur de la ligue (son compte sur le site n'est pas supprimé). */
export async function removeLeagueMemberAction(_: LeagueState, form: FormData): Promise<LeagueState> {
  const ctx = await requireLeagueAdminFor(form);
  if (!ctx) return { error: "Réservé aux administrateurs de la ligue." };
  const userId = str(form, "userId");
  if (userId === ctx.user.id) return { error: "Pour partir, utilise « Quitter la ligue »." };
  const m = await prisma.leagueMember.findUnique({ where: { leagueId_userId: { leagueId: ctx.leagueId, userId } }, include: { user: true } });
  if (!m) return { error: "Joueur introuvable dans la ligue." };
  const admins = await prisma.leagueMember.count({ where: { leagueId: ctx.leagueId, role: "ADMIN", isActive: true } });
  if (m.role === "ADMIN" && !canLoseAdmin(admins, true)) return { error: "Il doit rester au moins un administrateur." };
  await prisma.leagueMember.delete({ where: { leagueId_userId: { leagueId: ctx.leagueId, userId } } });
  await prisma.user.updateMany({ where: { id: userId, activeLeagueId: ctx.leagueId }, data: { activeLeagueId: null } });
  refresh();
  return { success: `${m.user.pseudo} a été retiré de la ligue.` };
}


/** Supprime la ligue (admins de la ligue). Les points restent attachés aux comptes des joueurs. */
export async function deleteLeagueAction(_: LeagueState, form: FormData): Promise<LeagueState> {
  const ctx = await requireLeagueAdminFor(form);
  if (!ctx) return { error: "Réservé aux administrateurs de la ligue." };
  if (str(form, "confirm").trim().toUpperCase() !== "SUPPRIMER") return { error: "Écris SUPPRIMER pour confirmer." };
  await prisma.$transaction([
    prisma.user.updateMany({ where: { activeLeagueId: ctx.leagueId }, data: { activeLeagueId: null } }),
    prisma.league.delete({ where: { id: ctx.leagueId } }), // membres et image supprimés avec la ligue
  ]);
  refresh();
  return { success: "Ligue supprimée." };
}

/** Nouvelle invitation à usage unique (lien, QR code et code), pour un joueur autorisé à inviter. */
export async function createInviteAction(
  leagueId: string,
): Promise<{ error: string } | { url: string; code: string; qrSvg: string; qrPng: string; expiresAt: string }> {
  const user = await getCurrentUser();
  if (!user) return { error: "Connecte-toi d’abord." };
  const { canInvite, createInvite } = await import("@/lib/leagues");
  if (!(await canInvite(user.id, leagueId))) return { error: "Seuls les administrateurs de la ligue peuvent inviter." };
  // Garde-fou : pas plus de 30 invitations en attente par joueur et par ligue
  const pending = await prisma.leagueInvite.count({ where: { leagueId, createdById: user.id, usedAt: null, expiresAt: { gt: new Date() } } });
  if (pending >= 30) return { error: "Tu as déjà 30 invitations en attente dans cette ligue. Attends qu’elles soient utilisées ou expirées." };
  const invite = await createInvite(leagueId, user.id);
  const { appUrl } = await import("@/lib/email");
  const QRCode = (await import("qrcode")).default;
  const url = appUrl(`/rejoindre/${invite.code}`);
  const [qrSvg, qrPng] = await Promise.all([
    QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M" }),
    QRCode.toDataURL(url, { width: 600, margin: 2, errorCorrectionLevel: "M" }),
  ]);
  return { url, code: invite.code, qrSvg, qrPng, expiresAt: invite.expiresAt.toISOString() };
}

/** Administrateur : les autres joueurs peuvent-ils inviter ? (verrouillé à « non » dès 2 administrateurs) */
export async function setMembersCanInviteAction(_: LeagueState, form: FormData): Promise<LeagueState> {
  const ctx = await requireLeagueAdminFor(form);
  if (!ctx) return { error: "Réservé aux administrateurs de la ligue." };
  const admins = await prisma.leagueMember.count({ where: { leagueId: ctx.leagueId, role: "ADMIN", isActive: true } });
  if (admins >= 2) return { error: "Avec plusieurs administrateurs, seuls les administrateurs peuvent inviter." };
  const allow = str(form, "mode") === "all";
  await prisma.league.update({ where: { id: ctx.leagueId }, data: { membersCanInvite: allow } });
  refresh();
  return { success: allow ? "Tous les joueurs de la ligue peuvent inviter." : "Seuls les administrateurs peuvent inviter." };
}

/** Prolonger une ligue jusqu'à la fin de la saison (administrateurs de la ligue). */
export async function extendLeagueAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const leagueId = str(form, "leagueId");
  if (!(await isLeagueAdmin(user.id, leagueId))) return;
  await prisma.league.update({ where: { id: leagueId }, data: { endsAt: null } });
  refresh();
}
