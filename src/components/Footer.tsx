import Link from "next/link";
import { instagramUrl } from "@/lib/social";
import { FooterPartners } from "./Ads";

/** Pied de page : « Suivez-nous ! » (Instagram, lien réglé dans l'administration), puis les liens d'information centrés. */
export async function Footer() {
  const instagram = await instagramUrl();
  const links = [
    ["/mentions-legales", "Mentions légales"],
    ["/donnees-partenaires", "Données et partenaires"],
    ["/contact", "Contact"],
  ] as const;
  return (
    <footer className="border-t border-neutral-200 bg-[var(--header-bg)] pb-28 pt-5 text-xs text-neutral-500 sm:pb-6">
      <FooterPartners />
      {instagram && (
        <a
          href={instagram}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Suivez-nous sur Instagram"
          className="group mx-auto mb-3 flex w-fit items-center gap-2 rounded-full border border-neutral-300 bg-surface px-3.5 py-1.5 text-sm font-bold text-neutral-700 transition-colors hover:border-rouge hover:text-rouge"
        >
          <svg aria-hidden viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="5" />
            <circle cx="12" cy="12" r="4" />
            <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
          </svg>
          Suivez-nous !
        </a>
      )}
      <nav aria-label="Informations" className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-2 gap-y-1 px-4">
        {links.map(([href, label], i) => (
          <span key={href} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden className="text-neutral-300">·</span>}
            <Link href={href} className="font-bold uppercase tracking-wide text-neutral-600 underline-offset-2 hover:text-rouge hover:underline">
              {label}
            </Link>
          </span>
        ))}
      </nav>
      <p className="mt-2 text-center">© {new Date().getFullYear()} Rouge &amp; Noir — Les Pronostics</p>
    </footer>
  );
}
