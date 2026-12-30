import Link from "next/link";
import { instagramUrl } from "@/lib/social";
import { FooterPartners } from "./Ads";

const LINK = "whitespace-nowrap font-bold uppercase tracking-wide text-neutral-600 underline-offset-2 hover:text-rouge hover:underline";

/** Pied de page : partenaires, liens d'information (dont « Suivez-nous » vers Instagram, lien réglé dans l'administration), copyright. */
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
      {/* Liens d'information : sur une ligne (ordinateur) ; grille 2 × 2 alignée à gauche (téléphone) :
          Mentions légales | Données et partenaires / Contact | Suivez-nous */}
      <nav
        aria-label="Informations"
        className="mx-auto grid w-fit max-w-full grid-cols-[auto_auto] justify-items-start gap-x-6 gap-y-2 px-4 text-[11px] min-[380px]:gap-x-8 min-[380px]:text-xs sm:flex sm:w-auto sm:max-w-5xl sm:flex-wrap sm:items-center sm:justify-center sm:gap-x-2 sm:gap-y-1"
      >
        {links.map(([href, label], i) => (
          <span key={href} className="flex items-center gap-2">
            {i > 0 && (
              <span aria-hidden className="hidden text-neutral-300 sm:inline">
                ·
              </span>
            )}
            <Link href={href} className={LINK}>
              {label}
            </Link>
          </span>
        ))}
        {instagram && (
          <span className="flex items-center gap-2">
            <span aria-hidden className="hidden text-neutral-300 sm:inline">
              ·
            </span>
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
          </span>
        )}
      </nav>
      <p className="mt-2 text-center">© {new Date().getFullYear()} Rouge &amp; Noir — Les Pronostics</p>
    </footer>
  );
}
