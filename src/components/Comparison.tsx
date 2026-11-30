"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { ChipTone, CompRow, RowStatus } from "@/lib/match-view";
import { Avatar } from "./Avatar";
import { BonusIcon } from "./BonusIcon";
import { BONUS_INFO } from "@/lib/scoring/bonus";

// Vert : exact · vert clair : bon écart · jaune : bon vainqueur · rouge : faux
// Pastille avant le score / le buteur — vert éclatant : exact · vert normal : bon écart · vert clair : bon vainqueur · rouge : faux
const DOT: Record<ChipTone, string | null> = {
  exact: "#00C853",
  diff: "#66BB6A",
  outcome: "#B9E4BB",
  wrong: "#E53935",
  neutral: null,
};
const DOT_TITLE: Record<ChipTone, string> = {
  exact: "Exact",
  diff: "Bon écart",
  outcome: "Bon vainqueur",
  wrong: "Faux",
  neutral: "",
};
const STATUS: Record<RowStatus, { text: string; cls: string; title: string }> = {
  ok: { text: "OK", cls: "text-green-700", title: "Pronostic saisi" },
  todo: { text: "AC", cls: "text-amber-700", title: "À compléter" },
  missing: { text: "—", cls: "text-neutral-400", title: "Non saisi" },
};

function Status({ label, s }: { label: string; s: RowStatus }) {
  const st = STATUS[s];
  return (
    <span>
      <span className="text-neutral-500">{label} : </span>
      <span className={`font-semibold ${st.cls}`} title={st.title}>
        {st.text}
      </span>
    </span>
  );
}

const pts = (n: number | null) => (n === null ? "" : `${n > 0 ? "+" : ""}${n}`);

/** Pastille colorée (exact / bon écart / bon vainqueur / faux) puis le texte du choix. */
function Chip({ tone, children }: { tone: ChipTone; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap font-semibold">
      {DOT[tone] && (
        <span
          role="img"
          aria-label={DOT_TITLE[tone]}
          title={DOT_TITLE[tone]}
          className="inline-block h-2 w-2 shrink-0 rounded-full ring-1 ring-black/10"
          style={{ backgroundColor: DOT[tone]! }}
        />
      )}
      {children}
    </span>
  );
}

/** Points dans une pastille : « +2 pts » (vert), « +0 pt » (gris), « −1 pt » (rouge) */
function Points({ n }: { n: number | null }) {
  if (n === null) return null;
  const cls = n > 0 ? "bg-green-100 text-green-800" : n < 0 ? "bg-red-100 text-red-800" : "bg-neutral-100 text-neutral-600";
  return (
    <span className={`whitespace-nowrap rounded px-1.5 py-px text-[11px] font-bold tabular-nums ${cls}`}>
      {n >= 0 ? "+" : "−"}
      {Math.abs(n)} pt{Math.abs(n) > 1 ? "s" : ""}
    </span>
  );
}


/**
 * « Pronostics et points » : une ligne par joueur. Match en cours ou terminé : directement sous le pseudo,
 * « Score : 2 - 1 +2 · Buteur : M. Camara (3) +3 · [trésor] +2 · TOTAL = 7 pts ». Avant le match : OK / AC.
 */
export function Comparison({ rows, live = false }: { rows: CompRow[]; live?: boolean }) {
  return (
    <ul data-stagger className="divide-y divide-neutral-200 overflow-hidden rounded-lg border border-neutral-200 bg-surface">
      {rows.map((r) => {
        const detailed = r.visible && (r.score !== null || r.total !== null);
        return (
          <li
            key={r.userId}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-3 py-2 text-sm sm:flex sm:flex-nowrap sm:gap-3"
          >
            {/* PC : tout sur la ligne du pseudo · téléphone : pseudo, puis Score / Buteur à gauche et trésor + total à droite */}
            <Link
              href={`/joueur/${r.userId}`}
              className="col-start-1 row-start-1 flex min-w-0 items-center gap-2 rounded font-semibold hover:underline focus-visible:outline-2 focus-visible:outline-noir sm:w-44 sm:shrink-0"
              title={`Voir le profil de ${r.pseudo}`}
            >
              <Avatar userId={r.userId} pseudo={r.pseudo} at={r.avatarAt} size={24} />
              <span className="truncate">{r.pseudo}</span>
              {r.mine && <span className="text-xs font-normal text-rouge">(moi)</span>}
            </Link>
            {detailed ? (
              <>
                <span className="col-start-1 row-start-2 inline-flex min-w-0 items-center gap-1 text-xs">
                  <span className="text-neutral-500">Score :</span>
                  {r.score ? <Chip tone={r.score.tone}>{r.score.label}</Chip> : <em className="text-neutral-400">aucun</em>}
                  <Points n={r.scorePoints} />
                </span>
                <span className="col-start-1 row-start-3 inline-flex min-w-0 items-center gap-1 text-xs">
                  <span className="shrink-0 text-neutral-500">Buteur :</span>
                  {r.scorer ? (
                    <Chip tone={r.scorer.tone}>
                      <span className="sm:hidden">{r.scorer.shortLabel}</span>
                      <span className="hidden sm:inline">{r.scorer.label}</span>
                    </Chip>
                  ) : (
                    <em className="text-neutral-400">aucun</em>
                  )}
                  <Points n={r.scorer ? r.scorerPoints : null} />
                </span>
                {/* Trésor : téléphone, à droite entre Score et Buteur ; PC, juste avant le total */}
                {r.bonus && (
                  <span
                    className="col-start-2 row-span-2 row-start-2 inline-flex items-center justify-self-end gap-1 text-xs sm:ml-auto"
                    title={BONUS_INFO[r.bonus.kind].name}
                  >
                    <BonusIcon kind={r.bonus.kind} size={20} />
                    <span className="sr-only">{BONUS_INFO[r.bonus.kind].name}</span>
                    <Points n={r.bonus.points} />
                  </span>
                )}
                {/* Total : téléphone, sur la ligne du pseudo tout à droite ; PC, en bout de ligne */}
                <span className={`col-start-2 row-start-1 inline-flex items-center justify-self-end gap-1 whitespace-nowrap text-xs ${r.bonus ? "" : "sm:ml-auto"}`}>
                    <span className="font-semibold text-neutral-500">Total</span>
                    {/* Couleurs fixes (pas de remappage du thème sombre) : blanc sur vert foncé, gris ou rouge */}
                    <strong
                      className="rounded-md px-2 py-0.5 font-display text-base leading-none tabular-nums text-white"
                      style={{ backgroundColor: r.total === null ? "#737373" : r.total > 0 ? "#0B6B39" : r.total < 0 ? "#B3261E" : "#525252" }}
                    >
                      {r.total === null ? "—" : `${r.total} pt${Math.abs(r.total) > 1 ? "s" : ""}`}
                    </strong>
                    {live && r.provisional && r.total !== null && (
                      <span className="rounded bg-rouge px-1 py-px text-[10px] font-semibold uppercase text-white" title="Points calculés sur le score actuel">
                        live
                      </span>
                    )}
                </span>
              </>
            ) : (
              <span className="col-span-2 flex gap-3 text-xs sm:col-span-1">
                <Status label="Score" s={r.status} />
                <Status label="Buteur" s={r.scorerStatus} />
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
