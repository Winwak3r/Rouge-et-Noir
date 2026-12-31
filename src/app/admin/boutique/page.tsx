import { ActionForm } from "@/components/ActionForm";
import { PageTitle } from "@/components/PageTitle";
import { saveShopItemAction } from "@/app/actions/triskells";
import { SHOP_SECTIONS } from "@/lib/triskell-shop";
import { shopCatalog } from "@/lib/shop-catalog";
import { prisma } from "@/lib/db";
import { tk } from "@/lib/triskell-rules";

/** Administration › Boutique : tous les articles, avec nom, description, prix, stock et disponibilité modifiables. */
export default async function ShopAdminPage() {
  const catalog = await shopCatalog();
  const season = await prisma.season.findFirst({ where: { isCurrent: true }, select: { label: true } });
  const taken = season
    ? await prisma.triskellPurchase.groupBy({ by: ["item"], where: { season: season.label, status: { not: "CANCELLED" } }, _count: { _all: true } })
    : [];
  const takenBy = new Map(taken.map((t) => [t.item, t._count._all]));
  return (
    <div className="space-y-6">
      <div>
        <PageTitle className="page-title">Boutique</PageTitle>
        <p className="mt-1 text-sm text-neutral-600">
          Tous les articles de la Boutique des Triskells. Le prix s’applique aux prochains échanges (les échanges déjà faits gardent
          leur prix). Stock : pour toute la saison, tous joueurs confondus ; vide = illimité.
        </p>
      </div>
      {SHOP_SECTIONS.map((sec) => {
        const items = catalog.filter((i) => i.kind === sec.kind);
        if (items.length === 0) return null;
        return (
          <section key={sec.kind} className="space-y-3">
            <h2 className="font-display text-xl font-bold uppercase tracking-wide">{sec.title}</h2>
            <div className="grid gap-3 lg:grid-cols-2">
              {items.map((item) => {
                const n = takenBy.get(item.id) ?? 0;
                return (
                  <ActionForm key={item.id} action={saveShopItemAction} submits={[{ label: "Enregistrer" }]} className="card space-y-3">
                    <input type="hidden" name="id" value={item.id} />
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-2xl" aria-hidden>
                        {item.emoji}
                      </span>
                      <span className="text-xs text-neutral-500">
                        {n} échange{n > 1 ? "s" : ""} cette saison{item.stock !== undefined ? ` · reste ${Math.max(0, item.stock - n)}` : ""} · {tk(item.cost)}
                      </span>
                    </div>
                    <label className="block text-sm">
                      <span className="label">Nom</span>
                      <input name="name" defaultValue={item.name} maxLength={80} required className="input" />
                    </label>
                    <label className="block text-sm">
                      <span className="label">Description</span>
                      <textarea name="description" defaultValue={item.description} maxLength={300} rows={2} className="input" />
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block text-sm">
                        <span className="label">Prix (Triskells)</span>
                        <input name="cost" type="number" min={0} step={1} defaultValue={item.cost} required className="input" />
                      </label>
                      <label className="block text-sm">
                        <span className="label">Stock de la saison</span>
                        <input name="stock" type="number" min={0} step={1} defaultValue={item.stock ?? ""} placeholder="Illimité" className="input" />
                      </label>
                    </div>
                    <label className="flex items-center gap-2 text-sm">
                      <input type="checkbox" name="available" defaultChecked={item.available} className="h-4 w-4 accent-rouge" />
                      En vente (décoché : retiré de la boutique)
                    </label>
                  </ActionForm>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
