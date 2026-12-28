import { cache } from "react";
import { prisma } from "@/lib/db";
import { clubLogo } from "@/lib/club-logo";
import { clubLogosMode } from "@/lib/club-logo-mode";

/** Écusson du Stade Rennais tel qu'affiché dans l'en-tête (officiel ou factice selon l'administration). */
export const clubCrest = cache(async (): Promise<string | null> => {
  const rennes = await prisma.team
    .findUnique({
      where: { externalId: Number(process.env.ESPN_TEAM_ID ?? 169) },
      select: { logoUrl: true, name: true, color1: true, color2: true },
    })
    .catch(() => null);
  return rennes ? clubLogo(rennes, await clubLogosMode()) : null;
});
