"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MIN_LEAGUE_MATCHES } from "@/lib/league-limits";

export interface DurationMatch {
  id: string;
  kickoff: string; // ISO
  competition: string;
  label: string; // « Rennes – Lyon »
}

const TZ = "Europe/Paris";
/** Jour (AAAA-MM-JJ) d'un instant, à l'heure de Paris */
const dayOf = (iso: string | Date) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const WEEK = ["L", "M", "M", "J", "V", "S", "D"];
const longDay = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, d)),
  );
};
const pad = (n: number) => String(n).padStart(2, "0");

/**
 * « Durée de la ligue » (création d'une ligue) : jusqu'à la fin de la saison, ou une partie de la saison.
 * Une partie : un calendrier s'affiche, l'administrateur touche le jour de fin et le site indique le nombre
 * minimum de matchs joués d'ici là (selon les compétitions cochées plus haut ; des matchs de coupe peuvent s'ajouter).
 */
export function LeagueDurationField({ matches }: { matches: DurationMatch[] }) {
  const root = useRef<HTMLFieldSetElement>(null);
  const [mode, setMode] = useState<"season" | "partial">("season");
  const [end, setEnd] = useState<string | null>(null);
  const today = dayOf(new Date());
  const [month, setMonth] = useState(() => today.slice(0, 7)); // « 2027-01 »

  // Compétitions cochées dans le formulaire (le nombre de matchs en dépend)
  const [comps, setComps] = useState<string[]>(["LIGUE_1", "EUROPA_LEAGUE", "COUPE_DE_FRANCE"]);
  useEffect(() => {
    const form = root.current?.form;
    if (!form) return;
    const read = () => setComps(new FormData(form).getAll("competitions").map(String));
    read();
    form.addEventListener("change", read);
    return () => form.removeEventListener("change", read);
  }, []);

  const played = useMemo(() => matches.filter((m) => comps.includes(m.competition)), [matches, comps]);
  const byDay = useMemo(() => {
    const map = new Map<string, DurationMatch[]>();
    for (const m of played) {
      const d = dayOf(m.kickoff);
      map.set(d, [...(map.get(d) ?? []), m]);
    }
    return map;
  }, [played]);
  const lastMonth = played.length ? dayOf(played[played.length - 1].kickoff).slice(0, 7) : today.slice(0, 7);

  const until = end ? played.filter((m) => dayOf(m.kickoff) <= end) : [];
  const lastOne = until[until.length - 1];

  // Grille du mois : lundi en premier
  const [y, mo] = month.split("-").map(Number);
  const first = new Date(Date.UTC(y, mo - 1, 1));
  const offset = (first.getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  const cells: (string | null)[] = [...Array(offset).fill(null), ...Array.from({ length: days }, (_, i) => `${month}-${pad(i + 1)}`)];
  const shift = (n: number) => {
    const d = new Date(Date.UTC(y, mo - 1 + n, 1));
    setMonth(`${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`);
  };
  const canPrev = month > today.slice(0, 7);
  const canNext = month < lastMonth;

  const option = (value: "season" | "partial", title: string, hint: string, order: string) => (
    <label
      className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 transition-colors ${order} ${
        mode === value ? "border-noir bg-neutral-50" : "border-neutral-300"
      }`}
    >
      <input type="radio" name="duration" value={value} checked={mode === value} onChange={() => setMode(value)} className="mt-1 accent-[#e1001a]" />
      <span>
        <span className="block font-semibold">{title}</span>
        <span className="block text-xs text-neutral-500">{hint}</span>
      </span>
    </label>
  );

  return (
    <fieldset ref={root} className="min-w-0 space-y-2 text-sm">
      <legend className="label">Durée de la ligue</legend>
      {/* Téléphone : fin de saison puis partie de saison · ordinateur : « Une partie de la saison » à gauche (cochée par défaut : fin de saison) */}
      <div className="grid gap-2 sm:grid-cols-2">
        {option("season", "Jusqu’à la fin de la saison", "Tous les matchs jusqu’au dernier de la saison", "sm:order-2")}
        {option("partial", "Une partie de la saison", "Tu choisis le jour de fin dans le calendrier", "sm:order-1")}
      </div>

      {mode === "partial" && (
        // Ordinateur : une même tuile, le calendrier sous « Une partie de la saison » (même largeur),
        // le résumé sous « Jusqu'à la fin de la saison »
        <div className="space-y-3 rounded-xl border border-neutral-200 p-3 sm:grid sm:grid-cols-2 sm:gap-2 sm:space-y-0 sm:p-0">
          <input type="hidden" name="endsOn" value={end ?? ""} />
          {/* pour le récapitulatif avant création (ignorés par le serveur) */}
          <input type="hidden" name="endsMatches" value={end ? String(until.length) : ""} />
          <input type="hidden" name="endsLast" value={lastOne?.label ?? ""} />
          <div className="space-y-3 sm:p-3">
          <div className="flex items-center justify-between">
            <button type="button" onClick={() => shift(-1)} disabled={!canPrev} aria-label="Mois précédent" className="grid h-8 w-8 place-items-center rounded-full hover:bg-neutral-100 disabled:opacity-30 sm:h-9 sm:w-9 sm:border sm:border-neutral-300 sm:bg-[var(--color-surface)] sm:shadow-sm sm:hover:border-rouge sm:hover:text-rouge">
              <span className="sm:hidden">‹</span>
              <svg aria-hidden viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="hidden sm:block">
                <path d="M15 6l-6 6 6 6" />
              </svg>
            </button>
            <p className="font-display text-lg font-bold uppercase tracking-wide">
              {MONTHS[mo - 1]} {y}
            </p>
            <button type="button" onClick={() => shift(1)} disabled={!canNext} aria-label="Mois suivant" className="grid h-8 w-8 place-items-center rounded-full hover:bg-neutral-100 disabled:opacity-30 sm:h-9 sm:w-9 sm:border sm:border-neutral-300 sm:bg-[var(--color-surface)] sm:shadow-sm sm:hover:border-rouge sm:hover:text-rouge">
              <span className="sm:hidden">›</span>
              <svg aria-hidden viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="hidden sm:block">
                <path d="M9 6l6 6-6 6" />
              </svg>
            </button>
          </div>
          <div role="grid" aria-label={`Calendrier de ${MONTHS[mo - 1]} ${y}`} className="grid grid-cols-7 gap-1 text-center">
            {WEEK.map((w, i) => (
              <span key={i} className="text-[11px] font-bold text-neutral-500">
                {w}
              </span>
            ))}
            {cells.map((d, i) => {
              if (!d) return <span key={i} />;
              const past = d < today;
              const games = byDay.get(d);
              const on = d === end;
              const inside = end !== null && d >= today && d < end;
              const isToday = d === today;
              return (
                <button
                  key={d}
                  type="button"
                  disabled={past}
                  onClick={() => setEnd(d)}
                  aria-pressed={on}
                  title={games ? games.map((g) => g.label).join(" · ") : undefined}
                  aria-label={`${longDay(d)}${isToday ? " (aujourd’hui, création de la ligue)" : ""}${games ? ` : ${games.map((g) => g.label).join(", ")}` : ""}`}
                  className={`relative grid h-10 place-items-center rounded-lg text-sm tabular-nums transition-colors disabled:cursor-not-allowed disabled:text-neutral-300 ${
                    on ? "bg-rouge font-bold text-white" : inside ? "bg-rouge/10" : "hover:bg-neutral-100"
                  } ${games && !on ? "font-bold" : ""}`}
                >
                  {/* Jour actuel (création de la ligue) : cercle plein, noir en thème clair, blanc en thème sombre */}
                  <span className={isToday && !on ? "cal-today grid h-8 w-8 place-items-center rounded-full font-bold" : ""}>{Number(d.slice(8))}</span>
                  {games && <span aria-hidden className={`absolute h-1.5 w-1.5 rounded-full ${isToday && !on ? "bottom-0.5 ring-2 ring-[var(--color-surface)]" : "bottom-1"} ${on ? "bg-white" : "bg-rouge"}`} />}
                </button>
              );
            })}
          </div>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-500">
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-rouge" /> jour de match du Stade Rennais
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="cal-today h-3 w-3 rounded-full" /> aujourd’hui (création de la ligue)
            </span>
          </p>
          </div>
          <div aria-live="polite" className="rounded-lg bg-neutral-50 px-3 py-2 sm:m-3 sm:ml-0 sm:self-start">
            {end ? (
              <>
                <p>
                  Fin de la ligue le <strong>{longDay(end)}</strong> :{" "}
                  <strong className="text-rouge">
                    {until.length} match{until.length > 1 ? "s" : ""} minimum
                  </strong>{" "}
                  joué{until.length > 1 ? "s" : ""}.
                </p>
                {lastOne && <p className="text-xs text-neutral-500">Dernier match de la ligue : {lastOne.label}. Des matchs de coupe peuvent s’ajouter.</p>}
                {until.length < MIN_LEAGUE_MATCHES && (
                  <p role="alert" className="mt-1.5 rounded-md bg-rouge px-2 py-1 text-xs font-semibold text-white">
                    Minimum {MIN_LEAGUE_MATCHES} matchs : choisis un jour de fin plus lointain.
                  </p>
                )}
              </>
            ) : (
              <p className="text-neutral-600">Touche le jour de fin de ta ligue dans le calendrier.</p>
            )}
          </div>
        </div>
      )}
    </fieldset>
  );
}
