import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { setDefaultLeagueAction } from "@/app/actions/leagues";
import { BonusIcon } from "@/components/BonusIcon";
import { CompetitionBadge } from "@/components/CompetitionBadge";
import { InviteBox } from "@/components/LeagueAdminForms";
import { LeagueAvatar } from "@/components/LeagueAvatar";
import { CreateLeagueForm, JoinLeagueForm } from "@/components/LeagueForms";
import { LeagueHub, type LeaguePanel } from "@/components/LeagueHub";
import { InvitePopup } from "@/components/InvitePopup";
import { LeagueMenu } from "@/components/LeagueMenu";
import { PageTitle } from "@/components/PageTitle";
import { requireUser } from "@/lib/auth/session";
import { bonusQuotas, bonusStock } from "@/lib/bonus-data";
import { loadBoard } from "@/lib/board-data";
import { prisma } from "@/lib/db";
import { MAX_LEAGUES, canJoinAnother } from "@/lib/league-rules";
import { invitePolicy, myLeagues, readRewards, rewardImageVersions, settleMyLeagueRewards } from "@/lib/leagues";
import { RewardsList } from "@/components/RewardsList";
import { generalRewards, prizesOf } from "@/lib/general-rewards";
import { PresentedBy } from "@/components/Ads";
import { BONUS_INFO, BONUS_KINDS } from "@/lib/scoring/bonus";
import { LeagueEndNotice } from "@/components/LeagueEndNotice";
import { leagueEndNotices } from "@/lib/league-duration";
import { formatDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Mes Ligues" };

const H = "font-display text-lg font-bold uppercase tracking-wide text-rouge";

/** « Mes Ligues » : classement de la ligue choisie + ses infos, gestion, Trésors du Terroir restants et invitation. */
export default async function MyLeaguesPage({ searchParams }: { searchParams: Promise<{ rejoint?: string; invitation?: string; vue?: string }> }) {
  const user = await requireUser();
  const q = await searchParams;
  await settleMyLeagueRewards(user.id).catch(() => undefined); // règle du dernier, avant de lire les récompenses
  const [leagues, board, season, endNotices] = await Promise.all([
    myLeagues(user.id),
    loadBoard(q.vue),
    prisma.season.findFirst({ where: { isCurrent: true }, select: { id: true } }),
    leagueEndNotices(user.id).catch(() => []),
  ]);
  const active = leagues.filter((m) => m.isActive);
  const canAdd = canJoinAnother(leagues.length);

  // Sous les pastilles : ligne d'infos et boutons de chaque ligue, et ses Trésors du Terroir
  const panels: Record<string, LeaguePanel> = {};
  const quotas = await bonusQuotas();
  const photos = await rewardImageVersions(active.map((m) => m.leagueId));
  // Nombre d'administrateurs par ligue : à 2 ou plus, seuls les administrateurs peuvent inviter
  const adminCounts = new Map(
    (
      await prisma.leagueMember.groupBy({
        by: ["leagueId"],
        where: { leagueId: { in: active.map((m) => m.leagueId) }, role: "ADMIN", isActive: true },
        _count: { _all: true },
      })
    ).map((g) => [g.leagueId, g._count._all]),
  );
  await Promise.all(
    active.map(async (m) => {
      const l = m.league;
      const admin = m.role === "ADMIN";
      const mayInvite = admin || invitePolicy(l, adminCounts.get(l.id) ?? 0).membersCanInvite;
      const stock = season ? await bonusStock(user.id, l.id, season.id) : null;
      // Récompenses visibles par tous les joueurs de la ligue dès qu'elles sont saisies (avec leurs photos)
      const base = readRewards(l.rewards);
      const rewards = base ? { ...base, images: photos.get(l.id) ?? {} } : null;
      const isDefault = user.activeLeagueId === l.id;
      const members = `${l._count.members} joueur${l._count.members > 1 ? "s" : ""}`;
      const meta = [l.description, members, isDefault ? "ligue par défaut" : ""].filter(Boolean).join(" · ");
      // Fenêtre « Infos et récompenses » (menu « ⋯ »)
      const about = (
        <div className="space-y-3">
          <div className="flex items-center gap-3 pr-8">
            <LeagueAvatar leagueId={l.id} name={l.name} at={board.views.find((v) => v.key === l.id)?.imageAt ?? null} size={48} />
            <div className="min-w-0">
              <p className="truncate font-display text-2xl font-bold uppercase leading-tight tracking-wide">{l.name}</p>
              <p className="text-xs text-neutral-500">
                {members} · {admin ? "Administrateur" : "Membre"}
                {isDefault ? " · Ligue par défaut" : ""}
              </p>
            </div>
          </div>
          {l.description && <p className="text-sm text-neutral-700">{l.description}</p>}
          <p className="text-xs text-neutral-600">
            <span className="font-bold uppercase tracking-wide text-neutral-500">Durée</span>{" "}
            {l.endsAt
              ? l.endsAt.getTime() < Date.now()
                ? `terminée le ${formatDate(l.endsAt)}`
                : `jusqu’au ${formatDate(l.endsAt)}`
              : "jusqu’à la fin de la saison"}
          </p>
          <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-600">
            <span className="font-bold uppercase tracking-wide text-neutral-500">Compétitions</span>
            {l.competitions.map((c) => (
              <span key={c} className="inline-flex items-center gap-1">
                <CompetitionBadge code={c} logo={board.logos[c]} className="!h-5 !w-5" />
              </span>
            ))}
          </div>
          {rewards && (
            <section className="space-y-2 border-t border-neutral-200 pt-3">
              <h2 className="font-display text-base font-bold uppercase tracking-normal text-rouge">Les récompenses de la ligue</h2>
              <RewardsList rewards={rewards} leagueId={l.id} />
            </section>
          )}
        </div>
      );
      // Mes Trésors du Terroir restants : icône et stock (nom au survol), dans la bande d'infos
      const tresors = stock ? (
        <span className="flex shrink-0 items-center gap-1" role="group" aria-label="Mes Trésors du Terroir restants" title="Mes Trésors du Terroir restants">
          {BONUS_KINDS.map((k) => (
            <span
              key={k}
              title={`${BONUS_INFO[k].name} : ${stock[k]}/${quotas[k]}`}
              className="inline-flex items-center gap-1 rounded-full bg-surface py-0.5 pl-0.5 pr-1.5 text-xs"
            >
              <BonusIcon kind={k} size={18} className={stock[k] > 0 ? "" : "opacity-50"} />
              {/* plus de trésor de ce type : en rouge */}
              <span className={`font-bold tabular-nums ${stock[k] > 0 ? "text-green-700" : "text-red-600"}`}>
                {stock[k]}/{quotas[k]}
              </span>
            </span>
          ))}
        </span>
      ) : null;
      panels[l.id] = {
        line: (
          <div className="flex flex-wrap items-center gap-2">
            <p className="min-w-0 flex-1 basis-48 truncate text-sm text-neutral-600" title={meta}>
              {meta}
            </p>
            {/* Trésors et boutons : toujours sur une seule ligne (resserrés sur les petits écrans, voir .league-tools) */}
            <div className="league-tools flex min-w-0 flex-nowrap items-center gap-2">
            {tresors}
            {/* Inviter : invitations à usage unique, pour les joueurs autorisés par l'administrateur */}
            {mayInvite && (
              <InvitePopup>
                <InviteBox key={l.id} leagueId={l.id} />
              </InvitePopup>
            )}
            {admin && (
              <Link href={`/ligue?id=${l.id}`} className="btn-secondary !h-8 gap-1 !px-3 !py-0 text-xs">
                <svg aria-hidden viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
                </svg>
                Gérer
              </Link>
            )}
            <LeagueMenu
              name={l.name}
              about={about}
              quitHref={`/ligues/quitter?id=${l.id}`}
              setDefault={
                isDefault ? null : (
                  <form action={setDefaultLeagueAction}>
                    <input type="hidden" name="leagueId" value={l.id} />
                    <button>
                      <svg aria-hidden viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
                        <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
                      </svg>
                      Définir par défaut
                    </button>
                  </form>
                )
              }
            />
            </div>
          </div>
        ),
        // Mes Trésors du Terroir restants, en petites pastilles
        tresors: null,
      };
    }),
  );
  panels.general = {
    line: <p className="text-sm text-neutral-600">Tous les joueurs inscrits, sur toute la saison (hors Trésors du Terroir).</p>,
    tresors: null,
  };

  return (
    <div className="space-y-4">
      <PageTitle
        compactBar={false}
        className="font-display text-4xl font-bold uppercase tracking-wide text-rouge sm:text-5xl"
        aside={
          // Même forme qu'une pastille de ligue : pilule, rond à gauche (ici le « + »), texte
          <Link
            href="/ligues/nouvelle"
            className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-green-600 bg-green-600 py-0.5 pl-0.5 pr-3 text-[13px] font-bold text-white transition-colors hover:border-green-700 hover:bg-green-700"
          >
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-white/60 bg-white text-green-600">
              <svg aria-hidden viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </span>
            Créer / Rejoindre
          </Link>
        }
      >
        Mes Ligues
      </PageTitle>
      {/* Administrateurs : ligue qui se termine dans 2 matchs ou moins (bandeau fixe) */}
      <LeagueEndNotice notices={endNotices} />
      {q.rejoint && <p className="rounded-lg bg-green-100 px-3 py-2 text-sm text-green-800">Bienvenue dans la ligue « {q.rejoint} » !</p>}
      {q.invitation === "invalide" && (
        <p className="rounded-lg bg-amber-100 px-3 py-2 text-sm text-amber-800">Ce lien d’invitation n’est plus valable. Demande une nouvelle invitation à la personne qui te l’a envoyée.</p>
      )}
      {q.invitation === "suspendu" && (
        <p className="rounded-lg bg-amber-100 px-3 py-2 text-sm text-amber-800">Ton accès à cette ligue a été suspendu par son administrateur.</p>
      )}
      {(q.invitation === "utilisee" || q.invitation === "expiree") && (
        <p className="rounded-lg bg-amber-100 px-3 py-2 text-sm text-amber-800">
          {q.invitation === "utilisee" ? "Cette invitation a déjà été utilisée" : "Cette invitation a expiré"} : chaque invitation ne sert qu’une seule fois.
          Demande une nouvelle invitation à la personne qui te l’a envoyée.
        </p>
      )}
      {q.invitation === "maximum" && (
        <p className="rounded-lg bg-amber-100 px-3 py-2 text-sm text-amber-800">Tu participes déjà au nombre maximum de ligues : quittes-en une pour en rejoindre une autre.</p>
      )}

      <LeagueHub
        views={board.views}
        initial={board.initial}
        me={board.me?.id ?? null}
        logos={board.logos}
        panels={panels}
        adminKeys={active.filter((m) => m.role === "ADMIN").map((m) => m.leagueId)}
        prizes={prizesOf(await generalRewards())}
        rankSponsor={<PresentedBy slot="standings" />}
      />
    </div>
  );
}
