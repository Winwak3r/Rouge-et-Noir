import Link from "next/link";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/Avatar";
import { LeagueAvatar } from "@/components/LeagueAvatar";
import { PageTitle } from "@/components/PageTitle";
import { AdminDeleteLeague, MemberActions } from "@/components/AdminLeagueForms";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { formatDate, formatShortNumeric } from "@/lib/dates";
import { COMPETITIONS, type CompetitionCode } from "@/lib/competitions";
import { readRewards } from "@/lib/leagues";

/** Fiche d'une ligue (administration du site) : détails, joueurs, administrateurs, suppression. */
export default async function AdminLeaguePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const league = await prisma.league.findUnique({
    where: { id },
    include: {
      createdBy: { select: { id: true, pseudo: true } },
      members: {
        include: { user: { select: { id: true, pseudo: true, email: true, isActive: true, avatarUpdatedAt: true } } },
        orderBy: [{ role: "asc" }, { joinedAt: "asc" }],
      },
      _count: { select: { invites: true } },
    },
  });
  if (!league) notFound();
  const active = league.members.filter((m) => m.isActive);
  const admins = league.members.filter((m) => m.role === "ADMIN");
  const rewards = readRewards(league.rewards);

  const row = (label: string, value: ReactNode) => (
    <div className="grid gap-1 border-t border-neutral-200 py-2.5 sm:grid-cols-[12rem_minmax(0,1fr)]">
      <dt className="text-xs font-bold uppercase tracking-wide text-neutral-500">{label}</dt>
      <dd>{value}</dd>
    </div>
  );

  return (
    <div className="space-y-6">
      <Link href="/admin/ligues" className="text-sm text-rouge underline-offset-2 hover:underline">
        ← Toutes les ligues
      </Link>

      <div className="flex flex-wrap items-center gap-4">
        <span className="block overflow-hidden rounded-2xl">
          <LeagueAvatar leagueId={league.id} name={league.name} at={league.imageUpdatedAt?.getTime() ?? null} size={96} radius={16} />
        </span>
        <div className="min-w-0">
          <PageTitle className="page-title">{league.name}</PageTitle>
          <p className="text-sm text-neutral-600">
            {active.length} joueur{active.length > 1 ? "s" : ""} · créée le {formatDate(league.createdAt)}
          </p>
        </div>
      </div>

      <section className="card">
        <h2 className="font-display text-xl font-bold uppercase tracking-wide">Détails</h2>
        <dl className="mt-3">
          {row("Description", league.description || <span className="italic text-neutral-400">Aucune</span>)}
          {row(
            "Créateur",
            league.createdBy ? (
              <Link href={`/admin/participants/${league.createdBy.id}`} className="text-rouge hover:underline">
                {league.createdBy.pseudo}
              </Link>
            ) : (
              "(compte supprimé)"
            ),
          )}
          {row("Administrateurs", admins.length ? admins.map((a) => a.user.pseudo).join(", ") : "—")}
          {row("Compétitions", league.competitions.map((c) => COMPETITIONS[c as CompetitionCode].label).join(" · "))}
          {row("Code d’invitation", <span className="font-mono">{league.inviteCode}</span>)}
          {row("Invitations", `${league.membersCanInvite ? "Tous les joueurs peuvent inviter" : "Seuls les administrateurs invitent"} · ${league._count.invites} invitation(s) créée(s)`)}
          {row(
            "Récompenses",
            rewards ? (
              <ul className="space-y-0.5 text-sm">
                {rewards.ranks.map((r, i) => (r ? <li key={i}>{i === 0 ? "1er" : `${i + 1}e`} : {r}</li> : null))}
                {rewards.last && <li>Dernier : {rewards.last}</li>}
              </ul>
            ) : (
              <span className="italic text-neutral-400">Aucune</span>
            ),
          )}
        </dl>
      </section>

      <section className="card space-y-3">
        <h2 className="font-display text-xl font-bold uppercase tracking-wide">Joueurs ({league.members.length})</h2>
        <ul className="divide-y divide-neutral-100">
          {league.members.map((m) => (
            <li key={m.userId} className={`flex flex-wrap items-center justify-between gap-3 py-2.5 ${m.isActive && m.user.isActive ? "" : "text-neutral-400"}`}>
              <Link href={`/admin/participants/${m.user.id}`} className="flex min-w-0 items-center gap-2.5 hover:underline">
                <Avatar userId={m.user.id} pseudo={m.user.pseudo} at={m.user.avatarUpdatedAt?.getTime() ?? null} size={36} />
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <span className="truncate">{m.user.pseudo}</span>
                    {m.role === "ADMIN" && <span className="rounded bg-rouge px-1.5 text-[10px] font-bold uppercase leading-4 text-white">Admin</span>}
                  </span>
                  <span className="block truncate text-xs text-neutral-500">
                    {m.user.email} · arrivé le <span className="sm:hidden">{formatShortNumeric(m.joinedAt)}</span>
                    <span className="hidden sm:inline">{formatDate(m.joinedAt)}</span>
                    {!m.isActive && " · suspendu dans la ligue"}
                    {!m.user.isActive && " · compte désactivé"}
                  </span>
                </span>
              </Link>
              <MemberActions leagueId={league.id} userId={m.user.id} pseudo={m.user.pseudo} isAdmin={m.role === "ADMIN"} />
            </li>
          ))}
        </ul>
      </section>

      <section className="card space-y-3">
        <h2 className="font-display text-xl font-bold uppercase tracking-wide text-red-700">Zone sensible</h2>
        <AdminDeleteLeague leagueId={league.id} name={league.name} members={active.length} />
      </section>
    </div>
  );
}
