import { BonusIcon } from "@/components/BonusIcon";
import { LeagueAvatar } from "@/components/LeagueAvatar";
import { prisma } from "@/lib/db";
import { bonusQuotas, bonusStock } from "@/lib/bonus-data";
import { BONUS_INFO, BONUS_KINDS } from "@/lib/scoring/bonus";

/**
 * « Les Trésors du Terroir » d'un joueur : pour chaque trésor, ce qu'il lui reste dans CHACUNE de ses ligues
 * (saison en cours). Mêmes données et mêmes règles que Mes Ligues (stock par ligue) : profil public et « Mon compte ».
 */
export async function PlayerTreasures({ userId }: { userId: string }) {
  const [memberships, season, quotas] = await Promise.all([
    prisma.leagueMember.findMany({
      where: { userId, isActive: true },
      orderBy: { joinedAt: "asc" },
      select: { league: { select: { id: true, name: true, imageUpdatedAt: true } } },
    }),
    prisma.season.findFirst({ where: { isCurrent: true }, select: { id: true } }),
    bonusQuotas(),
  ]);
  if (!season || memberships.length === 0) return null;
  const stocks = await Promise.all(memberships.map(async (m) => ({ league: m.league, stock: await bonusStock(userId, m.league.id, season.id) })));

  return (
    <section aria-label="Les Trésors du Terroir" className="space-y-3">
      <h2 className="font-display text-xl font-bold uppercase tracking-wide text-rouge">Les Trésors du Terroir</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        {BONUS_KINDS.map((k) => (
          <div key={k} className="card space-y-3">
            <div className="flex items-center gap-3">
              <BonusIcon kind={k} size={48} />
              <p className="font-display text-lg font-bold uppercase leading-tight">{BONUS_INFO[k].name}</p>
            </div>
            <ul className="space-y-1.5">
              {stocks.map(({ league, stock }) => {
                const left = stock[k];
                const total = Math.max(quotas[k], left);
                return (
                  <li key={league.id} className="grid grid-cols-[auto_minmax(0,1fr)_6.75rem] items-center gap-2 text-sm">
                    <LeagueAvatar leagueId={league.id} name={league.name} at={league.imageUpdatedAt?.getTime() ?? null} size={24} />
                    <span className="min-w-0 flex-1 truncate">{league.name}</span>
                    {/* Colonne de largeur fixe : « 1/2 restant » et « 2/2 restants » commencent au même endroit */}
                    <span className={`whitespace-nowrap text-left font-semibold tabular-nums ${left > 0 ? "" : "text-neutral-400"}`}>
                      {left}/{total} restant{left > 1 ? "s" : ""}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
