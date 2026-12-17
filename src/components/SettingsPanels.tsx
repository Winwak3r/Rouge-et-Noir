"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";

export interface SettingsSection {
  id: string;
  title: string;
  content: ReactNode;
}

/**
 * Rubriques de réglages repliables (« Mon compte »).
 * Fermées : un bouton horizontal (titre à gauche, flèche à droite).
 * Téléphone : chaque rubrique s'ouvre en dessous de son bouton (plusieurs peuvent être ouvertes).
 * Ordinateur : boutons empilés à gauche ; la rubrique choisie s'ouvre à droite, d'abord en largeur puis en hauteur
 * (hauteur adaptée au contenu), une seule à la fois.
 * Ordinateur, aucune rubrique choisie : Notifications est affichée par défaut (bouton inchangé).
 * Le contenu n'est rendu qu'une fois : formulaires et réglages existants inchangés.
 */
export function SettingsPanels({ sections }: { sections: SettingsSection[] }) {
  const [open, setOpen] = useState<Set<string>>(new Set());
  const toggle = (id: string) =>
    setOpen((cur) => {
      const desktop = typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches;
      const next = new Set(desktop ? [] : cur); // ordinateur : une seule rubrique à la fois
      if (cur.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  // Ordinateur : sans rubrique choisie, la première (Notifications) s'affiche à droite pour combler l'espace ;
  // son bouton reste tel quel. Dès qu'une autre rubrique est choisie, elle prend sa place.
  const [desktop, setDesktop] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  const fallback = open.size === 0 ? sections[0]?.id : undefined;

  return (
    <div
      className="settings-panels grid gap-2 lg:grid-cols-[16rem_minmax(0,40rem)] lg:items-start lg:gap-x-4"
      style={{ "--rows": sections.length } as CSSProperties}
    >
      {sections.map((s, i) => {
        const on = open.has(s.id);
        // Rubrique affichée : choisie, ou Notifications affichée par défaut sur ordinateur quand rien n'est choisi
        const shown = on || (desktop && s.id === fallback);
        return (
          <div key={s.id} className="contents">
            <button
              type="button"
              aria-expanded={shown}
              aria-controls={`panel-${s.id}`}
              onClick={() => toggle(s.id)}
              className={`flex w-full items-center justify-between gap-3 rounded-xl border bg-[var(--color-surface)] px-4 py-3 text-left font-display text-lg font-bold uppercase tracking-wide lg:col-start-1 ${
                // Encadré rouge de la rubrique affichée : même rouge que le reste du site, renforcé par un anneau
                // (box-shadow) pour ne rien changer aux dimensions ; changement immédiat, sans transition
                shown ? "border-rouge text-rouge ring-1 ring-rouge" : "border-neutral-200 hover:border-neutral-400"
              }`}
              style={{ "--row": i + 1 } as CSSProperties}
            >
              {s.title}
              <svg
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
                className={`shrink-0 transition-transform duration-300 ${shown ? "rotate-90" : ""}`}
              >
                <path d="M9 6l6 6-6 6" />
              </svg>
            </button>
            {/* Contenu : s'ouvre en hauteur (téléphone) ; à droite, en largeur puis en hauteur (ordinateur) */}
            <div id={`panel-${s.id}`} role="region" aria-label={s.title} className="settings-panel"
              data-open={on ? "" : undefined}
              data-default={s.id === fallback ? "" : undefined}
              inert={!on && !(desktop && s.id === fallback)}
            >
              <div className="min-h-0 overflow-hidden">
                <div className="card mt-0 lg:mt-0">{s.content}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
