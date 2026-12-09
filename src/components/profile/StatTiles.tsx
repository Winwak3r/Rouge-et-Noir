import type { PlayerStat } from "@/lib/player-stats";

/**
 * Tuiles de statistiques (profil public et « Mon profil »).
 * Téléphone : Score exact sur toute la largeur, puis deux tuiles par ligne ; ordinateur : 5 tuiles sur une ligne.
 * Chaque tuile : le libellé, le nombre centré, puis le pourcentage en dessous.
 */
export function StatTiles({ stats }: { stats: PlayerStat[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
      {stats.map((s, i) => (
        <div key={s.label} className={`card flex flex-col items-center justify-center text-center ${i === 0 ? "col-span-2 lg:col-span-1" : ""}`}>
          <p className="text-sm font-semibold text-neutral-500">{s.label}</p>
          <p className="mt-1 font-display text-4xl font-bold leading-none tabular-nums">{s.value}</p>
          <p className="mt-1 text-sm font-semibold tabular-nums text-neutral-500">{s.percent === null ? "—" : `${s.percent} %`}</p>
        </div>
      ))}
    </div>
  );
}
