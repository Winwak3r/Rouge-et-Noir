import type { Metadata } from "next";
import { getActiveRules } from "@/lib/scoring/active-rules";
import { BonusIcon } from "@/components/BonusIcon";
import { BONUS_INFO, BONUS_KINDS, normalizeQuotas } from "@/lib/scoring/bonus";
import { oddsToBonus } from "@/lib/scoring/engine";
import { PageTitle } from "@/components/PageTitle";
import { EditableTile } from "@/components/EditableTile";

export const metadata: Metadata = { title: "Règles du jeu" };
export const dynamic = "force-dynamic";

const pts = (n: number) => `${n > 0 ? "+" : ""}${n} point${Math.abs(n) > 1 ? "s" : ""}`;

export default async function RulesPage() {
  const r = await getActiveRules();
  const rows = [
    ["row_exact", r.points.exact],
    ["row_goaldiff", r.points.goalDiff],
    ["row_outcome", r.points.outcome],
    ["row_wrong", r.points.wrong],
    ["row_missing", r.points.missing],
  ] as const;
  const quotas = normalizeQuotas(r.bonusQuotas);
  const div = r.scorerBonus.oddsDivisor;
  const H = "font-display text-xl font-bold uppercase tracking-wide";
  const bonusField = { MENHIRS: "menhirs", CREPE_FLAMBEE: "crepe", BIGOUDEN: "bigouden" } as const;

  return (
    <div className="space-y-6">
      <PageTitle className="font-display text-4xl font-bold uppercase tracking-wide text-rouge sm:text-5xl">Règles du jeu</PageTitle>

      <EditableTile
        id="regles.score"
        vars={{
          exact: r.points.exact,
          base_ko: r.knockoutScoreBasis === "AFTER_EXTRA_TIME" ? "après prolongation" : "à la fin du temps réglementaire",
        }}
      >
        {(t) => (
          <>
            <h2 className={H}>{t.inline("title")}</h2>
            {t.rich("intro")}
            <table className="w-full text-sm">
              <tbody className="divide-y divide-neutral-100">
                {rows.map(([f, n]) => (
                  <tr key={f}>
                    <td className="py-2">{t.inline(f)}</td>
                    <td className="py-2 text-right font-semibold">{pts(n)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {t.rich("knockout", "text-sm text-neutral-600")}
          </>
        )}
      </EditableTile>

      <EditableTile
        id="regles.buteur"
        vars={{
          diviseur: div,
          min: pts(r.scorerBonus.minBonus),
          max: pts(r.scorerBonus.maxBonus),
          ex1: (4.6 / div).toLocaleString("fr-FR"),
          ex1_bonus: oddsToBonus(4.6, r),
          ex2: (5.76 / div).toLocaleString("fr-FR"),
          ex2_bonus: oddsToBonus(5.76, r),
          sans_cote:
            r.scorerFallback.mode === "FIXED"
              ? `Joueur sans cote disponible : ${pts(r.scorerFallback.fixedBonus)} s’il marque.`
              : "Joueur sans cote disponible : pas de bonus.",
          aucun_pts: pts(r.noScorerBonus),
        }}
      >
        {(t) => (
          <>
            <h2 className={H}>{t.inline("title")}</h2>
            {t.rich("body")}
            {t.rich("examples", "text-sm text-neutral-600")}
            {r.noScorerBonus > 0 && t.rich("no_scorer")}
          </>
        )}
      </EditableTile>

      <EditableTile id="regles.classement">
        {(t) => (
          <>
            <h2 className={H}>{t.inline("title")}</h2>
            {t.rich("body")}
          </>
        )}
      </EditableTile>

      <EditableTile id="regles.tresors">
        {(t) => (
          <>
            <h2 className={H}>{t.inline("title")}</h2>
            {t.rich("intro")}
            <ul className="space-y-3">
              {BONUS_KINDS.map((k) => (
                <li key={k} className="flex items-start gap-3">
                  <BonusIcon kind={k} size={44} />
                  <span className="text-sm text-neutral-700">
                    <strong className="text-noir">{BONUS_INFO[k].name}</strong> ({quotas[k]} par saison et par ligue) : {t.inline(bonusField[k])}
                    <span className="block italic text-neutral-500">« {BONUS_INFO[k].tagline} »</span>
                  </span>
                </li>
              ))}
            </ul>
            {t.rich("rules", "text-sm text-neutral-700", "list-disc space-y-1 pl-5")}
          </>
        )}
      </EditableTile>

      <EditableTile id="regles.ligues">
        {(t) => (
          <>
            <h2 className={H}>{t.inline("title")}</h2>
            {t.rich("body")}
          </>
        )}
      </EditableTile>

      <EditableTile id="regles.verrouillage">
        {(t) => (
          <>
            <h2 className={H}>{t.inline("title")}</h2>
            {t.rich("body")}
          </>
        )}
      </EditableTile>
    </div>
  );
}
