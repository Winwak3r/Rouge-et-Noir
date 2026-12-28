"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Avatar } from "./Avatar";
import { Logo } from "./Logo";
import { setNavDirection } from "@/lib/nav-direction";

const svg = (d: ReactNode, size = 18) => (
  <svg aria-hidden viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    {d}
  </svg>
);

/**
 * Menu de l'en-tête sur ordinateur : mêmes rubriques et même ordre que la barre du bas sur téléphone
 * (Zone mixte · Mes Ligues · Pronos · Règles · Mon compte). Cinq blocs gris de même largeur ;
 * la rubrique affichée est soulignée d'une barre rouge.
 */
export function DesktopNav({ user, rennesLogo }: { user: { id: string; pseudo: string; avatarAt: number | null }; rennesLogo: string | null }) {
  const path = usePathname();
  // « Mes Ligues » reste actif sur la gestion d'une ligue (/ligue) et sur Créer / Rejoindre (/ligues/nouvelle)
  const on = (href: string) =>
    href === "/"
      ? path === "/"
      : href === "/ligues"
        ? path === "/ligue" || path.startsWith("/ligue/") || path.startsWith("/ligues")
        : href === "/compte"
          ? path.startsWith("/compte") || path.startsWith("/triskells") // Mes Triskells fait partie de « Mon compte »
          : path.startsWith(href);

  const items: { href: string; label: string; tour?: string; aria?: string; glyph: ReactNode }[] = [
    {
      href: "/actus",
      label: "La Zone mixte",
      tour: "standings",
      aria: "La zone mixte : actualités du Stade Rennais",
      glyph: (
        // Blason du Stade Rennais seul, à la taille de l'ancien rond blanc
        <span className="grid h-6 w-6 place-items-center">
          {rennesLogo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={rennesLogo} alt="" width={24} height={24} className="h-full w-full object-contain" />
          ) : (
            <Logo className="h-full w-full" />
          )}
        </span>
      ),
    },
    {
      href: "/ligues",
      label: "Mes Ligues",
      tour: "leagues",
      glyph: svg(
        <>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </>,
      ),
    },
    {
      href: "/",
      label: "Les Pronos",
      tour: "calendar",
      glyph: svg(
        <>
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
          <path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01" strokeWidth="2.8" />
        </>,
      ),
    },
    {
      href: "/regles",
      label: "Les Règles",
      tour: "rules",
      glyph: svg(
        <>
          <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
          <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
        </>,
      ),
    },
    {
      href: "/compte",
      label: "Mon compte",
      tour: "user-menu",
      glyph: <Avatar userId={user.id} pseudo={user.pseudo} at={user.avatarAt} size={24} className="ring-1 ring-neutral-300" />,
    },
  ];

  return (
    <nav
      aria-label="Navigation principale"
      className="desk-nav hidden self-stretch sm:order-3 sm:grid"
    >
      {items.map((it) => {
        const active = on(it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            data-tour={it.tour}
            aria-label={it.aria}
            aria-current={active ? "page" : undefined}
            onClick={() => setNavDirection(path, it.href)}
            className={`desk-nav-item ${active ? "is-active" : ""}`}
          >
            {it.glyph}
            <span>{it.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
