"use client";

import { useState } from "react";
import { COMPETITIONS, type CompetitionCode } from "@/lib/competitions";
import { CompetitionBadge } from "./CompetitionBadge";

const MAX = 50;
const CODES: CompetitionCode[] = ["LIGUE_1", "EUROPA_LEAGUE", "COUPE_DE_FRANCE"];

/** Phrase de description (50 caractères au plus, compteur en direct). */
export function DescriptionField({ defaultValue = "" }: { defaultValue?: string }) {
  const [v, setV] = useState(defaultValue);
  return (
    <label className="block text-sm">
      <span className="label">
        Description <span className="font-normal text-neutral-500">(facultatif)</span>
      </span>
      <input
        name="description"
        value={v}
        onChange={(e) => setV(e.target.value.slice(0, MAX))}
        maxLength={MAX}
        className="input"
        placeholder="Ex. Rejoins le groupe de l’association « Bouge ! Ta classe » du SRFC"
      />
      <span className={`mt-1 block text-right text-xs ${v.length >= MAX ? "text-orange-700" : "text-neutral-500"}`}>
        {v.length}/{MAX}
      </span>
    </label>
  );
}

/** Compétitions jouées dans la ligue (au moins une). */
/** Sigles des tuiles quand le logo est masqué */
const TILE_SHORT: Partial<Record<string, string>> = {
  LIGUE_1: "L1",
  EUROPA_LEAGUE: "EL",
  CHAMPIONS_LEAGUE: "LDC",
  CONFERENCE_LEAGUE: "CL",
  COUPE_DE_FRANCE: "CDF",
};

export function CompetitionsField({
  defaultValue = CODES,
  logos = {},
  locked = [],
  tiles = false,
}: {
  /** Création d'une ligue : grandes tuiles carrées avec le logo seul (sigle coloré si le logo est masqué) */
  tiles?: boolean;
  defaultValue?: string[];
  logos?: Partial<Record<CompetitionCode, string>>;
  /** Compétitions commencées depuis la création de la ligue : choix figé (cadenas) jusqu'à la fin de la saison */
  locked?: string[];
}) {
  const [checked, setChecked] = useState<string[]>(defaultValue);
  return (
    <fieldset className="text-sm">
      <legend className="label">Compétitions jouées</legend>
      <div className="flex flex-wrap gap-2">
        {CODES.map((code) => {
          const on = checked.includes(code);
          const frozen = locked.includes(code);
          if (tiles)
            return (
              <label
                key={code}
                title={COMPETITIONS[code].label}
                className={`relative grid h-24 w-24 cursor-pointer place-items-center rounded-2xl border-2 bg-white p-3 shadow-sm transition-all sm:h-28 sm:w-28 ${
                  on ? "border-noir ring-2 ring-noir/10" : "border-neutral-300 opacity-45 grayscale hover:opacity-70"
                }`}
              >
                <input
                  type="checkbox"
                  name="competitions"
                  value={code}
                  checked={on}
                  onChange={(e) => setChecked((c) => (e.target.checked ? [...c, code] : c.filter((x) => x !== code)))}
                  className="peer sr-only"
                  aria-label={COMPETITIONS[code].label}
                />
                {logos[code] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logos[code]} alt="" className="h-full w-full object-contain" />
                ) : (
                  <span aria-hidden className={`grid h-full w-full place-items-center rounded-xl font-display text-3xl font-bold text-white ${COMPETITIONS[code].bgClass}`}>
                    {TILE_SHORT[code] ?? code.slice(0, 3)}
                  </span>
                )}
                <span
                  aria-hidden
                  className={`absolute -right-2 -top-2 grid h-7 w-7 place-items-center rounded-full text-sm font-bold text-white shadow ${on ? "bg-rouge" : "hidden"}`}
                >
                  ✓
                </span>
                <span className="pointer-events-none absolute inset-0 rounded-2xl peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-noir" />
              </label>
            );
          return (
            <label
              key={code}
              title={frozen ? "Compétition commencée depuis la création de la ligue : choix figé jusqu’à la fin de la saison" : undefined}
              className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 transition-colors ${frozen ? "cursor-not-allowed opacity-60" : "cursor-pointer"} ${
                on ? "border-noir bg-neutral-50 font-semibold" : "border-neutral-300 text-neutral-500"
              }`}
            >
              <input
                type="checkbox"
                name="competitions"
                value={code}
                checked={on}
                disabled={frozen}
                onChange={(e) => setChecked((c) => (e.target.checked ? [...c, code] : c.filter((x) => x !== code)))}
                className="sr-only"
              />
              {/* une case désactivée n'est pas envoyée : on renvoie son état figé */}
              {frozen && on && <input type="hidden" name="competitions" value={code} />}
              <CompetitionBadge code={code} logo={logos[code]} />
              {COMPETITIONS[code].label}
              <span aria-hidden className={on ? "text-rouge" : "text-transparent"}>✓</span>
              {frozen && (
                <svg aria-label="verrouillée" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="text-neutral-500">
                  <rect x="5" y="11" width="14" height="10" rx="2" />
                  <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                </svg>
              )}
            </label>
          );
        })}
      </div>
      {checked.length === 0 && <p className="mt-1 text-xs text-orange-700">Coche au moins une compétition.</p>}
      <p className="mt-1 text-xs text-neutral-500">Seuls les matchs de ces compétitions comptent dans le classement de la ligue.</p>
      {locked.length > 0 && (
        <p className="mt-1 text-xs text-neutral-500">
          🔒 Une compétition dont un match a commencé depuis la création de la ligue est figée (cochée ou non) jusqu’au dernier match de la saison.
        </p>
      )}
    </fieldset>
  );
}
