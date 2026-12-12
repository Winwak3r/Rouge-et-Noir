import { cache } from "react";
import { prisma } from "@/lib/db";
import { SITE_TEXT_PREFIX, SITE_TEXTS, type TextFieldDef, type TileId } from "@/lib/site-texts";

/** Tous les textes modifiés, lus une seule fois par requête. */
export const loadSiteTextOverrides = cache(async (): Promise<Map<string, Record<string, string>>> => {
  const map = new Map<string, Record<string, string>>();
  try {
    const rows = await prisma.appSetting.findMany({ where: { key: { startsWith: SITE_TEXT_PREFIX } } });
    for (const r of rows) {
      const v = r.value;
      if (!v || typeof v !== "object" || Array.isArray(v)) continue;
      const clean: Record<string, string> = {};
      for (const [k, s] of Object.entries(v)) if (typeof s === "string") clean[k] = s;
      map.set(r.key.slice(SITE_TEXT_PREFIX.length), clean);
    }
  } catch {
    // base indisponible : textes d'origine
  }
  return map;
});

/** Textes d'une tuile : texte modifié s'il existe, sinon texte d'origine. */
export async function tileTexts(id: TileId): Promise<Record<string, string>> {
  const saved = (await loadSiteTextOverrides()).get(id) ?? {};
  const fields = SITE_TEXTS[id].fields as Record<string, TextFieldDef>;
  return Object.fromEntries(Object.entries(fields).map(([k, def]) => [k, saved[k] ?? def.default]));
}
