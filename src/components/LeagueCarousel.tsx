"use client";

import { useEffect, useRef, type ReactNode } from "react";

export interface CarouselLeague {
  key: string;
  name: string;
  image: ReactNode;
  admin?: boolean;
}

/**
 * Téléphone : carrousel horizontal des ligues. Une carte centrée à la fois, la suivante dépasse sur le côté ;
 * balayage natif (scroll-snap : fluide, inertie du navigateur), la carte centrée devient la ligue affichée.
 * Effet « manège » : les cartes pivotent en 3D autour du centre pendant le balayage.
 * Pastilles de pagination sous le carrousel. Le défilement reste dans le carrousel (pas de la page).
 */
export function LeagueCarousel({ items, selected, onSelect }: { items: CarouselLeague[]; selected: string; onSelect: (key: string) => void }) {
  const track = useRef<HTMLDivElement>(null);
  const cards = useRef(new Map<string, HTMLElement>());
  const settling = useRef(false); // défilement lancé par le code (sélection extérieure ou clic sur une pastille)
  const index = Math.max(0, items.findIndex((i) => i.key === selected));

  // Centre la carte d'une ligue (sans animation au premier affichage)
  const center = (key: string, smooth: boolean) => {
    const el = track.current;
    const card = cards.current.get(key);
    if (!el || !card) return;
    const left = card.offsetLeft - (el.clientWidth - card.offsetWidth) / 2;
    if (Math.abs(el.scrollLeft - left) < 2) return;
    settling.current = smooth;
    el.scrollTo({ left, behavior: smooth ? "smooth" : "auto" });
  };

  // Ligue choisie ailleurs (barre fixe, première ouverture) : le carrousel la ramène au centre
  const first = useRef(true);
  useEffect(() => {
    center(selected, !first.current);
    first.current = false;
  }, [selected]); // eslint-disable-line react-hooks/exhaustive-deps

  // Effet « manège » : les cartes sont posées sur un cylindre vu de l'extérieur, qui tourne avec le balayage.
  // Toutes tournent dans le même sens : la carte du centre est de face, celles des côtés s'éloignent
  // en fuyant vers l'arrière (comme les chevaux d'un vrai manège).
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ANGLE = 40; // degrés entre deux cartes voisines sur le cylindre
    let raf = 0;
    const paint = () => {
      raf = 0;
      const mid = el.scrollLeft + el.clientWidth / 2;
      for (const card of cards.current.values()) {
        const step = card.offsetWidth + 12; // largeur d'une carte + espace
        const p = Math.max(-2.2, Math.min(2.2, (card.offsetLeft + card.offsetWidth / 2 - mid) / step));
        const inner = card.firstElementChild as HTMLElement | null;
        if (!inner) continue;
        const a = Math.abs(p);
        if (reduce) {
          inner.style.transform = `scale(${1 - Math.min(a, 1.5) * 0.08})`;
        } else {
          // position sur le cylindre de rayon R (R tel que deux cartes voisines restent à « step » l'une de l'autre)
          const theta = (p * ANGLE * Math.PI) / 180;
          const R = step / ((ANGLE * Math.PI) / 180);
          const x = R * Math.sin(theta) - p * step; // décalage par rapport à la place réelle de la carte
          const z = R * (Math.cos(theta) - 1); // recul vers l'arrière
          inner.style.transform = `perspective(900px) translateX(${x.toFixed(1)}px) translateZ(${z.toFixed(1)}px) rotateY(${(p * ANGLE).toFixed(1)}deg)`;
        }
        inner.style.opacity = String(Math.max(0, 1 - a * 0.32));
        card.style.zIndex = String(10 - Math.round(a * 4));
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    paint();
    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [items.length]);

  // Fin du balayage : la carte la plus proche du centre devient la ligue affichée
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    const settle = () => {
      settling.current = false;
      const mid = el.scrollLeft + el.clientWidth / 2;
      let best: string | null = null;
      let dist = Infinity;
      for (const [key, card] of cards.current) {
        const d = Math.abs(card.offsetLeft + card.offsetWidth / 2 - mid);
        if (d < dist) {
          dist = d;
          best = key;
        }
      }
      if (best && best !== selected) onSelect(best);
    };
    const onScroll = () => {
      clearTimeout(t);
      t = setTimeout(settle, 140); // repli pour les navigateurs sans « scrollend »
    };
    const onEnd = () => {
      clearTimeout(t);
      settle();
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("scrollend", onEnd);
    return () => {
      clearTimeout(t);
      el.removeEventListener("scroll", onScroll);
      el.removeEventListener("scrollend", onEnd);
    };
  }, [selected, onSelect]);

  if (!items.length) return null;
  return (
    <div className="lg:hidden" aria-roledescription="carrousel" aria-label="Mes ligues">
      {/* Pleine largeur de l'écran (sous les marges de la page), sans barre de défilement visible */}
      <div
        ref={track}
        role="tablist"
        aria-label="Ligue affichée"
        className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain scroll-smooth px-[calc(50%-min(12.35vw,3.25rem))] py-3"
        onKeyDown={(e) => {
          // Clavier : flèches gauche / droite pour passer d'une ligue à l'autre
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
          e.preventDefault();
          const next = items[Math.min(items.length - 1, Math.max(0, index + (e.key === "ArrowRight" ? 1 : -1)))];
          if (next) {
            onSelect(next.key);
            (cards.current.get(next.key)?.querySelector("button") as HTMLButtonElement | null)?.focus();
          }
        }}
      >
        {items.map((v, i) => {
          const on = v.key === selected;
          const label = v.name.length > 22 ? `${v.name.slice(0, 22)}…` : v.name;
          return (
            <div
              key={v.key}
              ref={(el) => void (el ? cards.current.set(v.key, el) : cards.current.delete(v.key))}
              className="relative w-[24.7vw] max-w-[6.5rem] shrink-0 snap-center"
            >
              <button
                type="button"
                role="tab"
                aria-selected={on}
                aria-label={`${v.name} (${i + 1} sur ${items.length})`}
                tabIndex={on ? 0 : -1}
                title={v.name}
                onClick={() => (on ? undefined : onSelect(v.key))}
                className="group flex w-full flex-col items-center gap-1.5 will-change-transform [transform-style:preserve-3d]"
              >
                <span
                  className={`relative block aspect-square w-full overflow-hidden rounded-xl border-2 bg-[var(--color-surface)] transition-colors ${
                    on ? "border-rouge" : "border-neutral-200"
                  }`}
                >
                  {v.image}
                  {v.admin && (
                    <span className="absolute right-1 top-1 rounded bg-rouge px-1.5 py-px text-[10px] font-bold uppercase tracking-wide text-white shadow">
                      Admin
                    </span>
                  )}
                </span>
                <span className={`block w-full truncate text-center text-sm font-semibold ${on ? "text-rouge" : "text-neutral-700"}`}>{label}</span>
              </button>
            </div>
          );
        })}
      </div>

      {/* Pagination : une pastille par ligue, l'actuelle allongée et rouge */}
      {items.length > 1 && (
        <div className="mt-2 flex justify-center gap-1.5" aria-hidden="false">
          {items.map((v, i) => {
            const on = v.key === selected;
            return (
              <button
                key={v.key}
                type="button"
                aria-label={`Afficher ${v.name} (${i + 1} sur ${items.length})`}
                aria-current={on ? "true" : undefined}
                onClick={() => onSelect(v.key)}
                className="grid h-6 place-items-center px-0.5"
              >
                <span className={`block h-1.5 rounded-full transition-all duration-300 ${on ? "w-5 bg-rouge" : "w-1.5 bg-neutral-300"}`} />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
