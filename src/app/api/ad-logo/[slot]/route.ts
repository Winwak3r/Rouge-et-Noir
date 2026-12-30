import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { sniffImageType } from "@/lib/avatar";
import { AD_SLOTS_SETTING, adLogoField, adLogoKey, adLogoSrc, adSlots, isSlotId } from "@/lib/ad-slots";
import type { SlotId } from "@/lib/sponsors";

// Logo d'un emplacement publicitaire (thème clair, ou sombre avec ?theme=dark) : visible de tous,
// déposé ou retiré par les administrateurs du site.

const json = (body: object, status = 200) => Response.json(body, { status });
const MAX_BYTES = 2_500_000;
const isDark = (req: Request) => new URL(req.url).searchParams.get("theme") === "dark";
/** ?kind=full : logo complet du pied de page */
const isFull = (req: Request) => new URL(req.url).searchParams.get("kind") === "full";

export async function GET(req: Request, ctx: { params: Promise<{ slot: string }> }) {
  const { slot } = await ctx.params;
  if (!isSlotId(slot)) return new Response(null, { status: 404 });
  const row = await prisma.generalRewardImage.findUnique({ where: { slot: adLogoKey(slot, isDark(req), isFull(req)) } }).catch(() => null);
  if (!row) return new Response(null, { status: 404 });
  return new Response(row.data as unknown as BodyInit, {
    headers: {
      "Content-Type": row.type,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}

async function setLogo(slot: SlotId, dark: boolean, full: boolean, src: string) {
  const all = await adSlots();
  const next = { ...all, [slot]: { ...all[slot], [adLogoField(dark, full)]: src } };
  const value = next as unknown as Prisma.InputJsonValue;
  await prisma.appSetting.upsert({ where: { key: AD_SLOTS_SETTING }, create: { key: AD_SLOTS_SETTING, value }, update: { value } });
  revalidatePath("/", "layout");
}

export async function PUT(req: Request, ctx: { params: Promise<{ slot: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return json({ error: "Réservé aux administrateurs du site." }, 403);
  const { slot } = await ctx.params;
  if (!isSlotId(slot)) return json({ error: "Emplacement inconnu." }, 400);
  let file: FormDataEntryValue | null = null;
  try {
    file = (await req.formData()).get("file");
  } catch {
    // corps invalide
  }
  if (!(file instanceof File)) return json({ error: "Aucun fichier reçu." }, 400);
  if (file.size > MAX_BYTES) return json({ error: "Image trop lourde." }, 413);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffImageType(bytes);
  if (type !== "image/jpeg" && type !== "image/png" && type !== "image/webp") return json({ error: "Format non accepté : JPEG, PNG ou WebP." }, 415);
  const dark = isDark(req);
  const full = isFull(req);
  const key = adLogoKey(slot, dark, full);
  const row = await prisma.generalRewardImage.upsert({ where: { slot: key }, create: { slot: key, data: bytes, type }, update: { data: bytes, type }, select: { updatedAt: true } });
  const src = adLogoSrc(slot, dark, row.updatedAt.getTime(), full);
  await setLogo(slot, dark, full, src);
  return json({ ok: true, src });
}

export async function DELETE(req: Request, ctx: { params: Promise<{ slot: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return json({ error: "Réservé aux administrateurs du site." }, 403);
  const { slot } = await ctx.params;
  if (!isSlotId(slot)) return json({ error: "Emplacement inconnu." }, 400);
  const dark = isDark(req);
  const full = isFull(req);
  await prisma.generalRewardImage.deleteMany({ where: { slot: adLogoKey(slot, dark, full) } });
  await setLogo(slot, dark, full, "");
  return json({ ok: true, picture: "" });
}
