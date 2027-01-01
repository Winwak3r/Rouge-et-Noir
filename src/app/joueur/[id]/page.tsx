import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/Avatar";
import { PageTitle } from "@/components/PageTitle";
import { ProfileLeagues, type ProfileLeagueRow } from "@/components/profile/ProfileLeagues";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { formatDate } from "@/lib/dates";
import { playerLeagueRows } from "@/lib/player-profile";
import { playerStats } from "@/lib/player-stats";
import { StatTiles } from "@/components/profile/StatTiles";
import { PlayerTreasures } from "@/components/profile/PlayerTreasures";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const u = await prisma.user.findUnique({ where: { id }, select: { pseudo: true } });
  return { title: u ? `Profil de ${u.pseudo}` : "Profil" };
}

/**
 * Profil public d'un joueur (réservé aux joueurs connectés) :
 * identité · ligues (position et évolution) · statistiques · Trésors du Terroir restants par ligue.
 */
export default async function PlayerPage({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await requireUser();
  const { id } = await params;
  const u = await prisma.user.findUnique({
    where: { id },
    select: { id: true, pseudo: true, createdAt: true, avatarUpdatedAt: true, isActive: true },
  });
  if (!u || !u.isActive) notFound();

  const stats = await playerStats(u.id);

  // Ligues : Général R&N d'abord, puis les ligues du joueur dans l'ordre où il les a rejointes
  const leagueRows: ProfileLeagueRow[] = await playerLeagueRows(u.id, viewer.id);


  return (
    <div className="space-y-8">
      {/* 1. Identité */}
      <header className="flex items-center gap-4 sm:gap-6">
        <Avatar
          userId={u.id}
          pseudo={u.pseudo}
          at={u.avatarUpdatedAt?.getTime() ?? null}
          size={96}
          className="shadow-md"
        />
        <div className="min-w-0">
          <PageTitle className="page-title break-words uppercase">{u.pseudo}</PageTitle>
          <p className="mt-1 text-sm text-neutral-600">Joueur depuis le {formatDate(u.createdAt)}</p>
        </div>
      </header>

      {/* 2. Ligues : position et évolution */}
      <section aria-label="Les classements" className="space-y-3">
        <h2 className="font-display text-xl font-bold uppercase tracking-wide text-rouge">Les classements</h2>
        {leagueRows.length > 0 ? (
          <ProfileLeagues rows={leagueRows} self={viewer.id === u.id} />
        ) : (
          <p className="card text-sm text-neutral-600">{u.pseudo} ne fait partie d’aucune ligue pour l’instant.</p>
        )}
      </section>

      {/* 3. Statistiques */}
      <section aria-label="Les statistiques" className="space-y-3">
        <h2 className="font-display text-xl font-bold uppercase tracking-wide text-rouge">Les statistiques</h2>
        <StatTiles stats={stats} />
      </section>

      {/* 4. Les Trésors du Terroir restants dans chaque ligue */}
      <PlayerTreasures userId={u.id} />
    </div>
  );
}
