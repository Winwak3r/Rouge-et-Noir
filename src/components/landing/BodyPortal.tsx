"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Place son contenu directement dans <body> une fois la page chargée : un élément en position fixe
 * (le bandeau blanc) couvre alors toujours toute la largeur de l'écran, quel que soit le bloc qui l'entoure.
 */
export function BodyPortal({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted ? createPortal(children, document.body) : <>{children}</>;
}
