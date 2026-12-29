import { ActionForm } from "@/components/ActionForm";
import { PageTitle } from "@/components/PageTitle";
import { PrizesPreview } from "@/components/PodiumPrizes";
import { saveGeneralRewardsAction } from "@/app/actions/admin";
import { generalRewards, prizesOf } from "@/lib/general-rewards";
import { GeneralRewardImageUpload } from "@/components/GeneralRewardImageUpload";

export default async function GeneralRewardsAdminPage() {
  const r = await generalRewards();
  return (
    <div className="space-y-6">
      <div>
        <PageTitle className="page-title">Récompenses</PageTitle>
        <p className="mt-1 text-sm text-neutral-600">
          Lots de fin de saison du Général R&amp;N, affichés sous le podium de « Mes Ligues » avec le commerce qui les offre.
          Un clic sur un lot ouvre la fiche du commerce (présentation, adresse, avantage joueurs, lien). Une place sans lot ni
          commerce n’est pas affichée. Une image déposée est enregistrée tout de suite.
        </p>
      </div>
      <section className="space-y-2">
        <h2 className="font-display text-xl font-bold uppercase tracking-wide">Aperçu</h2>
        <PrizesPreview prizes={prizesOf(r)} />
      </section>
      <ActionForm action={saveGeneralRewardsAction} submits={[{ label: "Enregistrer" }]} className="card space-y-4">
        {/* titre et accroche de l'ancien bandeau : conservés tels quels */}
        <input type="hidden" name="heading" value={r.heading} />
        <input type="hidden" name="intro" value={r.intro} />
        {r.places.map((p, i) => (
          <fieldset key={i} className="space-y-2 rounded-lg border border-neutral-200 p-3">
            <legend className="px-1 font-display text-lg font-bold uppercase">{i === 0 ? "1er" : `${i + 1}e`}</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="label">Commerce (« Offert par »)</span>
                <input name={`partner${i}`} defaultValue={p.partner} maxLength={60} className="input" placeholder="Le Studio — Maxime Lefeuvre" />
              </label>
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
              <label className="block text-sm sm:col-span-2">
                <span className="label">Présentation du commerce (fiche)</span>
                <textarea name={`about${i}`} defaultValue={p.about} maxLength={280} rows={2} className="input" placeholder="Salon de coiffure homme au cœur de Rennes…" />
              </label>
              <label className="block text-sm">
                <span className="label">Adresse</span>
                <input name={`address${i}`} defaultValue={p.address} maxLength={140} className="input" placeholder="12 rue de la Soif, 35000 Rennes" />
              </label>
              <label className="block text-sm">
                <span className="label">Avantage joueurs (facultatif)</span>
                <input name={`perk${i}`} defaultValue={p.perk} maxLength={120} className="input" placeholder="−10 % avec le code ROUGEETNOIR" />
              </label>
            </div>
            <GeneralRewardImageUpload slot={String(i + 1)} current={p.picture} inputId={`picture${i}`} />
          </fieldset>
        ))}
      </ActionForm>
    </div>
  );
}
