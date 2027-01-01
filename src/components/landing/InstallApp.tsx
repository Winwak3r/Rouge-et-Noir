"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

// Événement « beforeinstallprompt » (Chrome, Edge, Android) : non typé dans TypeScript
interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}
declare global {
  interface Window {
    __rnInstall?: InstallPromptEvent | null;
  }
}

/**
 * Script placé tôt dans la page : garde l'événement d'installation du navigateur s'il arrive avant
 * que le bouton « Télécharger » soit prêt.
 */
export const INSTALL_CAPTURE_SCRIPT =
  "window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__rnInstall=e;window.dispatchEvent(new Event('rn-install-ready'))});";

type Platform = "ios" | "android" | "mac-safari" | "desktop";

function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (ios) return "ios";
  if (/Android/.test(ua)) return "android";
  if (/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg|Firefox/.test(ua)) return "mac-safari";
  return "desktop";
}

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** Icône « Partager » de Safari (carré et flèche vers le haut) */
function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="inline-block align-[-3px]">
      <path d="M12 3v12" />
      <path d="M8 7l4-4 4 4" />
      <path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" />
    </svg>
  );
}

function DownloadIcon({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M12 3v12" />
      <path d="M7 10l5 5 5-5" />
      <path d="M5 20h14" />
    </svg>
  );
}

const STEPS: Record<Platform | "installed", { title: string; steps: ReactNode[] }> = {
  ios: {
    title: "Installer Rouge & Noir sur ton iPhone",
    steps: [
      <>
        Touche l’icône <b>Partager</b> <ShareIcon /> (en bas dans Safari, en haut à droite dans Chrome).
      </>,
      <>
        Fais défiler puis choisis <b>« Sur l’écran d’accueil »</b>.
      </>,
      <>
        Touche <b>« Ajouter »</b> : Rouge &amp; Noir s’ouvre comme une application.
      </>,
    ],
  },
  android: {
    title: "Installer Rouge & Noir sur ton téléphone",
    steps: [
      <>
        Ouvre le menu <b>⋮</b> de ton navigateur.
      </>,
      <>
        Choisis <b>« Installer l’application »</b> ou <b>« Ajouter à l’écran d’accueil »</b>.
      </>,
      <>Confirme : l’icône Rouge &amp; Noir apparaît avec tes applications.</>,
    ],
  },
  "mac-safari": {
    title: "Installer Rouge & Noir sur ton Mac",
    steps: [
      <>
        Dans Safari, ouvre le menu <b>Fichier</b>.
      </>,
      <>
        Choisis <b>« Ajouter au Dock »</b>, puis <b>« Ajouter »</b>.
      </>,
    ],
  },
  installed: {
    title: "Rouge & Noir est déjà installé",
    steps: [<>Ouvre-le depuis son icône sur ton écran d’accueil ou dans tes applications.</>],
  },
  desktop: {
    title: "Installer Rouge & Noir sur ton ordinateur",
    steps: [
      <>
        Avec Chrome ou Edge, clique sur l’icône d’installation <DownloadIcon className="inline-block h-4 w-4 align-[-3px]" /> à droite de la barre d’adresse.
      </>,
      <>
        Ou ouvre le menu <b>⋮</b> puis <b>« Installer Rouge &amp; Noir »</b>.
      </>,
      <>Firefox ne sait pas installer de site : ouvre Rouge &amp; Noir dans Chrome ou Edge.</>,
    ],
  },
};

/**
 * Bouton « Télécharger » : installe le site comme une application avec le navigateur de l'appareil.
 * Chrome, Edge, Android : la fenêtre « Installer l'appli » du navigateur s'ouvre directement. iPhone, Safari, Firefox : pas d'installation
 * automatique possible, une petite fenêtre explique les étapes. Toujours affiché (déjà installé : un message le dit).
 */
export function InstallButton({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  const [ready, setReady] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [help, setHelp] = useState<Platform | "installed" | null>(null);

  useEffect(() => {
    setReady(true);
    if (isStandalone()) setInstalled(true);
    // Service worker enregistré dès la page visiteur : le navigateur peut alors proposer sa fenêtre d'installation
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    const onInstalled = () => {
      window.__rnInstall = null;
      setInstalled(true);
    };
    window.addEventListener("appinstalled", onInstalled);
    return () => window.removeEventListener("appinstalled", onInstalled);
  }, []);

  useEffect(() => {
    if (!help) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setHelp(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [help]);

  const install = async () => {
    const ev = window.__rnInstall;
    if (ev) {
      await ev.prompt();
      const { outcome } = await ev.userChoice.catch(() => ({ outcome: "dismissed" as const }));
      if (outcome === "accepted") {
        window.__rnInstall = null;
        setInstalled(true);
      }
      return;
    }
    setHelp(installed ? "installed" : detectPlatform());
  };

  const info = help ? STEPS[help] : null;

  return (
    <>
      <button type="button" onClick={install} aria-label="Télécharger l’application Rouge & Noir" className={className}>
        <DownloadIcon className="h-4 w-4 shrink-0 sm:h-[18px] sm:w-[18px]" />
        {!compact && <span className="max-[359px]:hidden">Télécharger</span>}
      </button>
      {ready &&
        info &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-title"
            className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm sm:items-center"
            onClick={() => setHelp(null)}
          >
            <div className="relative w-full max-w-md rounded-3xl bg-[#ffffff] p-6 pt-7 text-[#111111] shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setHelp(null)}
                aria-label="Fermer"
                className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full text-[#737373] hover:bg-[#f1f1f1] hover:text-[#111111]"
              >
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
              <div className="mb-4 flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/icon-192.png" alt="" className="h-12 w-12 rounded-xl shadow ring-1 ring-black/5" />
                <h2 id="install-title" className="pr-8 font-display text-2xl font-bold uppercase leading-none tracking-wide text-[#111111]">
                  {info.title}
                </h2>
              </div>
              <ol className="space-y-3">
                {info.steps.map((s, i) => (
                  <li key={i} className="flex gap-3 text-[15px] leading-snug text-[#262626]">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-rouge font-display text-base font-bold text-white">{i + 1}</span>
                    <span className="pt-0.5">{s}</span>
                  </li>
                ))}
              </ol>
              {help !== "installed" && (
              <p className="mt-5 rounded-xl bg-[#f1f1f1] px-3 py-2 text-xs text-[#525252]">
                Une fois installé, Rouge &amp; Noir s’ouvre en plein écran depuis son icône et peut t’envoyer les rappels de pronos.
              </p>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
