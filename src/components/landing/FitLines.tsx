"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/**
 * Lignes de texte qui tiennent chacune sur UNE ligne, toutes à la même taille : la plus grande possible sans
 * dépasser `max` (ordinateur) ou `mobile` (téléphone / tablette) pixels ni la largeur disponible.
 * `mobileLines` : découpage propre au téléphone (sinon le même que sur ordinateur).
 * `after` : élément posé au bout de la dernière ligne (ex. le ballon), à l'échelle du texte.
 * Taille recalculée au redimensionnement et au chargement des polices.
 */
export function FitLines({
  lines,
  mobileLines,
  max,
  mobile = 26,
  after,
  className = "",
  lineClassName = "",
}: {
  lines: string[];
  mobileLines?: string[];
  max: number;
  mobile?: number;
  after?: ReactNode;
  className?: string;
  lineClassName?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ pc: max, mob: mobile });

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    // Taille commune d'un groupe de lignes (les spans `data-fit` du groupe visible)
    const fitGroup = (group: HTMLElement | null, limit: number) => {
      const spans = Array.from(group?.querySelectorAll<HTMLSpanElement>("[data-fit]") ?? []);
      if (!group || !spans.length || group.clientWidth === 0) return limit;
      // Mesure à la taille maximale puis on remet la taille affichée (React ne la réécrit pas si elle ne change pas)
      const prev = spans.map((s) => s.style.fontSize);
      for (const s of spans) s.style.fontSize = `${limit}px`;
      const avail = group.clientWidth;
      const widest = Math.max(...spans.map((s) => s.scrollWidth));
      spans.forEach((s, i) => (s.style.fontSize = prev[i]));
      // Ordinateur : 90 % de la largeur disponible (un peu d'air avant le téléphone)
      const target = avail * 0.9;
      return widest > target ? Math.floor((limit * target) / widest) - 0.5 : limit;
    };
    // Ordinateur seulement : sur téléphone, la taille suit la largeur de l'écran (CSS) et le texte peut passer à la ligne
    const fit = () => setSize({ pc: fitGroup(el.querySelector<HTMLElement>("[data-group=pc]"), max), mob: mobile });
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    document.fonts?.ready.then(fit).catch(() => {});
    return () => ro.disconnect();
  }, [max, mobile, lines, mobileLines]);

  const group = (ls: string[], fontSize: string | number, nowrap: boolean) =>
    ls.map((l, i) => (
      <span key={l} data-fit className={`block ${nowrap ? "whitespace-nowrap" : ""} ${lineClassName}`} style={{ fontSize } as CSSProperties}>
        {l}
        {i === ls.length - 1 && after}
      </span>
    ));

  return (
    <div ref={box} className={className}>
      <div data-group="pc" className="hidden lg:block">
        {group(lines, size.pc, true)}
      </div>
      <div data-group="mob" className="lg:hidden">
        {/* Téléphone : taille proportionnelle à l'écran (entre 18 px et `mobile` px) */}
        {group(mobileLines ?? lines, `clamp(18px, 5.6vw, ${size.mob}px)`, false)}
      </div>
    </div>
  );
}
