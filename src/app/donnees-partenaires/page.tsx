import type { Metadata } from "next";
import { PageTitle } from "@/components/PageTitle";
import { EditableTile } from "@/components/EditableTile";

export const metadata: Metadata = { title: "Données et partenaires" };

/** « Donnée | Source », une par ligne. */
const parseList = (src: string) =>
  src
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const i = l.indexOf("|");
      return i < 0 ? ([l, ""] as const) : ([l.slice(0, i).trim(), l.slice(i + 1).trim()] as const);
    });

export default function PartnersPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <PageTitle className="font-display text-4xl font-bold uppercase tracking-wide text-rouge sm:text-5xl">Données et partenaires</PageTitle>
      <EditableTile id="info.partenaires" as="div" className="card">
        {(t) => (
          <ul className="divide-y divide-neutral-100 text-sm">
            {parseList(t.raw("list")).map(([what, who], i) => (
              <li key={i} className="flex flex-wrap items-baseline justify-between gap-2 py-2">
                <span className="text-neutral-700">{what}</span>
                <span className="font-semibold">{who}</span>
              </li>
            ))}
          </ul>
        )}
      </EditableTile>
    </div>
  );
}
