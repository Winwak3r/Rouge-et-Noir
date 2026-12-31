import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { sniffImageType } from "@/lib/avatar";
import { RECAP_LOGO_SLOT, RECAP_PARTNER_SETTING, recapLogoSrc, recapPartner } from "@/lib/recap-partner";

const json = (body: object, status = 200) => Response.json(body, { status });
const MAX_BYTES = 2_500_000;

/** Logo du partenaire de l'animation de fin de match (thème sombre) : visible de tous */
export async function GET() {
  const row = await prisma.generalRewardImage.findUnique({ where: { slot: RECAP_LOGO_SLOT } }).catch(() => null);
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

async function setLogo(src: string) {
  const value = { ...(await recapPartner()), logo: src } as unknown as Prisma.InputJsonValue;
  await prisma.appSetting.upsert({ where: { key: RECAP_PARTNER_SETTING }, create: { key: RECAP_PARTNER_SETTING, value }, update: { value } });
  revalidatePath("/", "layout");
}

export async function PUT(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return json({ error: "Réservé aux administrateurs du site." }, 403);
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
  const row = await prisma.generalRewardImage.upsert({
    where: { slot: RECAP_LOGO_SLOT },
    create: { slot: RECAP_LOGO_SLOT, data: bytes, type },
    update: { data: bytes, type },
    select: { updatedAt: true },
  });
  const src = recapLogoSrc(row.updatedAt.getTime());
  await setLogo(src);
  return json({ ok: true, src });
}

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return json({ error: "Réservé aux administrateurs du site." }, 403);
  await prisma.generalRewardImage.deleteMany({ where: { slot: RECAP_LOGO_SLOT } });
  await setLogo("");
  return json({ ok: true, picture: "" });
}
