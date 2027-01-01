"use client";

import { useEffect } from "react";

/**
 * Garde les barres de menu calées sur la partie visible de l'écran, quel que soit le zoom.
 * Sur iPhone, un zoom (pincement, double toucher, zoom automatique sur un champ) ou le clavier déplace la zone
 * visible sans déplacer les éléments « fixes » : l'en-tête et le menu du bas sortaient alors de l'écran.
 * On suit la zone visible (visualViewport) et on la reporte en variables CSS, utilisées dans globals.css :
 *  - --vv-x / --vv-y : décalage de la zone visible ; --vv-s : 1 / zoom ; --vv-b : décalage du bas de l'écran ;
 *  - data-vv sur <html> dès que la zone visible n'est plus calée sur la page, data-vv-zoom si zoom,
 *    data-vv-kb si le clavier est ouvert (le menu du bas est alors masqué).
 */
export function ViewportPin() {
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const root = document.documentElement;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const layoutH = root.clientHeight;
        const scale = vv.scale || 1;
        const zoomed = Math.abs(scale - 1) > 0.01;
        const keyboard = !zoomed && vv.height < layoutH - 120;
        const x = Math.max(0, vv.offsetLeft);
        const y = Math.max(0, vv.offsetTop);
        const b = vv.offsetTop + vv.height - layoutH;
        const shifted = zoomed || keyboard || x > 0.5 || y > 0.5;
        root.style.setProperty("--vv-x", `${x}px`);
        root.style.setProperty("--vv-y", `${y}px`);
        root.style.setProperty("--vv-b", `${b}px`);
        root.style.setProperty("--vv-s", String(1 / scale));
        root.toggleAttribute("data-vv", shifted);
        root.toggleAttribute("data-vv-zoom", zoomed);
        root.toggleAttribute("data-vv-kb", keyboard);
      });
    };
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    window.addEventListener("orientationchange", update);
    return () => {
      cancelAnimationFrame(frame);
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
      window.removeEventListener("orientationchange", update);
    };
  }, []);
  return null;
}
