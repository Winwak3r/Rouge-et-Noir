import Link from "next/link";
import { PlayerTreasures } from "@/components/profile/PlayerTreasures";
import { SettingsPanels } from "@/components/SettingsPanels";
import { playerStats } from "@/lib/player-stats";
import { StatTiles } from "@/components/profile/StatTiles";
import type { Metadata } from "next";
import { logoutAction } from "@/app/actions/auth";
import { AvatarEditor } from "@/components/AvatarEditor";
import { ChangeEmailForm, ChangePasswordForm } from "@/components/forms";
import { replayTutorialAction } from "@/app/actions/auth";
import { PushToggle } from "@/components/PushToggle";
import { ContactForm, EmailRemindersForm, PushPrefsForm } from "@/components/AccountForms";
import { requireUser } from "@/lib/auth/session";
import { formatDate } from "@/lib/dates";
import { ProfileLeagues } from "@/components/profile/ProfileLeagues";
import { playerLeagueRows } from "@/lib/player-profile";
import { SeasonHistory } from "@/components/SeasonHistory";
import { prisma } from "@/lib/db";
import { activeLeagueScope } from "@/lib/leagues";
import { PageTitle } from "@/components/PageTitle";
import { TriskellIcon } from "@/components/TriskellIcon";
import { ReferralSection } from "@/components/triskells/ReferralSection";
import { tk } from "@/lib/triskell-rules";
import { SHOP_WALLPAPERS } from "@/lib/triskell-shop";
import { WallpaperPicker } from "@/components/triskells/WallpaperPicker";
import { clubCrest } from "@/lib/club-crest";
import { myTriskells } from "@/lib/triskells";

export const metadata: Metadata = { title: "Mon compte" };
export const dynamic = "force-dynamic";

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const user = await requireUser();
  const { email: emailChanged } = await searchParams;
  const scope = await activeLeagueScope(user);
  const memberIds = scope?.memberIds ?? null;
  const leagueRows = await playerLeagueRows(user.id);
  const [ledger, season, contact] = await Promise.all([
    myTriskells(user.id).catch(() => null),
    prisma.season.findFirst({ where: { isCurrent: true }, select: { label: true } }),
    prisma.user.findUnique({ where: { id: user.id }, select: { firstName: true, lastName: true, phone: true, postalAddress: true, wallpaper: true } }),
  ]);
  // Thèmes achetés dans la boutique
  const ownedWp = await prisma.triskellPurchase
    .findMany({ where: { userId: user.id, status: { not: "CANCELLED" }, item: { in: SHOP_WALLPAPERS.map((w) => w.itemId) } }, select: { item: true } })
    .then((rows) => SHOP_WALLPAPERS.filter((w) => rows.some((r) => r.item === w.itemId)))
    .catch(() => []);
  return (
    <div className="space-y-8">
      {emailChanged === "ok" && (
        <p role="status" className="rounded-lg bg-green-100 px-3 py-2 text-sm text-green-800">✓ Ta nouvelle adresse e-mail est confirmée.</p>
      )}
      {/* Ordinateur : identité à gauche, boutons à droite sur la ligne de l'adresse e-mail, sans dépasser la largeur des tuiles */}
      <div className="flex flex-wrap items-end justify-between gap-4 lg:flex-nowrap">
        <div className="flex min-w-0 items-center gap-4 lg:flex-1">
          {/* Photo de profil : crayon au survol (ordinateur), choix au clic (ordinateur et téléphone) */}
          <AvatarEditor userId={user.id} pseudo={user.pseudo} at={user.avatarUpdatedAt?.getTime() ?? null} size={56} />
          <div className="min-w-0">
          <PageTitle className="page-title text-rouge">{user.pseudo}</PageTitle>
          <p className="mt-1 text-sm text-neutral-600 lg:truncate">
            {user.email} · inscrit depuis le {formatDate(user.createdAt)}
            {user.role === "ADMIN" && " · administrateur"}
          </p>
          </div>
        </div>
        {/* Ordinateur : les trois boutons sur une ligne · téléphone : Administration et Revoir le didacticiel,
            puis Se déconnecter centré sur la 2e ligne, de même largeur */}
        <div className="grid w-full grid-cols-2 gap-2 lg:-mb-2 lg:flex lg:w-auto lg:shrink-0 lg:items-center">
          {user.role === "ADMIN" && (
            <Link href="/admin" className="btn-secondary w-full lg:w-auto">
              Administration
            </Link>
          )}
          <form action={replayTutorialAction}>
            <button type="submit" className="btn-secondary w-full lg:w-auto">
              Revoir le didacticiel
            </button>
          </form>
          <form
            action={logoutAction}
            className={user.role === "ADMIN" ? "col-span-2 w-[calc(50%-0.25rem)] justify-self-center lg:w-auto" : ""}
          >
            {/* Se déconnecter : bouton rouge du site */}
            <button type="submit" className="btn-primary w-full lg:w-auto">
              Se déconnecter
            </button>
          </form>
        </div>
      </div>

      {/* Mes classements : toutes mes ligues (position, points, évolution), comme sur le profil public */}
      <section aria-label="Les classements" className="space-y-3">
        <h2 className="font-display text-xl font-bold uppercase tracking-wide text-rouge">Les classements</h2>
        {leagueRows.length > 0 ? (
          <ProfileLeagues rows={leagueRows} self />
        ) : (
          <p className="card text-sm text-neutral-600">Tu ne fais partie d’aucune ligue pour l’instant.</p>
        )}
      </section>

      {/* Mêmes statistiques que sur le profil public (nombre et part des matchs à pronostiquer) */}
      <section aria-label="Les statistiques" className="space-y-3">
        <h2 className="font-display text-xl font-bold uppercase tracking-wide text-rouge">Les statistiques</h2>
        <StatTiles stats={await playerStats(user.id)} />
      </section>

      {/* Mes Triskells : compteur (vers l'historique et la boutique) et parrainage */}
      {ledger && (
        <section aria-label="Les Triskells" className="space-y-3">
          <h2 className="font-display text-xl font-bold uppercase tracking-wide text-rouge">Les Triskells</h2>
          <div className="grid gap-3 lg:grid-cols-2">
            <Link href="/triskells" className="card group flex items-center gap-4 transition-colors hover:border-rouge">
              <TriskellIcon size={56} />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-wide text-neutral-500">Mon solde</p>
                <p className="font-display text-4xl font-bold tabular-nums leading-none">{tk(ledger.balance)}</p>
                <p className="mt-1 text-sm text-neutral-600">
                  +{tk(season ? (ledger.bySeason[season.label] ?? 0) : 0)} cette saison
                </p>
              </div>
              <span className="text-sm font-semibold text-rouge group-hover:underline">Historique et boutique →</span>
            </Link>
            <ReferralSection userId={user.id} createdAt={user.createdAt} />
          </div>
        </section>
      )}

      {/* Mes Trésors du Terroir, ligue par ligue (mêmes données que Mes Ligues et le profil public) */}
      <PlayerTreasures userId={user.id} />

      <SeasonHistory userId={user.id} memberIds={memberIds} />

      {/* Réglages repliables : un bouton par rubrique, le contenu s'ouvre au clic */}
      <SettingsPanels
        sections={[
          {
            id: "notifications",
            title: "Notifications",
            content: (
              <div className="space-y-5">
                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wide text-neutral-500">Sur cet appareil</p>
                  <PushToggle publicKey={process.env.VAPID_PUBLIC_KEY?.trim() || null} />
                </div>
                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wide text-neutral-500">Je veux être prévenu</p>
                  <PushPrefsForm live={user.pushLive} prematch={user.pushPrematch} />
                </div>
                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wide text-neutral-500">Par e-mail</p>
                  <EmailRemindersForm enabled={user.emailReminders} verified={Boolean(user.emailVerifiedAt)} />
                </div>
              </div>
            ),
          },
          {
            id: "coordonnees",
            title: "Mes coordonnées",
            content: (
              <ContactForm
                firstName={contact?.firstName ?? null}
                lastName={contact?.lastName ?? null}
                phone={contact?.phone ?? null}
                postalAddress={contact?.postalAddress ?? null}
              />
            ),
          },
          {
            id: "fond",
            title: "Thème",
            content: (
              <div className="space-y-3">
                <WallpaperPicker current={contact?.wallpaper ?? null} owned={ownedWp.map((w) => ({ key: w.key, name: w.name }))} logo={ownedWp.some((w) => w.key === "anim-soir") ? await clubCrest() : null} />
                <p className="text-xs text-neutral-500">
                  D’autres thèmes t’attendent dans{" "}
                  <Link href="/triskells?onglet=boutique" className="font-semibold text-rouge underline-offset-2 hover:underline">
                    la boutique des Triskells
                  </Link>
                  .
                </p>
              </div>
            ),
          },
          { id: "email", title: "Adresse e-mail", content: <ChangeEmailForm current={user.email} /> },
          { id: "password", title: "Mot de passe", content: <ChangePasswordForm /> },
        ]}
      />
    </div>
  );
}
