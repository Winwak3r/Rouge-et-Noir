import { updateInstagramAction } from "@/app/actions/admin";
import { ActionForm } from "@/components/ActionForm";
import { PageTitle } from "@/components/PageTitle";
import { instagramUrl } from "@/lib/social";

/** Les partenaires › Instagram : lien de l'icône « Suivez-nous ! » du pied de page. */
export default async function AdminInstagramPage() {
  const instagram = await instagramUrl();
  return (
    <div className="space-y-6">
      <PageTitle className="page-title">Instagram</PageTitle>
      <section className="card space-y-3">
        <h2 className="font-display text-xl font-bold uppercase tracking-wide">Instagram (pied de page)</h2>
        <p className="text-sm text-neutral-600">Lien de l’icône « Suivez-nous ! » en bas de chaque page. Laisse vide pour masquer l’icône.</p>
        <ActionForm action={updateInstagramAction} className="flex max-w-xl flex-wrap items-center gap-2" submits={[{ label: "Enregistrer" }]}>
          <input
            name="instagram"
            defaultValue={instagram ?? ""}
            placeholder="https://www.instagram.com/rougeetnoir ou @rougeetnoir"
            aria-label="Lien Instagram"
            className="input min-w-0 flex-1"
          />
        </ActionForm>
      </section>
    </div>
  );
}
