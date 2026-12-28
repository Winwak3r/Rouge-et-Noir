import { prisma } from "@/lib/db";

// Lien Instagram du pied de page, réglé dans Administration › Vue d'ensemble (vide : pas d'icône)
export const INSTAGRAM_SETTING = "social:instagram";

export async function instagramUrl(): Promise<string | null> {
  const row = await prisma.appSetting.findUnique({ where: { key: INSTAGRAM_SETTING } }).catch(() => null);
  return typeof row?.value === "string" && row.value ? row.value : null;
}

/** Adresse Instagram valide (https://www.instagram.com/…) ; « @compte » ou « compte » sont acceptés. */
export function normalizeInstagram(input: string): string | null | "invalid" {
  const v = input.trim();
  if (!v) return null;
  if (/^@?[A-Za-z0-9._]{1,30}$/.test(v)) return `https://www.instagram.com/${v.replace(/^@/, "")}/`;
  try {
    const u = new URL(v.startsWith("http") ? v : `https://${v}`);
    if (!/(^|\.)instagram\.com$/.test(u.hostname)) return "invalid";
    u.protocol = "https:";
    return u.toString();
  } catch {
    return "invalid";
  }
}
