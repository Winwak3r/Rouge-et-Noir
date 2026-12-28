import { ActionForm } from "@/components/ActionForm";
import { PageTitle } from "@/components/PageTitle";
import { GeneralRewardsBanner } from "@/components/GeneralRewardsBanner";
import { saveGeneralRewardsAction } from "@/app/actions/admin";
import { generalRewards } from "@/lib/general-rewards";
import { GeneralRewardImageUpload } from "@/components/GeneralRewardImageUpload";

export default async function GeneralRewardsAdminPage() {
  const r = await generalRewards();
  return (
    <div className="space-y-6">
      <div>
        <PageTitle className="page-title">Récompenses</PageTitle>
        <p className="mt-1 text-sm text-neutral-600">
          Bandeau du Général R&amp;N dans « Mes Ligues » : les lots de la saison et les commerces participants. Une place sans
          lot n’est pas affichée ; un bouton n’apparaît que si un lien est saisi. Une image déposée est enregistrée tout de suite.
        </p>
      </div>
      <section className="space-y-2">
        <h2 className="font-display text-xl font-bold uppercase tracking-wide">Aperçu</h2>
        <GeneralRewardsBanner rewards={r} />
      </section>
      <ActionForm action={saveGeneralRewardsAction} submits={[{ label: "Enregistrer" }]} className="card space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="label">Titre du bandeau</span>
            <input name="heading" defaultValue={r.heading} maxLength={60} className="input" />
          </label>
          <label className="block text-sm">
            <span className="label">Phrase d’accroche</span>
            <input name="intro" defaultValue={r.intro} maxLength={160} className="input" />
          </label>
        </div>
        {r.places.map((p, i) => (
          <fieldset key={i} className="space-y-2 rounded-lg border border-neutral-200 p-3">
            <legend className="px-1 font-display text-lg font-bold uppercase">{i === 0 ? "1er" : `${i + 1}e`}</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="label">Lot</span>
                <input name={`title${i}`} defaultValue={p.title} maxLength={80} className="input" placeholder="Un maillot du Stade Rennais" />
              </label>
              <label className="block text-sm">
                <span className="label">Illustration (émoji, adresse d’une image, ou image déposée ci-dessous)</span>
                <input id={`picture${i}`} name={`picture${i}`} defaultValue={p.picture} maxLength={300} className="input" placeholder="👕 ou https://…/photo.png" />
              </label>
              <label className="block text-sm">
                <span className="label">Texte du bouton</span>
                <input name={`cta${i}`} defaultValue={p.cta} maxLength={40} className="input" placeholder="Découvrir le commerce" />
              </label>
              <label className="block text-sm">
                <span className="label">Lien du commerce</span>
                <input name={`url${i}`} defaultValue={p.url} maxLength={300} className="input" placeholder="https://…" />
              </label>
            </div>
            <GeneralRewardImageUpload slot={String(i + 1)} current={p.picture} inputId={`picture${i}`} />
          </fieldset>
        ))}
      </ActionForm>
    </div>
  );
}
