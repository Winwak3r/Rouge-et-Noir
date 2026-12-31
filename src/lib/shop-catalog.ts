import { cache } from "react";
import { prisma } from "@/lib/db";
import { SHOP_SETTING, applyShopOverrides, type ShopItem } from "@/lib/triskell-shop";

/** Catalogue de la boutique avec les réglages de l'administration (nom, description, prix, stock, disponibilité) */
export const shopCatalog = cache(async (): Promise<ShopItem[]> => {
  const row = await prisma.appSetting.findUnique({ where: { key: SHOP_SETTING } }).catch(() => null);
  return applyShopOverrides(row?.value);
});

export async function catalogItem(id: string): Promise<ShopItem | null> {
  return (await shopCatalog()).find((i) => i.id === id) ?? null;
}
