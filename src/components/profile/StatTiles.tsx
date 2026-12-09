import type { PlayerStats } from "@/lib/player-stats";

const fmtPct = (n: number) => `${n.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %`;

/**
 * Tuiles de statistiques (profil public et « Mon compte »).
 * 1. Matchs joués (12/15) avec les pronos manquants dessous — assiduité, sans pourcentage.
 * 2. Score exact, bon écart, bon résultat, buteur — nombre + % des matchs pronostiqués.
 * Téléphone : « Matchs joués » sur toute la largeur, puis deux tuiles par ligne ; ordinateur : 5 tuiles sur une ligne.
 */
export function StatTiles({ stats }: { stats: PlayerStats }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
      <div className="card col-span-2 flex flex-col items-center justify-center text-center lg:col-span-1">
        <p className="text-sm font-semibold text-neutral-500">Matchs joués</p>
        <p className="mt-1 font-display text-4xl font-bold leading-none tabular-nums">
          {stats.played}
          <span className="text-2xl text-neutral-500">/{stats.expected}</span>
        </p>
        <p className="mt-1 text-sm font-semibold text-neutral-500">
          Pronos manquants : <span className="tabular-nums">{stats.missing}</span>
        </p>
      </div>
      {stats.rates.map((s) => (
        <div key={s.label} className="card flex flex-col items-center justify-center text-center">
          <p className="text-sm font-semibold text-neutral-500">{s.label}</p>
          <p className="mt-1 font-display text-4xl font-bold leading-none tabular-nums">{s.value}</p>
          <p className="mt-1 text-sm font-semibold tabular-nums text-neutral-500">{fmtPct(s.percent)}</p>
        </div>
      ))}
    </div>
  );
}
