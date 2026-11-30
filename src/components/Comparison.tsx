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

function Points({ n }: { n: number | null }) {
  if (n === null) return null;
  return <span className={`font-bold tabular-nums ${n > 0 ? "text-green-700" : n < 0 ? "text-rouge" : "text-neutral-500"}`}>{pts(n)}</span>;
}

const Sep = () => (
  <span aria-hidden className="text-neutral-400">
    ·
  </span>
);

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
          <li key={r.userId} className="px-3 py-2 text-sm">
            <Link
              href={`/joueur/${r.userId}`}
              className="flex min-w-0 items-center gap-2 rounded font-semibold hover:underline focus-visible:outline-2 focus-visible:outline-noir"
              title={`Voir le profil de ${r.pseudo}`}
            >
              <Avatar userId={r.userId} pseudo={r.pseudo} at={r.avatarAt} size={24} />
              <span className="truncate">{r.pseudo}</span>
              {r.mine && <span className="text-xs font-normal text-rouge">(moi)</span>}
            </Link>
            {detailed ? (
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 pl-8 text-xs">
                <span className="inline-flex items-center gap-1">
                  <span className="text-neutral-500">Score :</span>
                  {r.score ? <Chip tone={r.score.tone}>{r.score.label}</Chip> : <em className="text-neutral-400">aucun</em>}
                  <Points n={r.scorePoints} />
                </span>
                <Sep />
                <span className="inline-flex min-w-0 items-center gap-1">
                  <span className="text-neutral-500">Buteur :</span>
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
                {r.bonus && (
                  <>
                    <Sep />
                    <span className="inline-flex items-center gap-1" title={BONUS_INFO[r.bonus.kind].name}>
                      <BonusIcon kind={r.bonus.kind} size={18} />
                      <span className="sr-only">{BONUS_INFO[r.bonus.kind].name}</span>
                      <Points n={r.bonus.points} />
                    </span>
                  </>
                )}
                <span className="ml-auto inline-flex items-center gap-1 whitespace-nowrap">
                  <span className="font-semibold uppercase text-neutral-500">Total =</span>
                  <strong className="text-sm tabular-nums text-green-700">{r.total === null ? "—" : `${r.total} pt${Math.abs(r.total) > 1 ? "s" : ""}`}</strong>
                  {live && r.provisional && r.total !== null && (
                    <span className="rounded bg-rouge px-1 py-px text-[10px] font-semibold uppercase text-white" title="Points calculés sur le score actuel">
                      live
                    </span>
                  )}
                </span>
              </div>
            ) : (
              <div className="mt-1 flex gap-3 pl-8 text-xs">
                <Status label="Score" s={r.status} />
                <Status label="Buteur" s={r.scorerStatus} />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
