"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatedWallpaper } from "@/components/AnimatedWallpaper";
import { isAnimatedWallpaper, isDarkOnly, isVideoWallpaper } from "@/lib/animated-wallpapers";
import { VideoWallpaper } from "@/components/VideoWallpaper";
import { BuyForm } from "./BuyForm";

export type ThemeTrial = {
  itemId: string;
  wallpaper: string;
  name: string;
  cost: string;
  /** Triskells manquants (null : achat possible) */
  missing: string | null;
  logo?: string | null;
};

const Ctx = createContext<(t: ThemeTrial) => void>(() => {});

/**
 * Essai d'un thème avant achat : le thème s'applique à toute la page (fond, couleurs, animation) le temps de l'essai,
 * avec une barre flottante « Acheter » / « Quitter l'aperçu ». Un seul essai à la fois ; tout est rétabli en sortant
 * (bouton, touche Échap, changement de page). Les thèmes « sombre uniquement » passent la page en sombre pendant l'essai.
 * L'hôte entoure la boutique : il reste en place quand la page se met à jour après l'achat.
 */
export function ThemePreviewHost({ children }: { children: ReactNode }) {
  const [trial, setTrial] = useState<ThemeTrial | null>(null);
  const [bought, setBought] = useState(false);
  const boughtRef = useRef(false);

  useEffect(() => {
    if (!trial) return;
    const root = document.documentElement;
    const prevWp = root.getAttribute("data-wp-user");
    const prevTheme = root.getAttribute("data-theme");
    boughtRef.current = false;
    setBought(false);
    root.setAttribute("data-wp-user", trial.wallpaper);
    root.setAttribute("data-wp-preview", "");
    if (isDarkOnly(trial.wallpaper)) root.setAttribute("data-theme", "dark");
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setTrial(null);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      root.removeAttribute("data-wp-preview");
      // Acheté : le thème reste ; sinon on rend le thème d'avant
      if (!boughtRef.current) {
        if (prevWp === null) root.removeAttribute("data-wp-user");
        else root.setAttribute("data-wp-user", prevWp);
      }
      if (prevTheme !== null) root.setAttribute("data-theme", prevTheme);
    };
  }, [trial]);

  const start = (t: ThemeTrial) => {
    setTrial(t);
    window.scrollTo({ top: 0, behavior: "smooth" });
    document.getElementById("app-scroll")?.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <Ctx.Provider value={start}>
      {children}
      {trial &&
        createPortal(
          <>
            {isAnimatedWallpaper(trial.wallpaper) && <AnimatedWallpaper kind={trial.wallpaper} logo={trial.logo} />}
            {isVideoWallpaper(trial.wallpaper) && <VideoWallpaper kind={trial.wallpaper} />}
            <div
              role="dialog"
              aria-label={`Aperçu du thème ${trial.name}`}
              className="theme-preview-bar fixed inset-x-3 z-50 mx-auto max-w-xl rounded-2xl border border-neutral-200 bg-surface p-3 shadow-2xl"
            >
              <p className="text-sm">
                <span className="font-semibold">Aperçu du thème « {trial.name} »</span>
                <span className="block text-xs text-neutral-500">
                  {isDarkOnly(trial.wallpaper)
                    ? "Thème sombre uniquement : la page passe en sombre le temps de l’essai."
                    : "Parcours la page et change de thème clair / sombre pour voir le rendu. Rien n’est dépensé."}
                </span>
              </p>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-start">
                <div className="flex-1">
                  {trial.missing && !bought ? (
                    <p className="rounded-lg bg-neutral-100 px-3 py-2 text-center text-sm text-neutral-600">
                      Encore <strong>{trial.missing}</strong> pour l’acheter
                    </p>
                  ) : (
                    <BuyForm
                      key={trial.itemId}
                      itemId={trial.itemId}
                      itemName={`Thème « ${trial.name} »`}
                      cost={trial.cost}
                      kind="cosmetic"
                      onDone={() => {
                        boughtRef.current = true;
                        setBought(true);
                      }}
                    />
                  )}
                </div>
                <button type="button" onClick={() => setTrial(null)} className="btn-secondary">
                  {bought ? "Fermer" : "Quitter l’aperçu"}
                </button>
              </div>
            </div>
          </>,
          document.body,
        )}
    </Ctx.Provider>
  );
}

/** Bouton « Essayer » d'une carte de thème (dans un ThemePreviewHost). */
export function TryThemeButton(props: ThemeTrial) {
  const start = useContext(Ctx);
  return (
    <button type="button" onClick={() => start(props)} className={props.missing ? "btn-secondary w-full" : "btn-primary w-full"}>
      {props.missing ? "Essayer ce thème" : `Essayer, puis acheter · ${props.cost}`}
    </button>
  );
}
