import { prisma } from "@/lib/db";
import { BONUS_INFO, BONUS_KINDS } from "@/lib/scoring/bonus";
import { tk, nextDrawYear } from "@/lib/triskell-rules";
import { SHOP, SHOP_SECTIONS, SIZED_ITEMS, JERSEY_SIZES, themeName, type ShopItem } from "@/lib/triskell-shop";
import { shopCatalog } from "@/lib/shop-catalog";
import { TriskellIcon } from "@/components/TriskellIcon";
import { BuyForm } from "./BuyForm";
import { GiftOrder } from "./GiftOrder";
import { UseWallpaperButton } from "./WallpaperPicker";
import { ShopNav } from "./ShopNav";
import { AnimatedSwatch } from "@/components/AnimatedWallpaper";
import { isAnimatedWallpaper, isVideoWallpaper } from "@/lib/animated-wallpapers";
import { VideoSwatch } from "@/components/VideoWallpaper";
import { clubCrest } from "@/lib/club-crest";
import { ThemePreviewHost, TryThemeButton } from "./ThemePreview";

const GIFTS = new Set(SHOP.filter((i) => i.kind === "gift").map((i) => i.id));

/** La Boutique : bonus, tirage de Noël, cadeaux (stock par saison) et personnalisation (bientôt). */
export async function TriskellShop({ userId, balance }: { userId: string; balance: number }) {
  const drawYear = nextDrawYear(new Date());
  const catalog = await shopCatalog(); // prix, noms, stocks réglés dans Administration › Boutique
  // Flocage du maillot : joueurs de l'effectif actuel
  const squad = await prisma.player
    .findMany({ where: { isActive: true, season: { isCurrent: true } }, select: { id: true, name: true, shirtNumber: true }, orderBy: [{ shirtNumber: "asc" }, { name: "asc" }] })
    .then((ps) => ps.map((p) => ({ id: p.id, name: p.name, number: p.shirtNumber })))
    .catch(() => []);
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
    // Achats définitifs (thèmes), toutes saisons confondues
    prisma.triskellPurchase.findMany({ where: { userId, status: { not: "CANCELLED" } }, select: { item: true } }),
  ]);
  const ownedItems = new Set(ownedAll.map((p) => p.item));
  const crest = await clubCrest();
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

  /** Bas de carte : bouton d'achat, progression ou raison du blocage */
  const action = (item: ShopItem) => {
    const block = blocker(item);
    const missing = item.cost - balance;
    if (item.wallpaper && ownedItems.has(item.id)) {
      return <UseWallpaperButton wallpaper={item.wallpaper} active={contact?.wallpaper === item.wallpaper} />;
    }
    if (block) {
      return (
        <p className={`rounded-lg px-3 py-2 text-center text-sm font-semibold ${block.startsWith("✓") ? "bg-green-100 text-green-800" : "bg-neutral-100 text-neutral-600"}`}>
          {block}
        </p>
      );
    }
    if (missing > 0) {
      return (
        <div className="space-y-1.5">
          <div className="h-2 overflow-hidden rounded-full bg-neutral-200" aria-hidden>
            <div className="h-full rounded-full bg-rouge" style={{ width: `${Math.max(2, Math.round((balance / item.cost) * 100))}%` }} />
          </div>
          <p className="text-center text-sm text-neutral-600">
            Encore <strong>{tk(missing)}</strong>
          </p>
        </div>
      );
    }
    if (item.kind === "gift")
      return (
        <GiftOrder
          itemId={item.id}
          itemName={item.name}
          cost={tk(item.cost)}
          defaultDetails={defaultDetails}
          sizes={SIZED_ITEMS.has(item.id) ? JERSEY_SIZES : undefined}
          players={SIZED_ITEMS.has(item.id) ? squad : undefined}
        />
      );
    return (
      <BuyForm
        itemId={item.id}
        itemName={item.name}
        cost={tk(item.cost)}
        kind={item.kind}
        leagues={item.kind === "bonus" ? leagues : undefined}
        treasures={item.kind === "bonus" ? treasures : undefined}
      />
    );
  };

  const price = (cost: number) => (
    <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2 py-0.5 text-sm font-bold tabular-nums shadow-sm ring-1 ring-neutral-200">
      <TriskellIcon size={16} />
      {tk(cost)}
    </span>
  );

  /** Thème : grand aperçu (clair | sombre), prix en surimpression ; l'achat passe par l'essai en grand */
  const wallpaperCard = (item: ShopItem) => {
    const owned = ownedItems.has(item.id);
    return (
      <article key={item.id} className="card flex flex-col gap-3 !p-3">
        <div className="relative">
          {isVideoWallpaper(item.wallpaper) ? (
            <VideoSwatch kind={item.wallpaper} className="h-36" />
          ) : isAnimatedWallpaper(item.wallpaper) ? (
            <AnimatedSwatch kind={item.wallpaper} logo={crest} className="h-36" />
          ) : (
            <div aria-hidden className={`wp-swatch wp-swatch-${item.wallpaper} !h-36`}>
              <span />
              <span />
            </div>
          )}
          <span className="absolute right-2 top-2">{owned ? <span className="rounded-full bg-green-600 px-2 py-0.5 text-xs font-bold text-white">À toi</span> : price(item.cost)}</span>
        </div>
        <div className="flex-1 px-1">
          <h4 className="font-display text-lg font-bold uppercase leading-tight">{themeName(item.name)}</h4>
          <p className="mt-1 line-clamp-3 text-sm text-neutral-600">{item.description}</p>
        </div>
        {owned || blocker(item) ? (
          action(item)
        ) : (
          <TryThemeButton
            itemId={item.id}
            wallpaper={item.wallpaper!}
            name={themeName(item.name)}
            cost={tk(item.cost)}
            missing={item.cost > balance ? tk(item.cost - balance) : null}
            logo={crest}
          />
        )}
      </article>
    );
  };

  /** Autres articles : icône, nom, prix, description, stock */
  const itemCard = (item: ShopItem) => {
    const left = item.stock !== undefined ? item.stock - (takenBy.get(item.id) ?? 0) : null;
    return (
      <article key={item.id} className="card flex h-full flex-col gap-3 !p-4">
        <div className="flex items-center gap-3">
          <span aria-hidden className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-neutral-100 text-4xl">
            {item.emoji}
          </span>
          <div className="min-w-0 flex-1 space-y-1">
            <h4 className="font-display text-lg font-bold uppercase leading-tight">{item.name}</h4>
            {price(item.cost)}
          </div>
        </div>
        <p className="flex-1 text-sm text-neutral-600">{item.description}</p>
        {left !== null && (
          <p className="text-xs font-semibold text-neutral-500">
            Stock de la saison : {Math.max(0, left)}/{item.stock}
          </p>
        )}
        {action(item)}
      </article>
    );
  };

  const itemsOf = (kind: ShopItem["kind"]) => catalog.filter((i) => i.kind === kind && i.available).sort((a, b) => a.cost - b.cost);
  const head = (sec: (typeof SHOP_SECTIONS)[number]) => (
    <div>
      <h3 className="font-display text-2xl font-bold uppercase tracking-wide text-rouge">{sec.title}</h3>
      <p className="text-sm text-neutral-600">{sec.kind === "draw" ? `Le 21 décembre ${drawYear}. ${sec.intro}` : sec.intro}</p>
    </div>
  );
  const section = (kind: ShopItem["kind"]) => SHOP_SECTIONS.find((x) => x.kind === kind)!;

  return (
    <div className="space-y-10">
      {/* Solde et accès rapide aux rayons */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-neutral-100 px-4 py-3">
        <p className="inline-flex items-center gap-2 text-sm">
          <TriskellIcon size={24} />
          Ton solde : <strong className="text-base tabular-nums">{tk(balance)}</strong>
        </p>
        <ShopNav sections={SHOP_SECTIONS.map((sec) => ({ id: `rayon-${sec.kind}`, title: sec.title }))} />
      </div>

      {/* Thèmes : grande grille d'aperçus, essai en grand avant l'achat */}
      <section id="rayon-cosmetic" aria-label={section("cosmetic").title} className="space-y-3">
        {head(section("cosmetic"))}
        <ThemePreviewHost>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{itemsOf("cosmetic").map(wallpaperCard)}</div>
        </ThemePreviewHost>
      </section>

      {/* Bonus et tirage de Noël, côte à côte sur ordinateur */}
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-6">
        {(["bonus", "draw"] as const).map((k) => (
          <section key={k} id={`rayon-${k}`} aria-label={section(k).title} className="flex flex-col gap-3">
            {head(section(k))}
            <div className="grid flex-1 gap-3">{itemsOf(k).map(itemCard)}</div>
          </section>
        ))}
      </div>

      {/* Cadeaux, du moins cher au plus cher */}
      <section id="rayon-gift" aria-label={section("gift").title} className="space-y-3">
        {head(section("gift"))}
        <div className="grid gap-3 sm:grid-cols-3">{itemsOf("gift").map(itemCard)}</div>
      </section>

      <p className="text-xs text-neutral-500">
        Les Triskells se gagnent uniquement en jouant : ils ne s’achètent pas et n’ont aucune valeur en argent. Prix, stocks et
        lots peuvent évoluer d’une saison à l’autre.
      </p>
    </div>
  );
}
