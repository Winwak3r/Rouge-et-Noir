import { BROWSER_HEADERS, NEWS_SITES } from "@/lib/news";

// Relais des images d'aperçu des articles : certains médias refusent l'affichage de leurs images depuis un
// autre site (protection anti-« hotlink »). Le serveur va chercher l'image et la renvoie, mise en cache un jour.
// Seulement des images, seulement depuis les médias retenus et leurs serveurs d'images (pas un relais ouvert).

const IMAGE_HOSTS = [...NEWS_SITES, "20mn.fr", "bing.com", "bing.net", "ouest-france.fr", "sudouest.fr", "lequipe.fr", "sofoot.com", "actu.fr"];
const MAX_BYTES = 4_000_000;

const allowed = (host: string) => IMAGE_HOSTS.some((d) => host === d || host.endsWith(`.${d}`));

export async function GET(req: Request) {
  const raw = new URL(req.url).searchParams.get("u") ?? "";
  let src: URL;
  try {
    src = new URL(raw);
  } catch {
    return new Response(null, { status: 400 });
  }
  if (src.protocol !== "https:" || !allowed(src.hostname)) return new Response(null, { status: 403 });
  try {
    const res = await fetch(src, {
      headers: { ...BROWSER_HEADERS, Accept: "image/avif,image/webp,image/*,*/*;q=0.8", Referer: `${src.protocol}//${src.hostname}/` },
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 86400 },
    });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !type.startsWith("image/") || type.includes("svg")) return new Response(null, { status: 502 });
    const body = await res.arrayBuffer();
    if (body.byteLength > MAX_BYTES) return new Response(null, { status: 413 });
    return new Response(body, {
      headers: {
        "Content-Type": type,
        "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response(null, { status: 504 });
  }
}
