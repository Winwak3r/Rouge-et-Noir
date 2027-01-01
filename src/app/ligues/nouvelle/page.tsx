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

export const metadata: Metadata = { title: "Créer / Rejoindre une ligue" };

const H = "font-display text-lg font-bold uppercase tracking-wide text-rouge";

/** Créer une ligue, ou en rejoindre une avec son code (3 ligues au maximum). */
export default async function NewLeaguePage() {
  const user = await requireUser();
  const [leagues, logos, matches] = await Promise.all([myLeagues(user.id), getLeagueLogos(), upcomingSeasonMatches().catch(() => [])]);
  const canAdd = canJoinAnother(leagues.length);

  // 3 ligues atteintes : la liste des ligues, avec le classement du joueur, pour se désinscrire de l'une d'elles
  const rows: UnsubscribeRow[] = canAdd ? [] : await unsubscribeRows(user.id);

  return (
    <div className="space-y-6">
      <PageTitle className="font-display text-4xl font-bold uppercase tracking-wide text-rouge sm:text-5xl">Créer / Rejoindre</PageTitle>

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
          <EditableTile id="ligues.rejoindre" className="card space-y-2">
            {(t) => (
              <>
                <h2 className={H}>{t.inline("title")}</h2>
                {t.rich("body", "text-sm text-neutral-600")}
                <JoinLeagueForm />
              </>
            )}
          </EditableTile>
          <EditableTile id="ligues.creer" htmlId="creer" className="card space-y-2">
            {(t) => (
              <>
                <h2 className={H}>{t.inline("title")}</h2>
                {t.rich("body", "text-sm text-neutral-600")}
                <CreateLeagueForm logos={logos} withRewards matches={matches} />
              </>
            )}
          </EditableTile>
        </div>
      )}
    </div>
  );
}
