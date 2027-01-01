import type { LeagueRewards } from "@/lib/leagues";
import { RewardPhotoButton } from "./RewardPhoto";
import { rewardImageSrc } from "@/lib/reward-image";

const MEDAL: Record<number, string> = { 1: "#C9A24A", 2: "#B6BCC4", 3: "#A86B45" };
export const rewardPlace = (rank: number) => (rank === 0 ? "Dernier" : rank === 1 ? "1er" : `${rank}e`);

/** « Les récompenses de la ligue » en lecture : seules les places récompensées sont listées. */
export function RewardsList({ rewards, leagueId }: { rewards: LeagueRewards; leagueId?: string }) {
  const rows = [...rewards.ranks.map((text, i) => ({ rank: i + 1, text })), { rank: 0, text: rewards.last }].filter((r) => r.text);
  // Icône « image » à droite de chaque récompense qui a une photo
  const photo = (rank: number, text: string) => {
    const slot = rank === 0 ? "last" : String(rank);
    const at = rewards.images?.[slot];
    return leagueId && at ? <RewardPhotoButton src={rewardImageSrc(leagueId, slot, at)} title={text} /> : null;
  };
  const moved = rewards.settled?.rank;
  return (
    <div className="space-y-2">
    <ul className="space-y-1.5">
      {rows.map(({ rank, text }) => {
        const medal = MEDAL[rank];
        return (
          <li key={rank} className="flex items-center gap-2 text-sm">
            <span
              className={`grid h-7 min-w-[3.25rem] shrink-0 place-items-center rounded-md px-1.5 font-display text-sm font-bold uppercase leading-none ${
                rank === 0 ? "bg-rouge text-white" : medal ? "text-white" : "bg-neutral-100 text-neutral-700"
              }`}
              style={medal ? { backgroundColor: medal } : undefined}
            >
              {rewardPlace(rank)}
            </span>
            <span className="min-w-0 flex-1">{text}</span>
            {photo(rank, text)}
          </li>
        );
      })}
    </ul>
    {moved && (
      <p className="rounded-lg bg-rouge px-3 py-2 text-xs font-medium leading-snug text-white">
        Ligue de {rewards.settled!.players} joueurs au verrouillage des récompenses : le gage du dernier est devenu la récompense du {rewardPlace(moved)}.
      </p>
    )}
    </div>
  );
}
