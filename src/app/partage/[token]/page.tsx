import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MatchRecap } from "@/components/MatchRecap";
import { prisma } from "@/lib/db";
import { loadRecap } from "@/lib/match-recap";
import { recapPartner } from "@/lib/recap-partner";
import { readShareToken } from "@/lib/share-token";
import { adsEnabled } from "@/lib/sponsors";

export const dynamic = "force-dynamic";

async function load(token: string) {
  const t = readShareToken(token);
  if (!t) return null;
  const user = await prisma.user.findUnique({ where: { id: t.userId }, select: { id: true, pseudo: true, isActive: true } });
  if (!user?.isActive) return null;
  const data = await loadRecap(user.id, t.matchId).catch(() => null);
  return data ? { user, data } : null;
}

export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
  const r = await load((await params).token);
  if (!r) return { title: "Résultat introuvable — Rouge & Noir" };
  const { data, user } = r;
  const title = `${data.home.name} ${data.home.goals} - ${data.away.goals} ${data.away.name} : le prono de ${user.pseudo}`;
  return { title, description: `${user.pseudo} a pronostiqué ${data.my?.score ?? "—"} et marqué ${data.my?.total ?? 0} pts sur Rouge & Noir — Les Pronostics.`, openGraph: { title } };
}

/** Écran de résultat partagé par un joueur : visible sans compte, rejouable, sans données personnelles hors pseudo. */
export default async function SharedResultPage({ params }: { params: Promise<{ token: string }> }) {
  const r = await load((await params).token);
  if (!r) notFound();
  const [p, on] = await Promise.all([recapPartner(), adsEnabled()]).catch(() => [null, false] as const);
  const partner = p && on && p.enabled && (p.logo || p.name) ? { name: p.name, text: p.text, logo: p.logo, url: p.url } : null;
  return <MatchRecap data={r.data} userId={r.user.id} partner={partner} sharedBy={r.user.pseudo} />;
}
