import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { setDefaultLeagueAction } from "@/app/actions/leagues";
import { BonusIcon } from "@/components/BonusIcon";
import { CompetitionBadge } from "@/components/CompetitionBadge";
import { InviteBox } from "@/components/LeagueAdminForms";
import { LeagueAvatar } from "@/components/LeagueAvatar";
import { CreateLeagueForm, JoinLeagueForm } from "@/components/LeagueForms";
import { LeagueHub, type LeaguePanel } from "@/components/LeagueHub";
import { InvitePopup } from "@/components/InvitePopup";
import { PageTitle } from "@/components/PageTitle";
import { requireUser } from "@/lib/auth/session";
import { bonusQuotas, bonusStock } from "@/lib/bonus-data";
import { loadBoard } from "@/lib/board-data";
import { prisma } from "@/lib/db";
import { appUrl } from "@/lib/email";
import { MAX_LEAGUES, canJoinAnother } from "@/lib/league-rules";
import { myLeagues, readRewards, rewardImageVersions } from "@/lib/leagues";
import { RewardsList } from "@/components/RewardsList";
import { GeneralRewardsBanner } from "@/components/GeneralRewardsBanner";
import { generalRewards } from "@/lib/general-rewards";
import { PresentedBy } from "@/components/Ads";
import { BONUS_INFO, BONUS_KINDS } from "@/lib/scoring/bonus";

export const metadata: Metadata = { title: "Mes Ligues" };

const H = "font-display text-lg font-bold uppercase tracking-wide text-rouge";

/** « Mes Ligues » : classement de la ligue choisie + ses infos, gestion, Trésors du Terroir restants et invitation. */
export default async function MyLeaguesPage({ searchParams }: { searchParams: Promise<{ rejoint?: string; invitation?: string; vue?: string }> }) {
  const user = await requireUser();
  const q = await searchParams;
  const [leagues, board, season] = await Promise.all([
    myLeagues(user.id),
    loadBoard(q.vue),
    prisma.season.findFirst({ where: { isCurrent: true }, select: { id: true } }),
  ]);
  const active = leagues.filter((m) => m.isActive);
  const canAdd = canJoinAnother(leagues.length);

  // Panneau d'infos de chaque ligue (à droite du classement)
  const panels: Record<string, LeaguePanel> = {};
  const quotas = await bonusQuotas();
  const photos = await rewardImageVersions(active.map((m) => m.leagueId));
  await Promise.all(
    active.map(async (m) => {
      const l = m.league;
      const admin = m.role === "ADMIN";
      const url = appUrl(`/rejoindre/${l.inviteCode}`);
      const [stock, qrSvg, qrPng] = await Promise.all([
        season ? bonusStock(user.id, l.id, season.id) : null,
        admin ? QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M" }) : "",
        admin ? QRCode.toDataURL(url, { width: 600, margin: 2, errorCorrectionLevel: "M" }) : "",
      ]);
      // Récompenses visibles par tous les joueurs de la ligue dès qu'elles sont saisies (avec leurs photos)
      const base = readRewards(l.rewards);
      const rewards = base ? { ...base, images: photos.get(l.id) ?? {} } : null;
      const isDefault = user.activeLeagueId === l.id;
      panels[l.id] = {
        info: (
          // Bloc compact (même hauteur que la tuile de la ligue sur ordinateur) : nom + compétitions, description,
          // joueurs, puis les boutons de gestion
          // Ordinateur : les Trésors du Terroir restants sont à droite de ce bandeau
          <section className="card flex h-full items-center gap-4 px-3 py-2">
          <div className="flex min-w-0 flex-1 flex-col justify-center gap-1">
            <div className="flex min-w-0 items-center gap-2">
              <p className="truncate font-display text-xl font-bold uppercase leading-tight tracking-wide text-noir">{l.name}</p>
              <span className="flex shrink-0 gap-1">
                {l.competitions.map((c) => (
                  <CompetitionBadge key={c} code={c} logo={board.logos[c]} className="!h-5 !w-5" />
                ))}
              </span>
            </div>
            {l.description && (
              <p className="truncate text-sm text-neutral-600" title={l.description}>
                {l.description.length > 50 ? `${l.description.slice(0, 50)}…` : l.description}
              </p>
            )}
            <p className="text-xs text-neutral-500">
              {l._count.members} joueur{l._count.members > 1 ? "s" : ""} · {admin ? "Administrateur" : "Membre"}
              {isDefault ? " · Ligue par défaut" : ""}
            </p>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
              {admin && (
                <Link href={`/ligue?id=${l.id}`} className="btn-primary px-2.5 py-1 text-xs">
                  Gérer
                </Link>
              )}
              <InvitePopup>
            {admin ? (
                  <InviteBox key={l.id} leagueId={l.id} url={url} code={l.inviteCode} qrSvg={qrSvg} qrPng={qrPng} />
                ) : (
                  <div className="space-y-1 text-sm">
                    <p>
                      Code d’invitation : <strong className="font-mono tracking-wider">{l.inviteCode}</strong>
                    </p>
                    <p className="break-all text-xs text-neutral-600">{url}</p>
                  </div>
                )}
              </InvitePopup>
              {!isDefault && (
                <form action={setDefaultLeagueAction}>
                  <input type="hidden" name="leagueId" value={l.id} />
                  <button className="btn-secondary px-2.5 py-1 text-xs">Définir par défaut</button>
                </form>
              )}
              <Link href={`/ligues/quitter?id=${l.id}`} className="btn-secondary px-3 py-1 text-xs text-red-700">
                Quitter
              </Link>
            </div>
          </div>
            {stock && (
              <ul className="hidden shrink-0 space-y-1 border-l border-neutral-200 pl-4 lg:block" aria-label="Mes Trésors du Terroir restants">
                {BONUS_KINDS.map((k) => (
                  <li key={k} className="flex items-center gap-2">
                    <BonusIcon kind={k} size={26} />
                    <span className="w-[5.5rem] text-xs leading-tight">{BONUS_INFO[k].name}</span>
                    <span className={`text-sm font-bold tabular-nums ${stock[k] > 0 ? "text-green-700" : "text-neutral-400"}`}>
                      {stock[k]}/{quotas[k]}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ),
        // Téléphone (« Infos de ligue ») : Trésors du Terroir puis récompenses de la ligue
        bonus: (
          <>
          {stock && (
          <section className="card space-y-2">
            <h2 className="whitespace-nowrap font-display text-base font-bold uppercase tracking-normal text-rouge">Mes Trésors du Terroir</h2>
            {/* blanc en thème sombre, gris en thème clair (le blanc y serait invisible sur le bloc blanc) */}
            <p className="hint-white -mt-1 text-xs italic">Bonus disponibles</p>
            <ul className="space-y-2">
              {BONUS_KINDS.map((k) => (
                <li key={k} className="flex items-center gap-2 text-sm">
                  <BonusIcon kind={k} size={30} />
                  <span className="min-w-0 flex-1 leading-tight">{BONUS_INFO[k].name}</span>
                  {/* restant / nombre de la saison */}
                  <span className={`font-bold tabular-nums ${stock[k] > 0 ? "text-green-700" : "text-neutral-400"}`}>
                    {stock[k]}/{quotas[k]}
                  </span>
                </li>
              ))}
            </ul>
          </section>
          )}
          {rewards && (
            <section className="card space-y-2">
              <h2 className="font-display text-base font-bold uppercase tracking-normal text-rouge">Les récompenses de la ligue</h2>
              <RewardsList rewards={rewards} leagueId={l.id} />
            </section>
          )}
          </>
        ),
        invite: null,
      };
    }),
  );
  panels.general = {
    info: (
      <section className="card space-y-2">
        <p className="font-display text-xl font-bold uppercase tracking-wide text-noir">Général R&amp;N</p>
        <p className="text-sm text-neutral-600">
          Tous les joueurs inscrits dans une ligue et ayant pronostiqué au moins un match, sur toute la saison. Les Trésors du Terroir n’y
          comptent pas.
        </p>
      </section>
    ),
    bonus: null,
    invite: null,
  };

  return (
    <div className="space-y-4">
      <PageTitle
        compactBar={false}
        className="font-display text-4xl font-bold uppercase tracking-wide text-rouge sm:text-5xl"
        aside={
          <Link href="/ligues/nouvelle" className="hbtn-green">
            <svg aria-hidden viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
            Créer / Rejoindre
          </Link>
        }
      >
        Mes Ligues
      </PageTitle>
      {q.rejoint && <p className="rounded-lg bg-green-100 px-3 py-2 text-sm text-green-800">Bienvenue dans la ligue « {q.rejoint} » !</p>}
      {q.invitation === "invalide" && (
        <p className="rounded-lg bg-amber-100 px-3 py-2 text-sm text-amber-800">Ce lien d’invitation n’est plus valable. Demande un nouveau lien à l’administrateur de la ligue.</p>
      )}
      {q.invitation === "suspendu" && (
        <p className="rounded-lg bg-amber-100 px-3 py-2 text-sm text-amber-800">Ton accès à cette ligue a été suspendu par son administrateur.</p>
      )}
      {active.length === 0 && <p className="card text-sm text-neutral-600">Tu n’es dans aucune ligue pour l’instant : voici le classement Général R&amp;N.</p>}

      <LeagueHub
        views={board.views}
        initial={board.initial}
        me={board.me?.id ?? null}
        logos={board.logos}
        panels={panels}
        adminKeys={active.filter((m) => m.role === "ADMIN").map((m) => m.leagueId)}
        generalBanner={<GeneralRewardsBanner rewards={await generalRewards()} />}
        rankSponsor={<PresentedBy slot="standings" text="Classement présenté par" />}
      />
    </div>
  );
}
