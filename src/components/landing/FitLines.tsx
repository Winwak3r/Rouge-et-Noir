"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

/**
 * Ordinateur (≥ 1024 px) : chaque ligne tient sur UNE ligne, toutes à la même taille, la plus grande possible
 * sans dépasser `max` pixels ni la largeur disponible (recalculée au redimensionnement et au chargement des polices).
 * Téléphone et tablette : taille fixe `mobile`, et le texte peut passer à la ligne.
 */
export function FitLines({
  lines,
  max,
  mobile = 22,
  className = "",
  lineClassName = "",
}: {
  lines: string[];
  max: number;
  mobile?: number;
  className?: string;
  lineClassName?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(max);


  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => {
      if (window.innerWidth < 1024) return; // téléphone / tablette : taille fixe en CSS
      const spans = Array.from(el.querySelectorAll<HTMLSpanElement>("[data-fit]"));
      if (!spans.length) return;
      // Mesure à la taille maximale, puis réduction commune pour que la ligne la plus longue tienne
      for (const s of spans) s.style.fontSize = `${max}px`;
      const avail = el.clientWidth;
      const widest = Math.max(...spans.map((s) => s.scrollWidth));
      const next = widest > avail ? Math.floor((max * avail) / widest) - 0.5 : max;
      for (const s of spans) s.style.fontSize = "";
      setSize(next);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    document.fonts?.ready.then(fit).catch(() => {});
    return () => ro.disconnect();
  }, [max, lines]);

  return (
    <div ref={box} className={className}>
      {lines.map((l) => (
        <span
          key={l}
          data-fit
          className={`block text-[length:var(--fit-m)] lg:whitespace-nowrap lg:text-[length:var(--fit)] ${lineClassName}`}
          style={{ "--fit": `${size}px`, "--fit-m": `${mobile}px` } as CSSProperties}
        >
          {l}
        </span>
      ))}
    </div>
  );
}
