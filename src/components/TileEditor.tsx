"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { saveSiteTextAction } from "@/app/actions/site-texts";

interface Field {
  name: string;
  label: string;
  value: string;
  original: string;
  inline: boolean;
}

/** Petit crayon en haut à droite d'une tuile (administrateurs du site) et sa fenêtre de modification des textes. */
export function TileEditor({ id, name, fields, vars }: { id: string; name: string; fields: Field[]; vars: { name: string; desc: string }[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Modifier les textes : ${name}`}
        title="Modifier les textes"
        className="absolute -right-2 -top-2 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full border border-neutral-200 bg-surface text-neutral-500 shadow-md transition-colors hover:border-rouge hover:text-rouge focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rouge"
      >
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
        </svg>
      </button>
      {open && <EditorDialog id={id} name={name} fields={fields} vars={vars} onClose={() => setOpen(false)} />}
    </>
  );
}

function EditorDialog({
  id,
  name,
  fields,
  vars,
  onClose,
}: {
  id: string;
  name: string;
  fields: Field[];
  vars: { name: string; desc: string }[];
  onClose: () => void;
}) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(fields.map((f) => [f.name, f.value])));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const focused = useRef<{ name: string; el: HTMLInputElement | HTMLTextAreaElement } | null>(null);
  const dirty = fields.some((f) => values[f.name] !== f.value);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const set = (n: string, v: string) => setValues((s) => ({ ...s, [n]: v }));

  /** Insère {variable} à l'emplacement du curseur, dans le dernier champ utilisé. */
  const insertVar = (v: string) => {
    const f = focused.current ?? null;
    const target = f?.name ?? fields.find((x) => !x.inline)?.name ?? fields[0]?.name;
    if (!target) return;
    const token = `{${v}}`;
    const cur = values[target] ?? "";
    const start = f?.el.selectionStart ?? cur.length;
    const end = f?.el.selectionEnd ?? cur.length;
    set(target, cur.slice(0, start) + token + cur.slice(end));
    requestAnimationFrame(() => {
      if (!f) return;
      f.el.focus();
      f.el.setSelectionRange(start + token.length, start + token.length);
    });
  };

  const save = () => {
    setError(null);
    startTransition(async () => {
      const res = await saveSiteTextAction(id, values);
      if (res.error) {
        setError(res.error);
        return;
      }
      onClose();
      router.refresh();
    });
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Modifier les textes : ${name}`}
      className="fixed inset-0 z-[300] flex items-end justify-center bg-black/55 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && !dirty && onClose()}
    >
      <div className="pickers-dialog flex max-h-[92dvh] w-full flex-col rounded-t-2xl bg-surface shadow-2xl sm:max-w-2xl sm:rounded-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-neutral-200 px-5 py-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500">Modifier les textes</p>
            <h2 className="font-display text-xl font-bold uppercase tracking-wide">{name}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-noir"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {fields.map((f) => {
            const changed = values[f.name] !== f.original;
            const common = {
              id: `txt-${id}-${f.name}`,
              value: values[f.name] ?? "",
              onFocus: (e: { currentTarget: HTMLInputElement | HTMLTextAreaElement }) => (focused.current = { name: f.name, el: e.currentTarget }),
            };
            return (
              <div key={f.name}>
                <div className="mb-1 flex items-baseline justify-between gap-2">
                  <label htmlFor={common.id} className="label mb-0">
                    {f.label}
                  </label>
                  {changed && (
                    <button type="button" onClick={() => set(f.name, f.original)} className="shrink-0 text-xs font-semibold text-neutral-500 underline-offset-2 hover:text-rouge hover:underline">
                      Texte d’origine
                    </button>
                  )}
                </div>
                {f.inline ? (
                  <input {...common} type="text" className="input" onChange={(e) => set(f.name, e.target.value)} />
                ) : (
                  <textarea
                    {...common}
                    rows={Math.min(14, Math.max(3, Math.ceil((values[f.name] ?? "").length / 70) + (values[f.name] ?? "").split("\n").length))}
                    className="input min-h-[5rem] resize-y text-sm leading-relaxed"
                    onChange={(e) => set(f.name, e.target.value)}
                  />
                )}
              </div>
            );
          })}

          {vars.length > 0 && (
            <div className="rounded-xl bg-neutral-50 p-3 ring-1 ring-neutral-200">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-neutral-500">Valeurs automatiques (clic = insérer)</p>
              <ul className="space-y-1.5">
                {vars.map((v) => (
                  <li key={v.name} className="flex flex-wrap items-baseline gap-x-2 text-xs text-neutral-600">
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => insertVar(v.name)}
                      className="rounded-md bg-surface px-1.5 py-0.5 font-mono text-[11px] font-semibold text-rouge ring-1 ring-neutral-300 hover:ring-rouge"
                    >
                      {`{${v.name}}`}
                    </button>
                    <span>{v.desc}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="text-xs text-neutral-500">
            Mise en forme : <code>**gras**</code>, <code>*italique*</code> · une ligne vide crée un nouveau paragraphe · une ligne qui commence par{" "}
            <code>- </code> devient une puce.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200 px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => setValues(Object.fromEntries(fields.map((f) => [f.name, f.original])))}
            className="text-sm font-semibold text-neutral-500 underline-offset-2 hover:text-rouge hover:underline"
          >
            Tout remettre d’origine
          </button>
          <div className="flex items-center gap-2">
            {error && <span className="text-sm font-semibold text-red-600">{error}</span>}
            <button type="button" onClick={onClose} className="btn-secondary">
              Annuler
            </button>
            <button type="button" onClick={save} disabled={pending || !dirty} className="btn-primary disabled:opacity-50">
              {pending ? "Enregistrement…" : "Enregistrer"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
