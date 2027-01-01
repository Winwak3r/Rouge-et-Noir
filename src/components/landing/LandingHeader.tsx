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
 * Téléphone : logo, « Connexion » et le bouton d'installation (icône).
 */
export function LandingHeader() {
  return (
    <BodyPortal>
    <header className="landing-bar fixed inset-x-0 top-0 z-50 bg-white pt-[env(safe-area-inset-top)] text-noir shadow-[0_6px_24px_rgba(0,0,0,0.18)]">
      <div className="flex h-[var(--landing-bar)] w-full items-center gap-3 px-4 sm:px-6 lg:px-12 xl:px-20">
        <Link href="/" aria-label="Rouge & Noir — accueil" className="mr-auto shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-clair.png" alt="Rouge & Noir" width={860} height={160} className="h-8 w-auto min-[400px]:h-9 sm:h-11 lg:h-14" />
        </Link>
        <nav aria-label="Compte" className="flex items-center gap-2 sm:gap-3">
          <Link href="/inscription" className={`${btn} hidden bg-rouge px-5 py-2.5 text-sm text-white shadow-md shadow-rouge/30 hover:bg-rouge-fonce sm:inline-flex lg:px-7 lg:py-3 lg:text-base`}>
            Je m’inscris
          </Link>
          <Link href="/connexion" className={`${btn} bg-[#111111] px-3.5 py-2 text-[13px] text-white sm:px-5 sm:py-2.5 sm:text-sm lg:px-7 lg:py-3 lg:text-base`}>
            <span className="sm:hidden">Connexion</span>
            <span className="hidden sm:inline">Je me connecte</span>
          </Link>
          <Hermine className="mx-1 hidden h-9 w-auto text-noir lg:mx-3 lg:block" />
          {/* Téléphone : icône seule · ordinateur : « Télécharger » */}
          <InstallButton compact className={`${btn} h-9 w-9 bg-[#8f0010] text-white sm:hidden`} />
          <InstallButton className={`${btn} hidden bg-[#8f0010] px-5 py-2.5 text-sm text-white hover:bg-[#6e000c] sm:inline-flex lg:px-9 lg:py-3 lg:text-lg`} />
        </nav>
      </div>
    </header>
    </BodyPortal>
  );
}
