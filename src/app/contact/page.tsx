import type { Metadata } from "next";
import { CONTACT_EMAIL, CONTACT_MAILTO } from "@/lib/site-info";
import { PageTitle } from "@/components/PageTitle";
import { EditableTile } from "@/components/EditableTile";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <PageTitle className="font-display text-4xl font-bold uppercase tracking-wide text-rouge sm:text-5xl">Contact</PageTitle>
      <EditableTile id="info.contact" as="div" className="card space-y-2 text-sm">
        {(t) => (
          <>
            {t.rich("intro", "text-neutral-700")}
            <a href={CONTACT_MAILTO} className="font-semibold text-rouge underline-offset-2 hover:underline">
              {CONTACT_EMAIL}
            </a>
          </>
        )}
      </EditableTile>
    </div>
  );
}
