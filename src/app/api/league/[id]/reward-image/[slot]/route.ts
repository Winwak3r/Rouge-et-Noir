import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { sniffImageType } from "@/lib/avatar";
import { isLeagueAdmin } from "@/lib/leagues";

const json = (body: object, status = 200) => Response.json(body, { status });
/** Places récompensables : 1 à 10, et « last » (le dernier) */
const SLOTS = new Set([...Array.from({ length: 10 }, (_, i) => String(i + 1)), "last"]);
/** L'image est réduite à 1600 px dans le navigateur : quelques centaines de Ko en pratique */
const MAX_BYTES = 2_500_000;

/** Photo d'une récompense : visible par les joueurs de la ligue (et les administrateurs du site). */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string; slot: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 401 });
  const { id, slot } = await ctx.params;
  if (!SLOTS.has(slot)) return new Response(null, { status: 404 });
  if (user.role !== "ADMIN") {
    const member = await prisma.leagueMember.findUnique({ where: { leagueId_userId: { leagueId: id, userId: user.id } }, select: { userId: true } });
    if (!member) return new Response(null, { status: 403 });
  }
  const row = await prisma.leagueRewardImage.findUnique({ where: { leagueId_slot: { leagueId: id, slot } } });
  if (!row) return new Response(null, { status: 404 });
  return new Response(row.data as unknown as BodyInit, {
    headers: {
      "Content-Type": row.type,
      "Cache-Control": "private, max-age=31536000, immutable", // l'adresse contient la date de la photo
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}

/** Ajout / remplacement de la photo (administrateurs de la ligue), possible même après le verrouillage. */
export async function PUT(req: Request, ctx: { params: Promise<{ id: string; slot: string }> }) {
  const user = await getCurrentUser();
  const { id, slot } = await ctx.params;
  if (!user || !(await isLeagueAdmin(user.id, id))) return json({ error: "Réservé aux administrateurs de la ligue." }, 403);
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
  if (type !== "image/jpeg" && type !== "image/png") return json({ error: "Format non accepté : JPEG, JPG ou PNG." }, 415);
  try {
    const row = await prisma.leagueRewardImage.upsert({
      where: { leagueId_slot: { leagueId: id, slot } },
      create: { leagueId: id, slot, data: bytes, type },
      update: { data: bytes, type },
      select: { updatedAt: true },
    });
    return json({ ok: true, at: row.updatedAt.getTime() });
  } catch (e) {
    console.error("[reward-images] enregistrement impossible", e);
    return json({ error: "Enregistrement de la photo impossible (base de données). Réessaie plus tard." }, 500);
  }
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string; slot: string }> }) {
  const user = await getCurrentUser();
  const { id, slot } = await ctx.params;
  if (!user || !(await isLeagueAdmin(user.id, id))) return json({ error: "Réservé aux administrateurs de la ligue." }, 403);
  await prisma.leagueRewardImage.deleteMany({ where: { leagueId: id, slot } });
  return json({ ok: true });
}
