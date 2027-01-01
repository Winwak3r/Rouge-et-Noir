import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import QRCode from "qrcode";
import { Avatar } from "@/components/Avatar";
import { InviteBox, InvitePermissionForm, LeagueImageEditor, MemberActions, PosterCodeReset, RenameLeagueForm, AdminRewardsList, RewardsEditor } from "@/components/LeagueAdminForms";
import { invitePolicy, lockedCompetitions, readRewards, rewardImageVersions, rewardsLocked, settleMyLeagueRewards } from "@/lib/leagues";
import { DeleteLeagueForm } from "@/components/LeagueForms";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { formatDate } from "@/lib/dates";
import { appUrl } from "@/lib/email";
import { getLeagueLogos } from "@/lib/league-logos";
import { PageTitle } from "@/components/PageTitle";
import { LeaguePosterButton } from "@/components/LeaguePosterButton";
import { leagueImageUrl } from "@/lib/league-url";

export const metadata: Metadata = { title: "Gérer ma ligue" };
export const dynamic = "force-dynamic";

/** Gestion d'une ligue, réservée à ses administrateurs. */
export default async function ManageLeaguePage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const user = await requireUser();
  const { id } = await searchParams;
  await settleMyLeagueRewards(user.id).catch(() => undefined); // règle du dernier, avant de lire les récompenses
  const adminOf = await prisma.leagueMember.findMany({
    where: { userId: user.id, role: "ADMIN", isActive: true },
    include: { league: true },
    orderBy: { joinedAt: "asc" },
  });
  if (adminOf.length === 0) redirect("/ligues");
  const league = (adminOf.find((m) => m.leagueId === id) ?? adminOf[0]).league;
  const members = await prisma.leagueMember.findMany({
    where: { leagueId: league.id },
    include: { user: { select: { id: true, pseudo: true, avatarUpdatedAt: true, isActive: true } } },
    orderBy: [{ role: "asc" }, { joinedAt: "asc" }],
  });
  const url = appUrl(`/rejoindre/${league.inviteCode}`);
  const baseRewards = readRewards(league.rewards);
  const rewards = baseRewards ? { ...baseRewards, images: (await rewardImageVersions([league.id])).get(league.id) ?? {} } : null;
  const locked = await rewardsLocked(league);
  const frozenComps = await lockedCompetitions(league);
  const logos = await getLeagueLogos();
  // QR de l'affiche (code permanent de la ligue) : grande taille, marge fine (la carte blanche sert de bordure)
  const qrPoster = await QRCode.toDataURL(url, { width: 1080, margin: 1, errorCorrectionLevel: "M" });
  const policy = invitePolicy(league, members.filter((m) => m.role === "ADMIN" && m.isActive).length);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle className="page-title">Gérer ma ligue</PageTitle>
        {adminOf.length > 1 && (
          <nav className="flex flex-wrap gap-2" aria-label="Choix de la ligue">
            {adminOf.map((m) => (
              <Link key={m.leagueId} href={`/ligue?id=${m.leagueId}`} className={m.leagueId === league.id ? "btn-primary px-3 py-1.5" : "btn-secondary px-3 py-1.5"}>
                {m.league.name}
              </Link>
            ))}
          </nav>
        )}
      </div>

      {/* Image de la ligue à gauche (comme la photo de profil : crayon au survol, choix au clic), nom et description à droite,
          puis les compétitions dessous, sur toute la largeur */}
      <section className="card">
        {/* key : chaque ligue a son propre formulaire (sinon les valeurs de la ligue précédente restaient affichées) */}
        <RenameLeagueForm
          key={league.id}
          leagueId={league.id}
          name={league.name}
          description={league.description}
          competitions={league.competitions}
          logos={logos}
          lockedCompetitions={frozenComps}
          image={<LeagueImageEditor key={`img-${league.id}`} leagueId={league.id} name={league.name} at={league.imageUpdatedAt?.getTime() ?? null} />}
        />
      </section>

      {/* Les récompenses de la ligue : modifiables jusqu'au premier match, puis visibles par tous les joueurs */}
      <section className="card space-y-3">
        <h2 className="font-display text-xl font-bold uppercase tracking-wide">Les récompenses de la ligue</h2>
        {locked ? (
          <>
            {rewards ? <AdminRewardsList leagueId={league.id} rewards={rewards} /> : <p className="text-sm text-neutral-600">Aucune récompense n’a été prévue.</p>}
            <p className="text-xs text-neutral-500">Verrouillées depuis le premier match de la ligue.</p>
            {rewards?.settled?.rank && (
              <p className="rounded-lg bg-rouge px-3 py-2 text-xs font-medium leading-snug text-white">
                Ligue de {rewards.settled.players} joueurs au verrouillage : le gage du dernier est devenu la récompense du {rewards.settled.rank}e.
              </p>
            )}
          </>
        ) : (
          <>
            <p className="text-sm text-neutral-600">
              Visibles par tous les joueurs de la ligue (classement sur ordinateur, « Infos de ligue » sur téléphone). Modifiables jusqu’au
              coup d’envoi du premier match de la ligue, puis verrouillées.
            </p>
            <RewardsEditor key={league.id} leagueId={league.id} rewards={rewards} />
          </>
        )}
      </section>

      <section className="card space-y-3">
        <h2 className="font-display text-xl font-bold uppercase tracking-wide">Inviter des joueurs</h2>
        <p className="text-sm text-neutral-600">
          Partage le lien ou fais scanner le QR code : le joueur s’inscrit (ou se connecte) et rejoint la ligue directement. Chaque invitation
          ne sert qu’une fois, pour qu’elle ne puisse pas être repartagée.
        </p>
        <InvitePermissionForm key={`perm-${league.id}`} leagueId={league.id} membersCanInvite={policy.membersCanInvite} locked={policy.locked} />
        <InviteBox key={league.id} leagueId={league.id} />
      </section>

      {/* Affiche d'invitation à imprimer ou partager (PDF A4 paysage) */}
      <section className="card space-y-3">
        <h2 className="font-display text-xl font-bold uppercase tracking-wide">Affiche d’invitation</h2>
        <p className="text-sm text-neutral-600">
          Une affiche A4 paysage à l’effigie de ta ligue : son nom, son image, sa description, les récompenses et un QR code pour la rejoindre.
          À imprimer ou à partager. Son QR code et son code sont permanents (réutilisables par plusieurs joueurs) : garde l’affiche pour des
          lieux de confiance.
        </p>
        <LeaguePosterButton
          key={league.id}
          name={league.name}
          description={league.description}
          imageSrc={league.imageUpdatedAt ? leagueImageUrl(league.id, league.imageUpdatedAt.getTime()) : null}
          qrSrc={qrPoster}
          inviteCode={league.inviteCode}
          rewards={baseRewards}
        />
        <PosterCodeReset key={`poster-${league.id}`} leagueId={league.id} code={league.inviteCode} />
      </section>

      <section id="joueurs" className="scroll-mt-24 space-y-3">
        <h2 className="font-display text-xl font-bold uppercase tracking-wide">Joueurs ({members.filter((m) => m.isActive).length})</h2>
        <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-surface shadow-sm">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="bg-neutral-50 text-left text-xs uppercase tracking-wide text-neutral-500">
              <tr>
                <th scope="col" className="px-3 py-2">Joueur</th>
                <th scope="col" className="px-3 py-2">Arrivée</th>
                <th scope="col" className="px-3 py-2">Rôle</th>
                <th scope="col" className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {members.map((m) => (
                <tr key={m.userId} className={m.isActive ? undefined : "text-neutral-400"}>
                  <td className="px-3 py-2">
                    <span className="flex items-center gap-2 font-medium">
                      <Avatar userId={m.user.id} pseudo={m.user.pseudo} at={m.user.avatarUpdatedAt?.getTime() ?? null} size={24} />
                      {m.user.pseudo}
                      {!m.isActive && <span className="text-xs">(désactivé)</span>}
                    </span>
                  </td>
                  <td className="px-3 py-2">{formatDate(m.joinedAt)}</td>
                  <td className="px-3 py-2">
                    {m.role === "ADMIN" ? <span className="rounded bg-red-100 px-1.5 py-0.5 text-xs font-semibold text-red-800">Admin</span> : "Joueur"}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <MemberActions leagueId={league.id} userId={m.userId} pseudo={m.user.pseudo} isAdmin={m.role === "ADMIN"} isActive={m.isActive} isMe={m.userId === user.id} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-neutral-500">
          « Désactiver » retire le joueur du classement de la ligue sans l’en faire sortir ; « Supprimer » le retire de la ligue. Son compte
          sur le site n’est pas supprimé.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold uppercase tracking-wide">Zone de danger</h2>
        <DeleteLeagueForm key={league.id} leagueId={league.id} name={league.name} members={members.length} />
      </section>
    </div>
  );
}
