import type { Metadata } from "next";
import { PageTitle } from "@/components/PageTitle";
import { EditableTile } from "@/components/EditableTile";

export const metadata: Metadata = { title: "Mentions légales" };

export default function LegalPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <PageTitle className="font-display text-4xl font-bold uppercase tracking-wide text-rouge sm:text-5xl">Mentions légales</PageTitle>
      <EditableTile id="info.mentions" as="div">
        {(t) => t.rich("body", "text-sm leading-relaxed text-neutral-700")}
      </EditableTile>
    </div>
  );
}
