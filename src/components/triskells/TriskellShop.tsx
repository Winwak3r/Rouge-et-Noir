import { prisma } from "@/lib/db";
import { BONUS_INFO, BONUS_KINDS } from "@/lib/scoring/bonus";
import { tk, nextDrawYear } from "@/lib/triskell-rules";
import { SHOP, SHOP_SECTIONS, type ShopItem } from "@/lib/triskell-shop";
import { TriskellIcon } from "@/components/TriskellIcon";
import { BuyForm } from "./BuyForm";
import { UseWallpaperButton } from "./WallpaperPicker";

const GIFTS = new Set(SHOP.filter((i) => i.kind === "gift").map((i) => i.id));

/** La Boutique : bonus, tirage de Noël, cadeaux (stock par saison) et personnalisation (bientôt). */
export async function TriskellShop({ userId, balance }: { userId: string; balance: number }) {
  const drawYear = nextDrawYear(new Date());
  const season = await prisma.season.findFirst({ where: { isCurrent: true }, select: { label: true } });
  if (!season) return <p className="card text-sm text-neutral-600">La boutique ouvre avec la saison.</p>;
  const [mine, taken, myTicket, draw, memberships, contact, ownedAll] = await Promise.all([
    prisma.triskellPurchase.findMany({
      where: { userId, season: season.label, status: { not: "CANCELLED" } },
      select: { item: true, label: true, status: true },
    }),
    prisma.triskellPurchase.groupBy({
      by: ["item"],
      where: { season: season.label, status: { not: "CANCELLED" }, item: { in: [...GIFTS] } },
      _count: { _all: true },
    }),
    prisma.triskellPurchase.count({ where: { userId, item: "tirage-noel", drawYear, status: { not: "CANCELLED" } } }),
    prisma.appSetting.findUnique({ where: { key: `triskell:draw:${drawYear}` } }),
    prisma.leagueMember.findMany({
      where: { userId, isActive: true },
      orderBy: { joinedAt: "asc" },
      select: { league: { select: { id: true, name: true } } },
    }),
    prisma.user.findUnique({ where: { id: userId }, select: { firstName: true, lastName: true, phone: true, postalAddress: true, wallpaper: true } }),
    // Achats définitifs (fonds d'écran), toutes saisons confondues
    prisma.triskellPurchase.findMany({ where: { userId, status: { not: "CANCELLED" } }, select: { item: true } }),
  ]);
  const ownedItems = new Set(ownedAll.map((p) => p.item));
  // Lieu d'envoi pré-rempli avec les coordonnées de « Mon compte »
  const defaultDetails = contact
    ? [[contact.firstName, contact.lastName].filter(Boolean).join(" "), contact.postalAddress, contact.phone].filter(Boolean).join("\n")
    : "";
  const takenBy = new Map(taken.map((t) => [t.item, t._count._all]));
  const myGift = mine.find((p) => GIFTS.has(p.item));
  const leagues = memberships.map((m) => m.league);
  const treasures = BONUS_KINDS.map((k) => ({ kind: k, name: BONUS_INFO[k].name }));

  /** Ce qui empêche l'achat (null : achat possible) */
  const blocker = (item: ShopItem): string | null => {
    if (!item.available) return "Bientôt disponible";
    if (item.kind === "bonus" && leagues.length === 0) return "Rejoins d’abord une ligue";
    if (item.perSeason && mine.filter((p) => p.item === item.id).length >= item.perSeason) return "Déjà pris cette saison";
    if (item.kind === "draw") {
      if (draw) return `Le tirage de Noël ${drawYear} a eu lieu`;
      if (myTicket > 0) return `✓ Tu participes au tirage de Noël ${drawYear}`;
    }
    if (item.kind === "gift") {
      if (myGift) return myGift.item === item.id ? (myGift.status === "PENDING" ? "✓ Commandé : en préparation" : "✓ Ton cadeau de la saison") : "Un seul cadeau par saison";
      if (item.stock !== undefined && (takenBy.get(item.id) ?? 0) >= item.stock) return "Épuisé pour la saison";
    }
    return null;
  };

  return (
    <div className="space-y-8">
      {SHOP_SECTIONS.map((sec) => (
        <section key={sec.kind} aria-label={sec.title} className="space-y-3">
          <div>
            <h3 className="font-display text-xl font-bold uppercase tracking-wide text-rouge">{sec.title}</h3>
            <p className="text-sm text-neutral-600">
              {sec.kind === "draw" ? `Tirage au sort vers le 21 décembre ${drawYear}. ${sec.intro}` : sec.intro}
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {SHOP.filter((i) => i.kind === sec.kind).map((item) => {
              const block = blocker(item);
              const missing = item.cost - balance;
              const left = item.stock !== undefined ? item.stock - (takenBy.get(item.id) ?? 0) : null;
              return (
                <article key={item.id} className={`card flex flex-col gap-3 !p-4 ${item.available ? "" : "opacity-60"}`}>
                  {item.wallpaper ? (
                    // Fond d'écran : aperçu du motif (moitié thème clair, moitié thème sombre) à la place de l'icône
                    <>
                      <div aria-hidden className={`wp-swatch wp-swatch-${item.wallpaper}`}>
                        <span />
                        <span />
                      </div>
                      <div>
                        <h4 className="font-display text-lg font-bold uppercase leading-tight">{item.name.replace(/^Fond d’écran « (.*) »$/, "$1")}</h4>
                        <p className="mt-1 inline-flex items-center gap-1 text-sm font-bold tabular-nums">
                          <TriskellIcon size={18} />
                          {tk(item.cost)}
                        </p>
                      </div>
                    </>
                  ) : (
                    <div className="flex items-start gap-3">
                      <span aria-hidden className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-neutral-100 text-3xl">
                        {item.emoji}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h4 className="font-display text-lg font-bold uppercase leading-tight">{item.name}</h4>
                        <p className="mt-1 inline-flex items-center gap-1 text-sm font-bold tabular-nums">
                          <TriskellIcon size={18} />
                          {tk(item.cost)}
                        </p>
                      </div>
                    </div>
                  )}
                  <p className="flex-1 text-sm text-neutral-600">{item.description}</p>
                  {left !== null && item.available && (
                    <p className="text-xs font-semibold text-neutral-500">
                      Stock de la saison : {Math.max(0, left)}/{item.stock}
                    </p>
                  )}
                  {item.wallpaper && ownedItems.has(item.id) ? (
                    <UseWallpaperButton wallpaper={item.wallpaper} active={contact?.wallpaper === item.wallpaper} />
                  ) : block ? (
                    <p className={`rounded-lg px-3 py-2 text-center text-sm font-semibold ${block.startsWith("✓") ? "bg-green-100 text-green-800" : "bg-neutral-100 text-neutral-600"}`}>
                      {block}
                    </p>
                  ) : missing > 0 ? (
                    <div className="space-y-1.5">
                      <div className="h-2 overflow-hidden rounded-full bg-neutral-200" aria-hidden>
                        <div className="h-full rounded-full bg-rouge" style={{ width: `${Math.max(2, Math.round((balance / item.cost) * 100))}%` }} />
                      </div>
                      <p className="text-center text-sm text-neutral-600">
                        Encore <strong>{tk(missing)}</strong>
                      </p>
                    </div>
                  ) : (
                    <BuyForm
                      itemId={item.id}
                      itemName={item.name}
                      cost={tk(item.cost)}
                      kind={item.kind}
                      leagues={item.kind === "bonus" ? leagues : undefined}
                      treasures={item.kind === "bonus" ? treasures : undefined}
                      defaultDetails={item.kind === "gift" ? defaultDetails : undefined}
                    />
                  )}
                </article>
              );
            })}
          </div>
        </section>
      ))}
      <p className="text-xs text-neutral-500">
        Les Triskells se gagnent uniquement en jouant : ils ne s’achètent pas et n’ont aucune valeur en argent. Prix, stocks et
        lots peuvent évoluer d’une saison à l’autre.
      </p>
    </div>
  );
}
