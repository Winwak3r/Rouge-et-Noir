import { formatShortNumeric } from "@/lib/dates";
import { tk, type TkEntry } from "@/lib/triskell-rules";

/** Historique des Triskells, saison par saison, du plus récent au plus ancien. */
export function TriskellHistory({ entries, empty }: { entries: TkEntry[]; empty?: string }) {
  if (entries.length === 0) {
    return <p className="card text-sm text-neutral-600">{empty ?? "Aucun Triskell pour l’instant : ils arrivent avec le premier match pronostiqué."}</p>;
  }
  // Saisons dans l'ordre inverse (la plus récente en premier)
  const groups: { season: string; rows: TkEntry[] }[] = [];
  for (const e of [...entries].reverse()) {
    const season = e.seasonLabel ?? "Hors saison";
    const g = groups.find((x) => x.season === season);
    if (g) g.rows.push(e);
    else groups.push({ season, rows: [e] });
  }
  return (
    <div className="space-y-5">
      {groups.map((g) => {
        const won = g.rows.reduce((n, e) => n + (e.amount > 0 && e.kind !== "refund" ? e.amount : 0), 0);
        return (
          <section key={g.season} aria-label={`Saison ${g.season}`} className="space-y-2">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="font-display text-lg font-bold uppercase tracking-wide">Saison {g.season}</h3>
              <p className="text-sm text-neutral-600">
                <strong className="text-green-700">+{tk(won)}</strong> gagnés
              </p>
            </div>
            <ul className="divide-y divide-neutral-200 overflow-hidden rounded-xl border border-neutral-200 bg-surface">
              {g.rows.map((e, i) => (
                <li key={i} className="grid grid-cols-[3.75rem_minmax(0,1fr)_auto] items-center gap-3 px-3 py-2.5 text-sm">
                  <span className="text-xs tabular-nums text-neutral-500">{formatShortNumeric(e.at)}</span>
                  <span className="min-w-0">
                    <span className={`block ${e.kind === "purchase" || e.kind === "refund" ? "line-clamp-2" : "truncate"} ${e.kind === "match" ? "" : "font-semibold"}`}>
                      {e.title}
                    </span>
                    {(e.detail || e.capped) && (
                      <span className="block truncate text-xs text-neutral-500">
                        {e.kind === "refund" && (
                          <span className="mr-1.5 rounded-full bg-green-100 px-1.5 text-[10px] font-bold uppercase text-green-800">Remboursé</span>
                        )}
                        {e.pending && <span className="mr-1.5 rounded-full bg-amber-100 px-1.5 text-[10px] font-bold uppercase text-amber-800">En cours</span>}
                        {e.detail}
                        {e.capped && " · plafond de 5 000 atteint"}
                      </span>
                    )}
                  </span>
                  <span className="text-right">
                    <span className={`block font-bold tabular-nums ${e.amount < 0 ? "text-rouge" : "text-green-700"}`}>
                      {e.amount < 0 ? "−" : "+"}
                      {tk(Math.abs(e.amount))}
                    </span>
                    <span className="block text-[11px] tabular-nums text-neutral-400">solde {tk(e.balance)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
