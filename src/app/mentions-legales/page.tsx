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
      {/* Données personnelles (RGPD) : lien direct /mentions-legales#donnees-personnelles */}
      <EditableTile id="info.donnees" as="section" className="card scroll-mt-24 space-y-3" htmlId="donnees-personnelles">
        {(t) => (
          <>
            <h2 className="font-display text-2xl font-bold uppercase tracking-wide">{t.inline("title")}</h2>
            {t.rich("body", "text-sm leading-relaxed text-neutral-700", "list-disc space-y-1.5 pl-5")}
          </>
        )}
      </EditableTile>
    </div>
  );
}
