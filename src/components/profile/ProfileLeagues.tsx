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
  /** Points du joueur qui regarde le profil, seulement s'il fait partie de cette ligue */
  viewerPoints: number | null;
}

const ordinal = (n: number) => (n === 1 ? "1er" : `${n}e`);
const pts = (n: number) => `${n} pt${Math.abs(n) > 1 ? "s" : ""}`;

function Gap({ value, label, tone }: { value: string; label: string; tone: string }) {
  return (
    <p className="flex flex-wrap items-baseline gap-x-2">
      <span className={`font-display text-2xl font-bold tabular-nums leading-none sm:text-3xl ${tone}`}>{value}</span>
      <span className="text-sm text-neutral-600">{label}</span>
    </p>
  );
}

/** 1er : avance sur le 2e ; sinon : retard sur le 1er */
function LeaderGap({ r }: { r: ProfileLeagueRow }) {
  const first = r.rank === 1 || (r.points === r.leaderPoints && r.points > 0);
  if (first) {
    if (r.secondPoints === null) return <Gap value="Seul" tone="text-green-700" label="dans la ligue" />;
    const lead = r.points - r.secondPoints;
    if (lead <= 0) return <Gap value="=" tone="text-neutral-800" label="à égalité avec le 2e" />;
    return <Gap value={pts(lead)} tone="text-green-700" label="d’avance sur le 2e" />;
  }
  return <Gap value={pts(r.leaderPoints - r.points)} tone="text-red-700" label="de retard sur le 1er" />;
}

/** Écart avec le joueur qui regarde : vert si le joueur du profil a de l’avance, rouge s’il a du retard, gris foncé à égalité */
function ViewerGap({ r }: { r: ProfileLeagueRow }) {
  if (r.viewerPoints === null) return null;
  const d = r.points - r.viewerPoints;
  if (d === 0) return <Gap value="=" tone="text-neutral-800" label="à égalité avec toi" />;
  return d > 0 ? <Gap value={pts(d)} tone="text-green-700" label="d’avance sur toi" /> : <Gap value={pts(-d)} tone="text-red-700" label="de retard sur toi" />;
}

/**
 * Tuile « Les classements » du profil : une ligne par ligue du joueur, avec sa position, l'évolution sur les
 * 5 derniers matchs et les écarts de points :
 *  - 1er de la ligue : avance sur le 2e ; autre position : retard sur le 1er ;
 *  - si le joueur qui regarde fait partie de la même ligue : en plus, l'écart avec lui.
 */
export function ProfileLeagues({ rows, self = false }: { rows: ProfileLeagueRow[]; self?: boolean }) {
  if (!rows.length) return null;
  const label = "mb-1.5 text-[10px] font-bold uppercase tracking-[0.06em] text-neutral-500";
  return (
    <div className="card space-y-3">
      {rows.map((r) => (
        <div
          key={r.key}
          className={`grid gap-4 rounded-xl border-2 p-3 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-6 ${
            r.general ? "border-rouge" : "border-neutral-200"
          }`}
        >
          {/* Ligue, points et position */}
          <div className="flex items-center gap-3">
            {r.general ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src="/icon-192.png" alt="" width={48} height={48} className="h-12 w-12 shrink-0 rounded-lg object-cover ring-1 ring-neutral-300" />
            ) : (
              <LeagueAvatar leagueId={r.key} name={r.name} at={r.imageAt} size={48} />
            )}
            <span className="min-w-0 flex-1">
              <span className="block break-words font-display text-lg font-bold leading-tight">{r.name}</span>
              <span className="block text-xs font-semibold text-green-700">{pts(r.points)}</span>
            </span>
            <span className="shrink-0 whitespace-nowrap pl-1">
              {r.rank ? (
                <>
                  <span className="font-display text-2xl font-bold sm:text-3xl">{ordinal(r.rank)}</span>
                  <span className="ml-1 text-sm text-neutral-500">sur {r.of}</span>
                </>
              ) : (
                <span className="text-sm text-neutral-500">— sur {r.of}</span>
              )}
            </span>
          </div>

          {/* Évolution de la position */}
          <div className="text-neutral-800">
            <p className={label}>Position · 5 derniers matchs</p>
            <RankSparkline points={r.history} />
          </div>

          {/* Écarts de points */}
          <div className="space-y-2 border-t border-neutral-200 pt-3 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            <p className={label}>Écart de points</p>
            <LeaderGap r={r} />
            {!self && <ViewerGap r={r} />}
          </div>
        </div>
      ))}
    </div>
  );
}
