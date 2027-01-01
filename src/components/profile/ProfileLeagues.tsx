"use client";

import { useState } from "react";
import type { RankPoint } from "@/lib/rank-history";
import { LeagueAvatar } from "@/components/LeagueAvatar";
import { RankSparkline } from "@/components/RankSparkline";

export interface ProfileLeagueRow {
  key: string;
  name: string;
  general: boolean;
  imageAt: number | null;
  rank: number | null;
  of: number;
  points: number;
  history: RankPoint[];
  leaderPoints: number;
  secondPoints: number | null;
  viewerPoints: number | null;
}

const ordinal = (n: number) => (n === 1 ? "1er" : `${n}e`);
const pts = (n: number) => `${n} pt${Math.abs(n) > 1 ? "s" : ""}`;

/** Écart de points avec le 1er de la ligue (ou avance sur le 2e quand le joueur est en tête) */
function LeaderGap({ r }: { r: ProfileLeagueRow }) {
  const gap = r.leaderPoints - r.points;
  const first = r.rank === 1 || (r.points === r.leaderPoints && r.points > 0);
  if (first) {
    const lead = r.secondPoints === null ? null : r.points - r.secondPoints;
    return (
      <Gap
        value={lead !== null && lead > 0 ? `+${pts(lead)}` : "En tête"}
        tone="text-green-700"
        label={lead !== null && lead > 0 ? `d’avance sur le 2e` : lead === 0 ? "à égalité avec le 2e" : "du classement"}
      />
    );
  }
  return <Gap value={`−${pts(gap)}`} tone="text-red-700" label="de retard sur le 1er" />;
}

function Gap({ value, label, tone }: { value: string; label: string; tone: string }) {
  return (
    <p className="flex flex-wrap items-baseline gap-x-2">
      <span className={`font-display text-3xl font-bold tabular-nums leading-none ${tone}`}>{value}</span>
      <span className="text-sm text-neutral-600">{label}</span>
    </p>
  );
}

/**
 * Tuile « Les classements » du profil : ligues du joueur (image, nom en entier, position juste à côté),
 * puis pour la ligue choisie l'évolution de sa position et ses écarts de points :
 * avec le 1er de la ligue, et au Général R&N avec le joueur qui regarde le profil.
 */
export function ProfileLeagues({ rows, self = false }: { rows: ProfileLeagueRow[]; self?: boolean }) {
  const [sel, setSel] = useState(rows[0]?.key);
  const current = rows.find((r) => r.key === sel) ?? rows[0];
  if (!current) return null;
  const viewerGap = current.general && !self && current.viewerPoints !== null ? current.points - current.viewerPoints : null;
  const label = "mb-2 text-[10px] font-bold uppercase tracking-[0.06em] text-neutral-500";
  return (
    <div className="card grid gap-5 lg:grid-cols-[auto_auto_minmax(0,1fr)] lg:items-center lg:gap-0">
      {/* Ligues : la position suit le nom (colonnes alignées d'une ligne à l'autre) */}
      <ul className="grid grid-cols-[auto_minmax(0,auto)_auto] gap-y-2 lg:pr-6">
        {rows.map((r) => {
          const on = r.key === current.key;
          return (
            <li key={r.key} className="col-span-3 grid grid-cols-subgrid">
              <button
                type="button"
                onClick={() => setSel(r.key)}
                aria-pressed={on}
                className={`col-span-3 grid grid-cols-subgrid items-center gap-x-3 rounded-xl border-2 p-2 text-left transition-colors ${
                  on ? "border-rouge" : "border-transparent hover:border-neutral-300"
                }`}
              >
                {r.general ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src="/icon-192.png" alt="" width={48} height={48} className="h-12 w-12 rounded-lg object-cover ring-1 ring-neutral-300" />
                ) : (
                  <LeagueAvatar leagueId={r.key} name={r.name} at={r.imageAt} size={48} />
                )}
                <span className="min-w-0 max-w-[15rem]">
                  <span className="block break-words font-display text-lg font-bold leading-tight">{r.name}</span>
                  <span className="block text-xs font-semibold text-green-700">{pts(r.points)}</span>
                </span>
                <span className="whitespace-nowrap pl-1">
                  {r.rank ? (
                    <>
                      <span className="font-display text-2xl font-bold">{ordinal(r.rank)}</span>
                      <span className="ml-1 text-sm text-neutral-500">sur {r.of}</span>
                    </>
                  ) : (
                    <span className="text-sm text-neutral-500">— sur {r.of}</span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {/* Évolution de la position, juste à côté des positions */}
      <div className="text-neutral-800 lg:border-l lg:border-neutral-200 lg:px-6">
        <p className={label}>Position · 5 derniers matchs</p>
        <RankSparkline points={current.history} />
      </div>

      {/* Écarts de points dans la ligue choisie */}
      <div className="space-y-3 border-t border-neutral-200 pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
        <p className={label}>Écart de points · {current.name}</p>
        <LeaderGap r={current} />
        {viewerGap !== null && (
          <Gap
            value={viewerGap === 0 ? "=" : `${viewerGap > 0 ? "+" : "−"}${pts(Math.abs(viewerGap))}`}
            tone={viewerGap > 0 ? "text-red-700" : viewerGap < 0 ? "text-green-700" : "text-neutral-700"}
            label={
              viewerGap === 0
                ? `à égalité avec toi`
                : viewerGap > 0
                  ? "d’avance sur toi"
                  : `de retard sur toi`
            }
          />
        )}
      </div>
    </div>
  );
}
