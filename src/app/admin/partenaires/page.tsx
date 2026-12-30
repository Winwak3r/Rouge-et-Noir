import { ActionForm } from "@/components/ActionForm";
import { PageTitle } from "@/components/PageTitle";
import { SponsorLogo } from "@/components/SponsorLogo";
import { savePartnerSplashAction, setAdsEnabledAction } from "@/app/actions/admin";
import { GeneralRewardImageUpload } from "@/components/GeneralRewardImageUpload";
import { partnerSplash } from "@/lib/partner-splash";
import { SLOTS, SPONSORS, adsEnabled, type SlotId } from "@/lib/sponsors";

export default async function PartnersAdminPage() {
  const on = await adsEnabled();
  const splash = await partnerSplash();
  return (
    <div className="space-y-6">
      <div>
        <PageTitle className="page-title">Partenaires</PageTitle>
        <p className="mt-1 text-sm text-neutral-600">
          Emplacements publicitaires du site. Les logos actuels sont ceux d’entreprises <strong>fictives</strong>, pour essayer
          les emplacements : ils seront remplacés par les vrais annonceurs. Chaque emplacement est réservé à un seul partenaire,
          toujours signalé comme tel, sans animation ni fenêtre surgissante.
        </p>
      </div>
      <ActionForm action={setAdsEnabledAction} submits={[{ label: on ? "Masquer les emplacements" : "Afficher les emplacements", value: on ? "off" : "on" }]} className="card space-y-3">
        <p className="text-sm">
          État : <strong>{on ? "affichés pour tous les joueurs" : "masqués"}</strong>
        </p>
      </ActionForm>
      <section className="card space-y-3">
        <h2 className="font-display text-xl font-bold uppercase tracking-wide">Écran de chargement partenaire</h2>
        <p className="text-sm text-neutral-600">
          Plein écran, une fois par visite, avant l’accès au site : logo du partenaire et logo Rouge &amp; Noir, mention
          « Partenaire », texte et barre de chargement de 5 secondes. Le site n’apparaît qu’à la fin. Un clic sur les logos
          ouvre le site du partenaire (si un lien est saisi). Masqué aussi quand les emplacements sont masqués.
        </p>
        <ActionForm action={savePartnerSplashAction} submits={[{ label: "Enregistrer" }]} className="space-y-3">
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" name="enabled" defaultChecked={splash.enabled} className="h-4 w-4 accent-rouge" />
            Activer l’écran de chargement partenaire
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="label">Nom du partenaire</span>
              <input name="name" defaultValue={splash.name} maxLength={60} className="input" />
            </label>
            <label className="block text-sm">
              <span className="label">Lien de redirection</span>
              <input name="url" defaultValue={splash.url} maxLength={300} className="input" placeholder="https://… (vide : pas de redirection)" />
            </label>
            <label className="block text-sm sm:col-span-2">
              <span className="label">Texte</span>
              <input name="text" defaultValue={splash.text} maxLength={140} className="input" />
            </label>
          </div>
        </ActionForm>
        <div className="space-y-1">
          <p className="label text-sm">Logo du partenaire</p>
          {!splash.logo && !splash.logoDark && (
            <p className="flex items-center gap-2 text-xs text-neutral-500">
              Sans logo déposé : <SponsorLogo id="kafe" className="h-6 w-auto text-noir" /> (fictif)
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1 rounded-lg bg-white p-3 text-neutral-900 ring-1 ring-neutral-200">
              <p className="text-xs font-bold uppercase tracking-wide text-neutral-600">Thème clair (fond blanc)</p>
              <GeneralRewardImageUpload endpoint="/api/partner-logo" current={splash.logo} />
            </div>
            <div className="space-y-1 rounded-lg bg-neutral-950 p-3 text-neutral-100 ring-1 ring-neutral-800">
              <p className="text-xs font-bold uppercase tracking-wide text-neutral-300">Thème sombre (fond noir)</p>
              <GeneralRewardImageUpload endpoint="/api/partner-logo?theme=dark" current={splash.logoDark} />
              <p className="text-[11px] text-neutral-400">Sans logo pour le thème sombre, celui du thème clair est utilisé.</p>
            </div>
          </div>
        </div>
      </section>
      <section className="card space-y-3">
        <h2 className="font-display text-xl font-bold uppercase tracking-wide">Emplacements</h2>
        <ul className="divide-y divide-neutral-200">
          {(Object.keys(SLOTS) as SlotId[]).map((k) => (
            <li key={k} className="flex flex-wrap items-center justify-between gap-3 py-2 text-sm">
              <span className="font-semibold">{SLOTS[k].label}</span>
              <span className="flex items-center gap-2 text-noir">
                <SponsorLogo id={SLOTS[k].sponsor} className="h-7 w-auto" />
              </span>
            </li>
          ))}
          <li className="flex flex-wrap items-center justify-between gap-3 py-2 text-sm">
            <span className="font-semibold">Pied de page · Nos partenaires</span>
            <span className="text-neutral-600">Tous ({Object.keys(SPONSORS).length})</span>
          </li>
        </ul>
      </section>
    </div>
  );
}
