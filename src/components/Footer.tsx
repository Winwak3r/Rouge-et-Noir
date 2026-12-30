import Link from "next/link";
import { instagramUrl } from "@/lib/social";
import { FooterPartners } from "./Ads";

const LINK = "whitespace-nowrap font-bold uppercase tracking-wide text-neutral-600 underline-offset-2 hover:text-rouge hover:underline";

/** Petite hermine bretonne, discrète, en séparateur des liens */
function Hermine({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="-3.2 -7 6.4 15" width="7" height="14" className={`shrink-0 text-neutral-400 ${className}`}>
      <path
        fill="currentColor"
        d="M0-6.5c.6 0 1 .5 1 1.1 0 .4-.2.7-.5.9h1.3c.5 0 .9.4.9.9s-.4.9-.9.9H.8L2.6 6.5 1 5.6 0 7.5-1 5.6-2.6 6.5-.8 2.6h-1c-.5 0-.9-.4-.9-.9s.4-.9.9-.9h1.3c-.3-.2-.5-.5-.5-.9 0-.6.4-1.1 1-1.1z"
      />
    </svg>
  );
}

/** Pied de page : partenaires, liens d'information (dont « Suivez-nous » vers Instagram, lien réglé dans l'administration), copyright. */
export async function Footer() {
  const instagram = await instagramUrl();
  return (
    <footer className="border-t border-neutral-200 bg-[var(--header-bg)] pb-28 pt-5 text-xs text-neutral-500 sm:pb-6">
      <FooterPartners />
      {/* Liens d'information, séparés par une hermine discrète.
          Téléphone : deux lignes centrées (Mentions légales · Données et partenaires / Contact · Suivez-nous).
          Ordinateur : les quatre liens sur une seule ligne. */}
      <nav
        aria-label="Informations"
        className="mx-auto flex max-w-5xl flex-col items-center gap-y-2 px-3 text-[11px] min-[380px]:text-xs sm:flex-row sm:flex-wrap sm:justify-center sm:gap-x-3"
      >
        <span className="flex items-center gap-x-2 min-[380px]:gap-x-3">
          <Link href="/mentions-legales" className={LINK}>
            Mentions légales
          </Link>
          <Hermine />
          <Link href="/donnees-partenaires" className={LINK}>
            Données et partenaires
          </Link>
        </span>
        <Hermine className="hidden sm:block" />
        <span className="flex items-center gap-x-2 min-[380px]:gap-x-3">
          <Link href="/contact" className={LINK}>
            Contact
          </Link>
          {instagram && (
            <>
              <Hermine />
              <a href={instagram} target="_blank" rel="noopener noreferrer" aria-label="Suivez-nous sur Instagram" className={`group inline-flex items-center gap-1.5 ${LINK}`}>
                {/* Icône Instagram : gris clair, aux couleurs d'Instagram au survol */}
                <span aria-hidden className="relative inline-block h-[15px] w-[15px] shrink-0">
                  <svg viewBox="0 0 24 24" width="15" height="15" className="absolute inset-0 text-neutral-500 transition-opacity group-hover:opacity-0">
                    <rect x="2.2" y="2.2" width="19.6" height="19.6" rx="5.6" fill="none" stroke="currentColor" strokeWidth="2" />
                    <circle cx="12" cy="12" r="4.4" fill="none" stroke="currentColor" strokeWidth="2" />
                    <circle cx="17.5" cy="6.5" r="1.3" fill="currentColor" />
                  </svg>
                  <svg viewBox="0 0 24 24" width="15" height="15" className="absolute inset-0 opacity-0 transition-opacity group-hover:opacity-100">
                    <defs>
                      <radialGradient id="ig-footer" cx="0.3" cy="1.07" r="1.3">
                        <stop offset="0" stopColor="#fdf497" />
                        <stop offset="0.05" stopColor="#fdf497" />
                        <stop offset="0.45" stopColor="#fd5949" />
                        <stop offset="0.6" stopColor="#d6249f" />
                        <stop offset="0.9" stopColor="#285aeb" />
                      </radialGradient>
                    </defs>
                    <rect x="1" y="1" width="22" height="22" rx="6.5" fill="url(#ig-footer)" />
                    <rect x="5.4" y="5.4" width="13.2" height="13.2" rx="4" fill="none" stroke="#fff" strokeWidth="1.8" />
                    <circle cx="12" cy="12" r="3.2" fill="none" stroke="#fff" strokeWidth="1.8" />
                    <circle cx="16.2" cy="7.8" r="1" fill="#fff" />
                  </svg>
                </span>
                Suivez-nous
              </a>
            </>
          )}
        </span>
      </nav>
      <p className="mt-2 text-center">© {new Date().getFullYear()} Rouge &amp; Noir — Les Pronostics</p>
    </footer>
  );
}
