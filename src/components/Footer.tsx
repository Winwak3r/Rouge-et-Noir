import Link from "next/link";
import { instagramUrl } from "@/lib/social";
import { FooterPartners } from "./Ads";

const LINK = "whitespace-nowrap font-bold uppercase tracking-wide text-neutral-600 underline-offset-2 hover:text-rouge hover:underline";

/** Moucheture d'hermine bretonne (trois pointes en croix, la queue à trois pointes), discrète, en séparateur des liens */
function Hermine({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 34" width="9" height="13" className={`shrink-0 text-neutral-400 ${className}`}>
      <g fill="currentColor">
        <path d="M12 0l2.1 5.6L12 9.2 9.9 5.6z" />
        <path d="M1.5 10.9l6.9-2.8 2.4 2.5-2.5 2.2z" />
        <path d="M22.5 10.9l-6.9-2.8-2.4 2.5 2.5 2.2z" />
        <path d="M12 9.9l1.6 1.6-1.6 1.6-1.6-1.6z" />
        <path d="M12 13.4L19.6 30.6l-3.4-1.3L12 34l-4.2-4.7-3.4 1.3z" />
      </g>
    </svg>
  );
}

/** Pied de page : partenaires, liens d'information (dont « Suivez-nous » vers Instagram, lien réglé dans l'administration), copyright. */
export async function Footer() {
  const instagram = await instagramUrl();
  return (
    // Téléphone : marge du bas = menu du bas (4 rem) + cercle « Pronos » qui dépasse au-dessus (≈ 2 rem)
    // + zone de l'iPhone sous l'écran + respiration : tout le texte reste visible au-dessus du cercle
    <footer className="border-t border-neutral-200 bg-[var(--header-bg)] pb-[calc(9rem+env(safe-area-inset-bottom))] pt-5 text-xs text-neutral-500 sm:pb-6">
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
