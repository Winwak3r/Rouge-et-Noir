"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { SITE_TEXT_PREFIX, cleanOverrides, isTileId } from "@/lib/site-texts";

export interface SiteTextResult {
  ok?: boolean;
  error?: string;
}

/** Enregistre les textes d'une tuile (administrateurs du site uniquement, journalisé). */
export async function saveSiteTextAction(id: string, values: Record<string, string>): Promise<SiteTextResult> {
  const admin = await requireAdmin();
  if (!isTileId(id)) return { error: "Tuile inconnue." };
  if (!values || typeof values !== "object") return { error: "Textes invalides." };
  const key = SITE_TEXT_PREFIX + id;
  const before = await prisma.appSetting.findUnique({ where: { key } });
  const next = cleanOverrides(id, values);
  try {
    if (Object.keys(next).length === 0) await prisma.appSetting.deleteMany({ where: { key } });
    else await prisma.appSetting.upsert({ where: { key }, create: { key, value: next }, update: { value: next } });
    await prisma.adminAuditLog.create({
      data: { adminId: admin.id, action: "SITE_TEXT", entity: "AppSetting", entityId: key, before: before ? (before.value as Prisma.InputJsonValue) : Prisma.JsonNull, after: next },
    });
  } catch {
    return { error: "Enregistrement impossible, réessaie." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
