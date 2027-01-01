"use client";

import { useEffect, useState } from "react";
import { extendLeagueAction } from "@/app/actions/leagues";
import type { LeagueEndNotice as Notice } from "@/lib/league-duration";

const longDate = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", weekday: "long", day: "numeric", month: "long" }).format(new Date(iso));

/**
 * Bandeau fixe de « Mes Ligues » (administrateurs) : la ligue se termine dans 2 matchs ou moins.
 * Fond rouge, texte blanc, et un bouton vert « Prolonger (fin de saison) ». Reste collé sous l'en-tête au défilement.
 */
export function LeagueEndNotice({ notices }: { notices: Notice[] }) {
  const [top, setTop] = useState(0);
  useEffect(() => {
    const head = document.querySelector<HTMLElement>("header.site-header");
    if (!head) return;
    const measure = () => setTop(head.getBoundingClientRect().height);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(head);
    return () => ro.disconnect();
  }, []);
  if (notices.length === 0) return null;
  return (
    <div role="alert" className="sticky z-20 -mx-1 space-y-2" style={{ top: top + 8 }}>
      {notices.map((n) => (
        <div
          key={n.leagueId}
          className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-rouge/85 px-4 py-3 text-sm text-white shadow-lg shadow-rouge/30 backdrop-blur-md"
        >
          <svg aria-hidden viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
            <path d="M12 9v4M12 17h.01" />
            <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
          </svg>
          <p className="min-w-0 flex-1 basis-56">
            <strong className="font-display text-base uppercase tracking-wide">{n.name}</strong>
            <br />
            Ta ligue se termine le <strong>{longDate(n.endsAt)}</strong>
            {n.lastMatch ? (
              <>
                {" "}
                pour le match <strong>{n.lastMatch}</strong>
              </>
            ) : null}
            .
          </p>
          <form action={extendLeagueAction}>
            <input type="hidden" name="leagueId" value={n.leagueId} />
            <button className="whitespace-nowrap rounded-lg bg-green-600 px-3.5 py-2 text-sm font-bold text-white shadow hover:bg-green-700 focus-visible:outline-2 focus-visible:outline-white">
              Prolonger (fin de saison)
            </button>
          </form>
        </div>
      ))}
    </div>
  );
}
