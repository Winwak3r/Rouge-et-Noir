import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { JOIN_COOKIE, VIEW_COOKIE, WELCOME_COOKIE, normalizeInviteCode } from "@/lib/league-rules";
import { findInvite, joinLeague } from "@/lib/leagues";
import { prisma } from "@/lib/db";

const isMember = async (userId: string, leagueId: string) =>
  Boolean(await prisma.leagueMember.findUnique({ where: { leagueId_userId: { leagueId, userId } }, select: { userId: true } }));

/**
 * Lien d'invitation (ou QR code) : connecté, on rejoint la ligue tout de suite ;
 * sinon le code est gardé 7 jours, le temps de s'inscrire et de confirmer son adresse.
 */
export async function GET(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const code = normalizeInviteCode((await ctx.params).code);
  const found = code ? await findInvite(code) : null;
  const url = (path: string) => new URL(path, req.url);
  if (!code || !found) return NextResponse.redirect(url("/ligues?invitation=invalide"));
  const league = found.league;
  // Invitation à usage unique déjà utilisée ou expirée (et pas pour un membre déjà inscrit) : refus clair
  const user0 = await getCurrentUser();
  const already = user0 ? await isMember(user0.id, league.id) : false;
  if (found.invite && !already && (found.invite.usedAt || found.invite.expiresAt < new Date())) {
    return NextResponse.redirect(url(`/ligues?invitation=${found.invite.usedAt ? "utilisee" : "expiree"}`));
  }

  const user = user0;
  if (user) {
    const r = await joinLeague(user.id, code);
    if (r.ok) {
      const jar = await cookies();
      jar.set(VIEW_COOKIE, r.leagueId, { httpOnly: true, sameSite: "lax", path: "/" });
      jar.set(WELCOME_COOKIE, r.leagueId, { sameSite: "lax", path: "/", maxAge: 600 });
    }
    return NextResponse.redirect(url(r.ok ? "/" : `/ligues?invitation=${r.reason}`));
  }
  (await cookies()).set(JOIN_COOKIE, code, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 7 * 24 * 3600, secure: process.env.NODE_ENV === "production" });
  return NextResponse.redirect(url(`/inscription?ligue=${encodeURIComponent(league.name)}`));
}
