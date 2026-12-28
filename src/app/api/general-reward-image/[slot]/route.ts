import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { sniffImageType } from "@/lib/avatar";
import { GENERAL_REWARDS_SETTING, generalRewardImageSrc, generalRewards } from "@/lib/general-rewards";

const json = (body: object, status = 200) => Response.json(body, { status });
const SLOTS = new Set(["1", "2", "3"]);
/** L'image est réduite dans le navigateur avant l'envoi : quelques centaines de Ko en pratique */
const MAX_BYTES = 2_500_000;

/** Image d'un lot du Général R&N : visible de tous (bandeau promotionnel des commerces partenaires). */
export async function GET(_req: Request, ctx: { params: Promise<{ slot: string }> }) {
  const { slot } = await ctx.params;
  if (!SLOTS.has(slot)) return new Response(null, { status: 404 });
  const row = await prisma.generalRewardImage.findUnique({ where: { slot } }).catch(() => null);
  if (!row) return new Response(null, { status: 404 });
  return new Response(row.data as unknown as BodyInit, {
    headers: {
      "Content-Type": row.type,
      "Cache-Control": "public, max-age=31536000, immutable", // l'adresse contient la date de l'image
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}

/** Met l'adresse de l'image (ou rien) dans l'illustration du lot */
async function setPicture(slot: string, picture: string) {
  const r = await generalRewards();
  const i = Number(slot) - 1;
  const fallback = ["👕", "🎁", "💈"][i];
  r.places[i] = { ...r.places[i], picture: picture || fallback };
  const value = r as unknown as Prisma.InputJsonValue;
  await prisma.appSetting.upsert({ where: { key: GENERAL_REWARDS_SETTING }, create: { key: GENERAL_REWARDS_SETTING, value }, update: { value } });
  revalidatePath("/ligues");
  revalidatePath("/admin/recompenses");
}

/** Ajout / remplacement de l'image (administrateurs du site) */
export async function PUT(req: Request, ctx: { params: Promise<{ slot: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return json({ error: "Réservé aux administrateurs du site." }, 403);
  const { slot } = await ctx.params;
  if (!SLOTS.has(slot)) return json({ error: "Place inconnue." }, 400);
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
  try {
    const row = await prisma.generalRewardImage.upsert({
      where: { slot },
      create: { slot, data: bytes, type },
      update: { data: bytes, type },
      select: { updatedAt: true },
    });
    const src = generalRewardImageSrc(slot, row.updatedAt.getTime());
    await setPicture(slot, src);
    return json({ ok: true, src });
  } catch (e) {
    console.error("[general-reward-images] enregistrement impossible", e);
    return json({ error: "Enregistrement de l’image impossible (base de données). Réessaie plus tard." }, 500);
  }
}

/** Retrait de l'image : le lot reprend son émoji */
export async function DELETE(_req: Request, ctx: { params: Promise<{ slot: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return json({ error: "Réservé aux administrateurs du site." }, 403);
  const { slot } = await ctx.params;
  if (!SLOTS.has(slot)) return json({ error: "Place inconnue." }, 400);
  await prisma.generalRewardImage.deleteMany({ where: { slot } });
  await setPicture(slot, "");
  return json({ ok: true, picture: ["👕", "🎁", "💈"][Number(slot) - 1] });
}
