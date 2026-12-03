"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Lignes de texte qui tiennent chacune sur UNE ligne : toutes à la même taille, la plus grande possible
 * sans dépasser `max` pixels ni la largeur disponible (recalculée au redimensionnement et au chargement des polices).
 */
export function FitLines({ lines, max, className = "", lineClassName = "" }: { lines: string[]; max: number; className?: string; lineClassName?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(max);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => {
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
        <span key={l} data-fit className={`block whitespace-nowrap ${lineClassName}`} style={{ fontSize: size }}>
          {l}
        </span>
      ))}
    </div>
  );
}
