"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";

// Administration du site : gestion de n'importe quelle ligue (renvoyer un joueur, admins, suppression).
export interface AdminLeagueState {
  error?: string;
  success?: string;
}

const str = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string) : "");
const refresh = (leagueId: string) => {
  for (const p of ["/", "/ligue", "/ligues", "/admin/ligues", `/admin/ligues/${leagueId}`]) revalidatePath(p);
  revalidatePath("/admin/participants", "layout");
};

async function memberOf(form: FormData) {
  await requireAdmin();
  const leagueId = str(form, "leagueId");
  const userId = str(form, "userId");
  const m = await prisma.leagueMember.findUnique({ where: { leagueId_userId: { leagueId, userId } }, include: { user: { select: { pseudo: true } } } });
  const admins = await prisma.leagueMember.count({ where: { leagueId, role: "ADMIN", isActive: true } });
  return { leagueId, userId, m, admins };
}

/** Renvoyer un joueur de la ligue (son compte n'est pas touché). */
export async function adminRemoveMemberAction(_: AdminLeagueState, form: FormData): Promise<AdminLeagueState> {
  const { leagueId, userId, m, admins } = await memberOf(form);
  if (!m) return { error: "Joueur introuvable dans la ligue." };
  if (m.role === "ADMIN" && m.isActive && admins <= 1) return { error: "C’est le seul administrateur : nomme d’abord un autre administrateur." };
  await prisma.leagueMember.delete({ where: { leagueId_userId: { leagueId, userId } } });
  await prisma.user.updateMany({ where: { id: userId, activeLeagueId: leagueId }, data: { activeLeagueId: null } });
  refresh(leagueId);
  return { success: `${m.user.pseudo} a été renvoyé de la ligue.` };
}

/** Nommer / retirer un administrateur de la ligue (il en reste toujours au moins un). */
export async function adminToggleLeagueAdminAction(_: AdminLeagueState, form: FormData): Promise<AdminLeagueState> {
  const { leagueId, userId, m, admins } = await memberOf(form);
  if (!m) return { error: "Joueur introuvable dans la ligue." };
  const promote = m.role !== "ADMIN";
  if (!promote && admins <= 1) return { error: "Il doit rester au moins un administrateur." };
  if (promote && !m.isActive) return { error: "Ce joueur est suspendu dans la ligue." };
  await prisma.leagueMember.update({
    where: { leagueId_userId: { leagueId, userId } },
    data: { role: promote ? "ADMIN" : "MEMBER", adminNotice: promote },
  });
  refresh(leagueId);
  return { success: promote ? `${m.user.pseudo} est administrateur de la ligue.` : `${m.user.pseudo} n’est plus administrateur.` };
}

/** Supprimer la ligue (« SUPPRIMER » à saisir). Les points restent attachés aux comptes. */
export async function adminDeleteLeagueAction(_: AdminLeagueState, form: FormData): Promise<AdminLeagueState> {
  await requireAdmin();
  const leagueId = str(form, "leagueId");
  if (str(form, "confirm").trim().toUpperCase() !== "SUPPRIMER") return { error: "Écris SUPPRIMER pour confirmer." };
  const exists = await prisma.league.findUnique({ where: { id: leagueId }, select: { id: true } });
  if (!exists) return { error: "Ligue introuvable." };
  await prisma.$transaction([
    prisma.user.updateMany({ where: { activeLeagueId: leagueId }, data: { activeLeagueId: null } }),
    prisma.league.delete({ where: { id: leagueId } }),
  ]);
  refresh(leagueId);
  redirect("/admin/ligues?supprimee=1");
}
