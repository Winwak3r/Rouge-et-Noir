"use client";

import { useActionState, useEffect, useState } from "react";
import { buyTriskellItemAction } from "@/app/actions/triskells";
import type { AdminState } from "@/app/actions/admin";

/** Achat d'un article : un clic ouvre les choix (trésor et ligue, lieu d'envoi), puis confirmation. */
export function BuyForm({
  itemId,
  itemName,
  cost,
  kind,
  leagues,
  treasures,
  defaultDetails,
  sizes,
  onDone,
}: {
  itemId: string;
  itemName: string;
  cost: string;
  kind: "bonus" | "draw" | "gift" | "cosmetic";
  leagues?: { id: string; name: string }[];
  treasures?: { kind: string; name: string }[];
  defaultDetails?: string;
  /** Maillot : types et tailles (« Junior - 10 ans », « Adulte - M »…) */
  sizes?: string[];
  /** Appelé une fois l'achat enregistré */
  onDone?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<AdminState, FormData>(buyTriskellItemAction, {});
  useEffect(() => {
    if (state.message) onDone?.();
  }, [state.message]); // eslint-disable-line react-hooks/exhaustive-deps

  if (state.message) {
    return (
      <p role="status" className="rounded-lg bg-green-100 px-3 py-2 text-sm text-green-800">
        ✓ {state.message}
      </p>
    );
  }
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn-primary w-full">
        Échanger contre {cost}
      </button>
    );
  }
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm(`Dépenser ${cost} pour « ${itemName} » ?`)) e.preventDefault();
      }}
      className="space-y-3"
    >
      <input type="hidden" name="item" value={itemId} />
      {kind === "bonus" && (
        <>
          <label className="block text-sm">
            <span className="label">Trésor</span>
            <select name="bonusKind" className="input" required>
              {treasures?.map((t) => (
                <option key={t.kind} value={t.kind}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="label">Dans la ligue</span>
            <select name="leagueId" className="input" required>
              {leagues?.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </label>
        </>
      )}
      {sizes && (
        <label className="block text-sm">
          <span className="label">Type et taille du maillot</span>
          <select name="size" className="input" required defaultValue="">
            <option value="" disabled>
              Choisir…
            </option>
            <optgroup label="Junior">
              {sizes.filter((s) => s.startsWith("Junior")).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </optgroup>
            <optgroup label="Adulte">
              {sizes.filter((s) => s.startsWith("Adulte")).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </optgroup>
          </select>
        </label>
      )}
      {kind === "gift" && (
        <label className="block text-sm">
          <span className="label">Où recevoir ton cadeau ?</span>
          <textarea
            name="details"
            rows={3}
            maxLength={400}
            required
            defaultValue={defaultDetails}
            className="input"
            placeholder="Nom, adresse ou point de retrait La Poste… ou « remise en main propre à Rennes »"
          />
          <span className="mt-1 block text-xs text-neutral-500">Repris de « Mon compte › Mes coordonnées », modifiable ici.</span>
        </label>
      )}
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className="btn-primary flex-1">
          {pending ? "Un instant…" : `Confirmer (${cost})`}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="btn-secondary">
          Annuler
        </button>
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
    </form>
  );
}
