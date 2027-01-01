"use client";

import { useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { COMPETITIONS, type CompetitionCode } from "@/lib/competitions";

const MEDAL: Record<number, string> = { 1: "#C9A24A", 2: "#B6BCC4", 3: "#A86B45" };
const SHORT: Record<string, string> = { LIGUE_1: "L1", EUROPA_LEAGUE: "EL", COUPE_DE_FRANCE: "CDF" };
/** « Les potes du RP » → « LP » */
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /[\p{L}\d]/u.test(w) && !/^(le|la|les|de|du|des|d’|l’)$/i.test(w))
    .slice(0, 2)
    .map((w) => w.replace(/^[^\p{L}\d]+/u, "")[0] ?? "")
    .join("") || name.slice(0, 2);
const place = (rank: number) => (rank === 0 ? "Dernier" : rank === 1 ? "1er" : `${rank}e`);
const longDay = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, d)),
  );
};

/**
 * Récapitulatif d'une ligue avant sa création : photo, nom, description, compétitions, durée et récompenses.
 * « Modifier » revient au formulaire, « Valider » crée la ligue.
 */
export function LeagueRecap({
  data,
  photo,
  rewardPhotos,
  logos = {},
  withRewards,
  pending,
  onEdit,
  onConfirm,
}: {
  data: FormData;
  photo: string | null;
  rewardPhotos: Record<string, File>;
  logos?: Partial<Record<CompetitionCode, string>>;
  withRewards: boolean;
  pending: boolean;
  onEdit: () => void;
  onConfirm: () => void;
}) {
  const get = (k: string) => String(data.get(k) ?? "").trim();
  const name = get("name");
  const description = get("description");
  const comps = data.getAll("competitions").map(String) as CompetitionCode[];
  const partial = get("duration") === "partial";
  const rewards = [
    ...Array.from({ length: 10 }, (_, i) => ({ rank: i + 1, slot: String(i + 1), text: get(`reward_${i + 1}`) })),
    { rank: 0, slot: "last", text: get("reward_last") },
  ].filter((r) => r.text);
  const urls = useMemo(() => Object.fromEntries(Object.entries(rewardPhotos).map(([k, f]) => [k, URL.createObjectURL(f)])), [rewardPhotos]);
  useEffect(() => () => Object.values(urls).forEach((u) => URL.revokeObjectURL(u)), [urls]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !pending && onEdit();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onEdit, pending]);

  const label = "text-[11px] font-bold uppercase tracking-[0.08em] text-neutral-500";

  return createPortal(
    <div role="dialog" aria-modal="true" aria-labelledby="league-recap-title" className="fixed inset-0 z-[90] flex items-end justify-center bg-black/60 p-3 backdrop-blur-sm sm:items-center">
      <div className="flex max-h-[92svh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-surface shadow-2xl">
        <div className="overflow-y-auto overscroll-contain px-5 pb-4 pt-5 sm:px-7 sm:pt-7">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-rouge">Récapitulatif</p>
          <h2 id="league-recap-title" className="sr-only">
            Récapitulatif de la ligue {name}
          </h2>

          {/* Identité de la ligue */}
          <div className="mt-3 flex items-center gap-4">
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo} alt="" className="h-20 w-20 shrink-0 rounded-full object-cover shadow-md ring-2 ring-white" />
            ) : (
              <span aria-hidden className="grid h-20 w-20 shrink-0 place-items-center rounded-full bg-rouge font-display text-3xl font-bold uppercase text-white shadow-md">
                {initials(name)}
              </span>
            )}
            <div className="min-w-0">
              <p className="break-words font-display text-3xl font-bold uppercase leading-none tracking-wide">{name}</p>
              {description ? (
                <p className="mt-1.5 text-sm italic text-neutral-600">{description}</p>
              ) : (
                <p className="mt-1.5 text-sm italic text-neutral-400">Sans description</p>
              )}
              {!photo && <p className="mt-1 text-xs text-neutral-400">Sans photo</p>}
            </div>
          </div>

          <dl className="mt-6 divide-y divide-neutral-200 border-y border-neutral-200">
            {/* Compétitions */}
            <div className="grid gap-2 py-4 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:items-center">
              <dt className={label}>Compétitions</dt>
              {/* Logos seuls, comme dans la création : même taille, sur une seule ligne */}
              <dd className="flex flex-nowrap gap-2">
                {comps.map((c) => (
                  <span
                    key={c}
                    title={COMPETITIONS[c].label}
                    className="relative block h-14 w-14 shrink-0 rounded-xl border-2 border-[#111111] bg-[#ffffff] shadow-sm"
                  >
                    <span className="sr-only">{COMPETITIONS[c].label}</span>
                    {logos[c] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={logos[c]} alt="" className="absolute inset-1.5 h-[calc(100%-0.75rem)] w-[calc(100%-0.75rem)] object-contain" />
                    ) : (
                      <span aria-hidden className={`absolute inset-1 grid place-items-center rounded-lg font-display text-lg font-bold text-white ${COMPETITIONS[c].bgClass}`}>
                        {SHORT[c]}
                      </span>
                    )}
                  </span>
                ))}
              </dd>
            </div>

            {/* Durée */}
            <div className="grid gap-1 py-4 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:items-start">
              <dt className={label}>Durée</dt>
              <dd className="text-sm">
                {partial ? (
                  <>
                    <p className="font-semibold">Jusqu’au {longDay(get("endsOn"))}</p>
                    <p className="text-neutral-600">
                      <strong className="text-rouge">
                        {get("endsMatches")} match{Number(get("endsMatches")) > 1 ? "s" : ""} minimum
                      </strong>
                      {get("endsLast") ? ` · dernier match : ${get("endsLast")}` : ""}
                    </p>
                  </>
                ) : (
                  <p className="font-semibold">Jusqu’à la fin de la saison</p>
                )}
              </dd>
            </div>

            {/* Récompenses */}
            {withRewards && (
              <div className="grid gap-2 py-4 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:items-start">
                <dt className={label}>Récompenses</dt>
                <dd>
                  {rewards.length === 0 ? (
                    <p className="text-sm text-neutral-500">Aucune récompense</p>
                  ) : (
                    <ul className="space-y-1.5">
                      {rewards.map((r) => (
                        <li key={r.slot} className="flex items-center gap-2.5 text-sm">
                          <span
                            className={`grid h-7 min-w-[3.25rem] shrink-0 place-items-center rounded-md px-1.5 font-display text-sm font-bold uppercase leading-none ${
                              r.rank === 0 ? "bg-rouge text-white" : MEDAL[r.rank] ? "text-white" : "bg-neutral-100 text-neutral-700"
                            }`}
                            style={MEDAL[r.rank] ? { backgroundColor: MEDAL[r.rank] } : undefined}
                          >
                            {place(r.rank)}
                          </span>
                          <span className="min-w-0 flex-1">{r.text}</span>
                          {urls[r.slot] && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={urls[r.slot]} alt="" className="h-9 w-12 shrink-0 rounded-md object-cover ring-1 ring-neutral-200" />
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </dd>
              </div>
            )}
          </dl>
          <p className="mt-3 text-xs text-neutral-500">Tu deviens administrateur de la ligue : tu pourras inviter tes amis dès sa création.</p>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-neutral-200 px-5 py-3 sm:px-7">
          <button type="button" onClick={onEdit} disabled={pending} className="btn-secondary">
            Modifier
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={pending}
            className="inline-flex items-center justify-center rounded-xl bg-rouge px-6 py-2.5 font-bold text-white shadow-md shadow-rouge/30 transition-colors hover:bg-rouge-fonce disabled:opacity-60"
          >
            {pending ? "Création…" : "Valider"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
