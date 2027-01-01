"use client";

import { useActionState, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { buyTriskellItemAction } from "@/app/actions/triskells";
import type { AdminState } from "@/app/actions/admin";

const CONTACT = "admin@rougeetnoir-pronostics.fr";

/**
 * Commande d'un cadeau, dans une fenêtre en trois temps :
 *  1. les choix : où recevoir le cadeau ; maillot : taille et flocage (un nom ou un joueur de l'effectif) ;
 *  2. le résumé et « Confirmer la commande » ;
 *  3. « Commande validée ».
 */
export function GiftOrder({
  itemId,
  itemName,
  cost,
  defaultDetails,
  sizes,
  players,
  onDone,
}: {
  itemId: string;
  itemName: string;
  cost: string;
  defaultDetails?: string;
  /** Maillot : tailles proposées */
  sizes?: string[];
  /** Maillot : joueurs du Stade Rennais pour le flocage */
  players?: { id: string; name: string; number: number | null }[];
  onDone?: () => void;
}) {
  const jersey = !!sizes;
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"form" | "summary">("form");
  const [details, setDetails] = useState(defaultDetails ?? "");
  const [size, setSize] = useState("");
  const [flockType, setFlockType] = useState<"player" | "name">("player");
  const [flockPlayer, setFlockPlayer] = useState("");
  const [flockName, setFlockName] = useState("");
  const [flockNumber, setFlockNumber] = useState("");
  const [err, setErr] = useState("");
  const [state, action, pending] = useActionState<AdminState, FormData>(buyTriskellItemAction, {});

  useEffect(() => {
    if (state.message) onDone?.();
  }, [state.message]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (state.error) setStep("form");
  }, [state.error]);
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const player = players?.find((p) => p.id === flockPlayer);
  const flockLabel = flockType === "player" ? (player ? `${player.name}${player.number != null ? ` · n° ${player.number}` : ""}` : "") : `${flockName.toUpperCase()}${flockNumber ? ` · n° ${flockNumber}` : ""}`;

  const validate = () => {
    if (details.trim().length < 5) return "Indique où recevoir ton cadeau (point de retrait, adresse ou remise en main propre).";
    if (jersey && !size) return "Choisis la taille du maillot.";
    if (jersey && flockType === "player" && !flockPlayer) return "Choisis un joueur pour le flocage.";
    if (jersey && flockType === "name" && !/^[A-Za-zÀ-ÖØ-öø-ÿ' .-]{1,12}$/.test(flockName.trim())) return "Nom de flocage : 12 lettres au maximum.";
    if (jersey && flockType === "name" && flockNumber && !/^\d{1,2}$/.test(flockNumber)) return "Numéro de flocage : de 0 à 99.";
    return "";
  };

  const button = (
    <button
      type="button"
      onClick={() => {
        setOpen(true);
        setStep("form");
      }}
      className="btn-primary w-full"
    >
      Échanger contre {cost}
    </button>
  );
  if (!open) return state.message ? <p className="rounded-lg bg-green-100 px-3 py-2 text-sm text-green-800">✓ Commande validée</p> : button;

  const done = !!state.message;
  const dialog = (
    <div className="fixed inset-0 z-[150] flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Commander : ${itemName}`}
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-[var(--color-surface)] p-5 shadow-2xl sm:rounded-2xl"
      >
        {done ? (
          // 3. Commande validée
          <div className="space-y-3 py-4 text-center">
            <p className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-green-600 text-3xl text-white">✓</p>
            <p className="font-display text-3xl font-bold uppercase tracking-wide">Commande validée</p>
            <p className="text-[11px] leading-snug text-neutral-500">
              Pour toute modification de commande, contactez-nous à l’adresse{" "}
              <a href={`mailto:${CONTACT}`} className="underline">
                {CONTACT}
              </a>
            </p>
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary mx-auto">
              Fermer
            </button>
          </div>
        ) : step === "form" ? (
          // 1. Les choix
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-display text-2xl font-bold uppercase tracking-wide">{itemName}</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Fermer" className="text-2xl leading-none text-neutral-500">
                ×
              </button>
            </div>
            <label className="block text-sm">
              <span className="label">Où recevoir ton cadeau ?</span>
              <textarea
                rows={3}
                maxLength={400}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                className="input"
                placeholder="Nom, adresse ou point de retrait La Poste… ou « remise en main propre à Rennes »"
              />
              <span className="mt-1 block text-xs text-neutral-500">Repris de « Mon compte › Mes coordonnées », modifiable ici.</span>
            </label>
            {jersey && (
              <>
                <label className="block text-sm">
                  <span className="label">Taille</span>
                  <select value={size} onChange={(e) => setSize(e.target.value)} className="input">
                    <option value="" disabled>
                      Choisir…
                    </option>
                    {(["Junior", "Adulte"] as const).map((g) => (
                      <optgroup key={g} label={g}>
                        {sizes!.filter((s) => s.startsWith(g)).map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </label>
                <fieldset className="space-y-2 text-sm">
                  <legend className="label">Flocage</legend>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        ["player", "Ajouter un joueur"],
                        ["name", "Ajouter un nom"],
                      ] as const
                    ).map(([v, l]) => (
                      <button
                        key={v}
                        type="button"
                        aria-pressed={flockType === v}
                        onClick={() => setFlockType(v)}
                        className={`rounded-lg border-2 px-3 py-2 font-semibold transition-colors ${flockType === v ? "border-rouge bg-rouge text-white" : "border-neutral-300"}`}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                  {flockType === "player" ? (
                    <select value={flockPlayer} onChange={(e) => setFlockPlayer(e.target.value)} className="input" aria-label="Joueur du Stade Rennais">
                      <option value="" disabled>
                        Choisir un joueur du Stade Rennais…
                      </option>
                      {players?.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.number != null ? `${p.number} · ` : ""}
                          {p.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="grid grid-cols-[minmax(0,1fr)_6rem] gap-2">
                      <input value={flockName} onChange={(e) => setFlockName(e.target.value)} maxLength={12} placeholder="Nom (12 lettres max.)" className="input uppercase" aria-label="Nom à floquer" />
                      <input
                        value={flockNumber}
                        onChange={(e) => setFlockNumber(e.target.value.replace(/\D/g, "").slice(0, 2))}
                        inputMode="numeric"
                        placeholder="N°"
                        className="input"
                        aria-label="Numéro (facultatif)"
                      />
                    </div>
                  )}
                </fieldset>
              </>
            )}
            {(err || state.error) && (
              <p role="alert" className="text-sm text-red-700">
                {err || state.error}
              </p>
            )}
            <button
              type="button"
              onClick={() => {
                const e = validate();
                setErr(e);
                if (!e) setStep("summary");
              }}
              className="btn-primary w-full"
            >
              Valider
            </button>
          </div>
        ) : (
          // 2. Résumé et confirmation
          <form action={action} className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-display text-2xl font-bold uppercase tracking-wide">Résumé de la commande</h2>
              <button type="button" onClick={() => setOpen(false)} disabled={pending} aria-label="Fermer" className="text-2xl leading-none text-neutral-500">
                ×
              </button>
            </div>
            <dl className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 text-sm">
              {[
                ["Cadeau", itemName],
                ...(jersey ? [["Taille", size], ["Flocage", flockLabel]] : []),
                ["Livraison", details.trim()],
                ["Prix", cost],
              ].map(([k, v]) => (
                <div key={k} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-2 px-3 py-2">
                  <dt className="text-neutral-500">{k}</dt>
                  <dd className="whitespace-pre-line font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
            <input type="hidden" name="item" value={itemId} />
            <input type="hidden" name="details" value={details.trim()} />
            {jersey && (
              <>
                <input type="hidden" name="size" value={size} />
                <input type="hidden" name="flockType" value={flockType} />
                <input type="hidden" name="flockPlayer" value={flockPlayer} />
                <input type="hidden" name="flockName" value={flockName.trim()} />
                <input type="hidden" name="flockNumber" value={flockNumber} />
              </>
            )}
            <div className="flex gap-2">
              <button type="submit" disabled={pending} className="btn-primary flex-1">
                {pending ? "Un instant…" : "Confirmer la commande"}
              </button>
              <button type="button" onClick={() => setStep("form")} disabled={pending} className="btn-secondary">
                Modifier
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
  return (
    <>
      {button}
      {createPortal(dialog, document.body)}
    </>
  );
}
