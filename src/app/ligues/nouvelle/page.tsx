import { EditableTile } from "@/components/EditableTile";
import type { Metadata } from "next";
import { CreateLeagueForm, JoinLeagueForm } from "@/components/LeagueForms";
import { PageTitle } from "@/components/PageTitle";
import { requireUser } from "@/lib/auth/session";
import { getLeagueLogos } from "@/lib/league-logos";
import { MAX_LEAGUES, canJoinAnother } from "@/lib/league-rules";
import { myLeagues } from "@/lib/leagues";
import { LeagueUnsubscribeList, type UnsubscribeRow } from "@/components/LeagueUnsubscribeList";
import { unsubscribeRows } from "@/lib/league-unsubscribe";
import { upcomingSeasonMatches } from "@/lib/league-duration";
import Link from "next/link";

export const metadata: Metadata = { title: "Créer / Rejoindre une ligue" };

const H = "font-display text-lg font-bold uppercase tracking-wide text-rouge";

/** Créer une ligue, ou en rejoindre une avec son code (3 ligues au maximum). */
export default async function NewLeaguePage({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const { mode: m } = await searchParams;
  const mode = m === "creer" || m === "rejoindre" ? m : null;
  const user = await requireUser();
  const [leagues, logos, matches] = await Promise.all([myLeagues(user.id), getLeagueLogos(), upcomingSeasonMatches().catch(() => [])]);
  const canAdd = canJoinAnother(leagues.length);

  // 3 ligues atteintes : la liste des ligues, avec le classement du joueur, pour se désinscrire de l'une d'elles
  const rows: UnsubscribeRow[] = canAdd ? [] : await unsubscribeRows(user.id);

  return (
    <div className="space-y-6">
      <PageTitle backHref="/ligues" className="font-display text-4xl font-bold uppercase tracking-wide text-rouge sm:text-5xl">Créer / Rejoindre</PageTitle>

      {/* Avertissement : 3 ligues au maximum */}
      <p
        className={`flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
          canAdd ? "border-neutral-200 bg-[var(--color-surface)] text-neutral-700" : "warn-box"
        }`}
      >
        <span className={`rounded-full px-2.5 py-0.5 text-sm font-bold tabular-nums ${canAdd ? "bg-neutral-100 text-neutral-700" : "bg-rouge text-white"}`}>
          {leagues.length}/{MAX_LEAGUES}
        </span>
        {canAdd ? (
          <span>
            Tu peux participer à <strong>{MAX_LEAGUES} ligues au maximum</strong>, créées ou rejointes : il t’en reste{" "}
            {MAX_LEAGUES - leagues.length}.
          </span>
        ) : (
          <span>
            Tu participes déjà à <strong>{MAX_LEAGUES} ligues</strong>, le maximum : quittes-en une pour en rejoindre ou en créer une
            autre.
          </span>
        )}
      </p>

      {!canAdd && rows.length > 0 && (
        <section aria-label="Mes ligues" className="space-y-3">
          <h2 className={H}>Mes ligues</h2>
          <LeagueUnsubscribeList rows={rows} />
        </section>
      )}

      {canAdd && (
        <div className="space-y-4">
          {/* Deux grands boutons : créer (vert) ou rejoindre (rouge) ; le choix ouvre le menu correspondant */}
          <div className="grid grid-cols-2 gap-3" role="tablist" aria-label="Créer ou rejoindre une ligue">
            <ModeButton href="/ligues/nouvelle?mode=creer" on={mode === "creer"} tone="green" title="Créer une ligue" text="Ta ligue, tes compétitions, tes récompenses" kind="creer" />
            <ModeButton href="/ligues/nouvelle?mode=rejoindre" on={mode === "rejoindre"} tone="red" title="Rejoindre une ligue" text="Avec un code ou un QR code d’invitation" kind="rejoindre" />
          </div>
          {!mode && <p className="text-center text-sm text-neutral-600">Choisis : lancer ta propre ligue, ou rejoindre celle de tes potes.</p>}
          {mode === "rejoindre" && (
            <EditableTile id="ligues.rejoindre" className="card page-enter space-y-2 border-t-4 border-t-[#1D4ED8] sm:border-t-rouge">
              {(t) => (
                <>
                  <h2 className={H}>{t.inline("title")}</h2>
                  {t.rich("body", "text-sm text-neutral-600")}
                  <JoinLeagueForm />
                </>
              )}
            </EditableTile>
          )}
          {mode === "creer" && (
            <EditableTile id="ligues.creer" htmlId="creer" className="card page-enter space-y-2 border-t-4 border-t-green-600">
              {(t) => (
                <>
                  <h2 className={H}>{t.inline("title")}</h2>
                  {t.rich("body", "text-sm text-neutral-600")}
                  <CreateLeagueForm logos={logos} withRewards matches={matches} />
                </>
              )}
            </EditableTile>
          )}
        </div>
      )}
    </div>
  );
}

/** Grand bouton du choix : vert pour créer, rouge pour rejoindre ; plein quand il est choisi */
function ModeButton(props: { href: string; on: boolean; tone: "green" | "red"; title: string; text: string; kind: "creer" | "rejoindre" }) {
  // Rejoindre : bleu sur téléphone, rouge sur ordinateur
  const full =
    props.tone === "green"
      ? "bg-green-600 border-green-600 text-white"
      : "bg-[#1D4ED8] border-[#1D4ED8] sm:bg-rouge sm:border-rouge text-white";
  const idle =
    props.tone === "green"
      ? "border-green-600 text-green-700 hover:bg-green-600/10"
      : "border-[#1D4ED8] text-[#1D4ED8] hover:bg-[#1D4ED8]/10 sm:border-rouge sm:text-rouge sm:hover:bg-rouge/10";
  return (
    <Link
      href={props.href}
      role="tab"
      aria-selected={props.on}
      scroll={false}
      className={`flex items-center gap-3 rounded-2xl border-2 p-3 transition-colors sm:gap-4 sm:p-4 ${props.on ? `${full} shadow-lg` : `bg-[var(--color-surface)] ${idle}`}`}
    >
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl sm:h-12 sm:w-12 ${props.on ? "bg-white/20" : props.tone === "green" ? "bg-green-600 text-white" : "bg-[#1D4ED8] text-white sm:bg-rouge"}`}>
        <svg aria-hidden viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          {props.kind === "creer" ? (
            <path d="M12 5v14M5 12h14" />
          ) : (
            <>
              <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3" />
              <rect x="8" y="8" width="3" height="3" />
              <rect x="13" y="8" width="3" height="3" />
              <rect x="8" y="13" width="3" height="3" />
              <path d="M13 13h3v3" />
            </>
          )}
        </svg>
      </span>
      <span className="min-w-0">
        <span className="block font-display text-lg font-bold uppercase leading-tight tracking-wide sm:text-xl">{props.title}</span>
        <span className={`hidden text-xs sm:block ${props.on ? "text-white/85" : "text-neutral-600"}`}>{props.text}</span>
      </span>
    </Link>
  );
}
