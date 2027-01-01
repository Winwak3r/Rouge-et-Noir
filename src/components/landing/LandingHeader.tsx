import Link from "next/link";
import { InstallButton } from "./InstallApp";
import { BodyPortal } from "./BodyPortal";

/** Moucheture d'hermine (séparateur du bandeau) */
function Hermine({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 34" className={className}>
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

const btn =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-bold transition-transform hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-noir";

/**
 * Bandeau blanc de la page visiteur : fixé en haut de l'écran sur toute sa largeur, il reste visible pendant le défilement.
 * Ordinateur : logo, « Je m'inscris », « Je me connecte », hermine, « Télécharger ».
 * Téléphone : logo, « Connexion » et « Télécharger ».
 */
export function LandingHeader() {
  return (
    <BodyPortal>
      <header className="landing-bar fixed inset-x-0 top-0 z-50 pt-[env(safe-area-inset-top)] text-white">
        <div className="flex h-[var(--landing-bar)] w-full items-center gap-2 px-3 sm:gap-3 sm:px-6 lg:px-12 xl:px-20">
          <Link href="/" aria-label="Rouge & Noir — accueil" className="mr-auto shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-sombre.png" alt="Rouge & Noir" width={1296} height={240} className="h-6 w-auto min-[400px]:h-7 sm:h-9 lg:h-10" />
          </Link>
          <nav aria-label="Compte" className="flex items-center gap-1.5 sm:gap-2">
            <Link href="/inscription" className={`${btn} bg-rouge px-4 py-2 text-sm text-white hover:bg-rouge-fonce max-sm:hidden lg:px-5`}>
              Je m’inscris
            </Link>
            <Link href="/connexion" className={`${btn} px-2.5 py-1.5 text-xs text-white ring-1 ring-white/40 hover:bg-white/10 hover:ring-white/70 sm:px-4 sm:py-2 sm:text-sm lg:px-5`}>
              <span className="sm:hidden">Connexion</span>
              <span className="max-sm:hidden">Je me connecte</span>
            </Link>
            <Hermine className="mx-1 h-6 w-auto text-white/80 max-lg:hidden lg:mx-2" />
            {/* « Télécharger » : icône et texte (le texte seul disparaît sur les petits téléphones) */}
            <InstallButton className={`${btn} gap-1.5 bg-white px-2.5 py-1.5 text-xs text-[#8f0010] hover:bg-white/90 sm:px-4 sm:py-2 sm:text-sm lg:px-5`} />
          </nav>
        </div>
      </header>
    </BodyPortal>
  );
}
