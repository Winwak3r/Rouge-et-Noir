import Link from "next/link";
import { logoutAction } from "@/app/actions/auth";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { formatStamp } from "@/lib/dates";
import { ordinalFr } from "@/lib/match-view";
import { buildStandings } from "@/lib/scoring/ranking";
import { ThemeSwitch } from "./ThemeSwitch";
import { LeagueSwitcher } from "./LeagueSwitcher";
import { BottomNav } from "./BottomNav";
import { DesktopNav } from "./DesktopNav";
import { CompetitionBadge } from "./CompetitionBadge";
import { leagueBonusPoints } from "@/lib/bonus-data";
import { withBonuses } from "@/lib/scoring/bonus";
import { clubLogo } from "@/lib/club-logo";
import { clubLogosMode } from "@/lib/club-logo-mode";
import { LeagueWelcome } from "./LeagueWelcome";
import { Tutorial } from "./Tutorial";
import { DEFAULT_GENERAL_REWARDS, generalRewards, prizesOf } from "@/lib/general-rewards";
import { NotifPrompt } from "./NotifPrompt";
import { getActiveRules } from "@/lib/scoring/active-rules";
import { cookies } from "next/headers";
import { WELCOME_COOKIE } from "@/lib/league-rules";
import { getLeagueLogos } from "@/lib/league-logos";
import { VerifyEmailBanner } from "./AccountForms";
import { LeagueOnboarding } from "./LeagueForms";
import { activeLeagueScope, generalPlayers, scopeResultFilter } from "@/lib/leagues";
import { myTriskells, recordVisit } from "@/lib/triskells";
import { TriskellCounter } from "./TriskellCounter";
import { AdminPromotedNotice } from "./AdminPromotedNotice";

export async function Header() {
  const user = await getCurrentUser();
  // Classement de la ligue affichée (sinon de tous les joueurs)
  const scope = user ? await activeLeagueScope(user) : null;
  // Sans ligue : « Général R&N » (tous les joueurs dès leur premier match pronostiqué au résultat définitif)
  const ids = user ? (scope?.memberIds ?? (await generalPlayers())) : null;
  const [leagueInfo, standings, lastSync] = await Promise.all([
    user
      ? Promise.all([
          prisma.leagueMember.count({ where: { userId: user.id } }),
          prisma.leagueMember.count({ where: { userId: user.id } }),
          prisma.leagueMember.count({ where: { userId: user.id, role: "ADMIN", isActive: true } }),
        ])
      : Promise.resolve([0, 0, 0] as const),
    user
      ? Promise.all([
          prisma.user.findMany({
            where: { isActive: true, id: { in: [...(ids ?? [])] } },
            select: { id: true, pseudo: true },
          }),
          prisma.predictionResult.findMany({
            where: { user: { isActive: true }, userId: { in: [...(ids ?? [])] }, ...scopeResultFilter(scope) },
            select: { userId: true, matchId: true, category: true, totalPoints: true, correctScorer: true },
          }),
          // Ligue : ses bonus « Trésors du Terroir » s'ajoutent (pas dans le Général R&N)
          scope && !scope.general ? leagueBonusPoints(scope.leagueId) : Promise.resolve([]),
        ]).then(([users, rows, bonuses]) => buildStandings(users.map((u) => ({ userId: u.id, pseudo: u.pseudo })), withBonuses(rows, bonuses)))
      : Promise.resolve(null),
    prisma.syncLog.findFirst({ where: { status: { not: "FAILED" } }, orderBy: { startedAt: "desc" } }),
  ]);
  const rennes = await prisma.team.findUnique({
    where: { externalId: Number(process.env.ESPN_TEAM_ID ?? 169) },
    select: { logoUrl: true, name: true, color1: true, color2: true },
  });
  const rennesLogo = rennes ? clubLogo(rennes, await clubLogosMode()) : null;
  const [membershipCount, createdCount, adminCount] = leagueInfo;
  // Ligue tout juste rejointe : fenêtre de bienvenue
  const welcomeId = user ? (await cookies()).get(WELCOME_COOKIE)?.value : undefined;
  const welcomeLeague = welcomeId
    ? await prisma.league.findFirst({
        where: { id: welcomeId, members: { some: { userId: user!.id } } },
        include: { _count: { select: { members: { where: { isActive: true } } } } },
      })
    : null;
  // Nommé administrateur d'une ligue depuis sa dernière visite : fenêtre d'annonce (après celle de bienvenue)
  const promoted =
    user && !welcomeLeague
      ? await prisma.leagueMember
          .findMany({
            where: { userId: user.id, adminNotice: true, isActive: true, role: "ADMIN" },
            select: { league: { select: { id: true, name: true, imageUpdatedAt: true } } },
          })
          .catch(() => [])
      : [];
  const logos = user ? await getLeagueLogos() : {};
  // Compétitions jouées dans la ligue affichée (toutes pour « Général »)
  const leagueComps = (scope?.competitions ?? ["LIGUE_1", "EUROPA_LEAGUE", "COUPE_DE_FRANCE"]) as ("LIGUE_1" | "EUROPA_LEAGUE" | "COUPE_DE_FRANCE")[];
  const myActiveLeagues = user
    ? await prisma.leagueMember.findMany({
        where: { userId: user.id, isActive: true },
        orderBy: { joinedAt: "asc" },
        select: { league: { select: { id: true, name: true, imageUpdatedAt: true } } },
      })
    : [];
  // Compteur de Triskells (le calcul ne doit jamais empêcher l'en-tête de s'afficher)
  // La visite du jour est enregistrée avant le calcul, pour que le bonus apparaisse tout de suite
  const triskells = user
    ? await recordVisit(user.id)
        .catch(() => undefined)
        .then(() => myTriskells(user.id))
        .then((l) => l.balance)
        .catch(() => null)
    : null;
  const me = standings?.find((s) => s.userId === user?.id) ?? null;
  const rankText = me && me.scoredMatches > 0 ? ordinalFr(me.rank) : "—";

  return (
    <header className="site-header glass-bar sticky top-0 z-30 border-b border-neutral-200 bg-[var(--header-bg)] pt-[env(safe-area-inset-top)]">
      {user && !user.emailVerifiedAt && <VerifyEmailBanner email={user.email} />}
      {/* Première connexion (ou aucune ligue) : rejoindre ou créer une ligue */}
      {/* Sans ligue : le didacticiel d'abord (première connexion), puis rejoindre ou créer une ligue */}
      {user && membershipCount === 0 && (
        <LeagueOnboarding canCreate logos={logos} waitForEvent={!user.tutorialDoneAt ? "tutorial-closed" : undefined} />
      )}
      {/* Didacticiel : une fois, quand le joueur a sa première ligue (après la fenêtre de bienvenue s'il y en a une) */}
      {/* Après la première ligue : 1) bienvenue dans la ligue, 2) proposition des notifications, 3) didacticiel */}
      {user && !user.notifPromptAt && membershipCount > 0 && (
        <NotifPrompt publicKey={process.env.VAPID_PUBLIC_KEY?.trim() || null} waitForEvent={welcomeLeague ? "league-welcome-closed" : undefined} />
      )}
      {user && !user.tutorialDoneAt && (
        <Tutorial
          waitForEvent={
            membershipCount === 0 ? undefined : !user.notifPromptAt ? "notif-prompt-closed" : welcomeLeague ? "league-welcome-closed" : undefined
          }
          points={(await getActiveRules()).points}
          prizes={prizesOf(await generalRewards().catch(() => null) ?? DEFAULT_GENERAL_REWARDS)}
        />
      )}
      {promoted.length > 0 && (
        <AdminPromotedNotice leagues={promoted.map((p) => ({ id: p.league.id, name: p.league.name, imageAt: p.league.imageUpdatedAt?.getTime() ?? null }))} />
      )}
      {welcomeLeague && (
        <LeagueWelcome
          logos={logos}
          league={{
            id: welcomeLeague.id,
            name: welcomeLeague.name,
            description: welcomeLeague.description,
            imageAt: welcomeLeague.imageUpdatedAt?.getTime() ?? null,
            players: welcomeLeague._count.members,
            competitions: welcomeLeague.competitions,
          }}
        />
      )}
      <div className="mx-auto max-w-5xl px-3 py-2 sm:px-4 sm:py-0">
        {/* Compte à gauche, logo au centre, Règles et Classement à droite (mobile et ordinateur) */}
        {/* Ordinateur : logo à gauche, puis tout à droite : thème | Zone mixte | Mes Ligues | Pronos | Règles | Mon compte */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-x-2 sm:flex sm:items-stretch sm:gap-x-0">
          <div className="col-start-1 row-start-1 flex items-center gap-1 justify-self-start sm:contents">

            {/* Compteur de Triskells : en haut à gauche sur téléphone, avant le thème sur ordinateur */}
            {user && triskells !== null && <TriskellCounter balance={triskells} className="sm:order-2 sm:mr-2 sm:self-center" />}
            {user ? null : (
              <>
                <Link href="/connexion" className="hbtn sm:order-6 sm:self-center">
                  Connexion
                </Link>
                <Link href="/inscription" className="hbtn sm:order-6 sm:ml-2 sm:self-center">
                  <span className="sm:hidden">S’inscrire</span>
                  <span className="hidden sm:inline">Créer un compte</span>
                </Link>
              </>
            )}
          </div>
          <Link href="/" aria-label="Rouge & Noir — accueil" className="col-start-2 row-start-1 flex flex-col items-center justify-center justify-self-center rounded focus-visible:outline-2 focus-visible:outline-noir sm:order-1 sm:mr-auto sm:py-1.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-clair-transparent.png" alt="Rouge & Noir" width={860} height={160} className="logo-clair h-[22px] w-auto min-[400px]:h-7 sm:h-10" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-sombre-transparent.png" alt="Rouge & Noir" width={1296} height={240} className="logo-sombre h-[22px] w-auto min-[400px]:h-7 sm:h-10" />
          </Link>
          <div className="col-start-3 row-span-2 row-start-1 flex min-w-0 flex-col items-end gap-1 justify-self-end sm:contents">
            <div className="flex items-center gap-2 sm:contents">
            {/* Ordinateur : thème, et la dernière synchro dessous */}
            {/* Interrupteur réduit et synchro sur deux lignes : la colonne reste étroite (place pour le compteur de Triskells) */}
            <div className="hidden sm:order-2 sm:mr-2 sm:flex sm:flex-col sm:items-center sm:justify-center sm:gap-0.5">
              <ThemeSwitch className="tsw-compact inline-flex" />
              <span className="text-center text-[9px] leading-tight text-neutral-500">
                Synchro :<br />
                <span className="whitespace-nowrap">{lastSync ? formatStamp(lastSync.finishedAt ?? lastSync.startedAt) : "jamais"}</span>
              </span>
            </div>
            {/* Ordinateur : menu en 5 blocs sur le tifo, même ordre que la barre du bas sur téléphone */}
            {user && (
              <DesktopNav user={{ id: user.id, pseudo: user.pseudo, avatarAt: user.avatarUpdatedAt?.getTime() ?? null }} rennesLogo={rennesLogo} />
            )}
            </div>
            {/* Mobile : interrupteur du thème en haut à droite (sur ordinateur, il est sur la ligne des boutons) */}
            <ThemeSwitch className="inline-flex sm:hidden" />
          </div>
        </div>
      </div>
      {user && (
        <BottomNav user={{ id: user.id, pseudo: user.pseudo, avatarAt: user.avatarUpdatedAt?.getTime() ?? null }} rennesLogo={rennesLogo} />
      )}
    </header>
  );
}
