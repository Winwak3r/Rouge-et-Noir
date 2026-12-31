import { ActionForm } from "@/components/ActionForm";
import { PageTitle } from "@/components/PageTitle";
import { SponsorLogo } from "@/components/SponsorLogo";
import { saveAdSlotAction, savePartnerSplashAction, saveRecapPartnerAction, setAdsEnabledAction } from "@/app/actions/admin";
import { recapPartner } from "@/lib/recap-partner";
import { SLOT_TEXT, adSlots } from "@/lib/ad-slots";
import { GeneralRewardImageUpload } from "@/components/GeneralRewardImageUpload";
import { partnerSplash } from "@/lib/partner-splash";
import { SLOTS, SPONSORS, adsEnabled, type SlotId } from "@/lib/sponsors";

export default async function PartnersAdminPage() {
  const on = await adsEnabled();
  const splash = await partnerSplash();
  const slots = await adSlots();
  const recap = await recapPartner();
  return (
    <div className="space-y-6">
      <div>
        <PageTitle className="page-title">Partenaires</PageTitle>
        <p className="mt-1 text-sm text-neutral-600">
          Emplacements publicitaires du site. Au départ, ce sont des entreprises <strong>fictives</strong>, pour essayer les
          emplacements : remplace-les par les vrais annonceurs ci-dessous. Chaque emplacement est réservé à un seul partenaire,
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
        <h2 className="font-display text-xl font-bold uppercase tracking-wide">Animation de fin de match</h2>
        <p className="text-sm text-neutral-600">
          Après « Coup de sifflet final », le logo complet du partenaire apparaît 3 secondes en grand avec une ligne de texte,
          puis se range en bas de l’écran des résultats. L’animation est sur fond noir : le logo doit être prévu pour le thème
          sombre. Masqué aussi quand les emplacements sont masqués.
        </p>
        <ActionForm action={saveRecapPartnerAction} submits={[{ label: "Enregistrer" }]} className="space-y-3">
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" name="enabled" defaultChecked={recap.enabled} className="h-4 w-4 accent-rouge" />
            Activer le partenaire de l’animation de fin de match
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="label">Nom du partenaire</span>
              <input name="name" defaultValue={recap.name} maxLength={60} className="input" />
            </label>
            <label className="block text-sm">
              <span className="label">Texte (une ligne)</span>
              <input name="text" defaultValue={recap.text} maxLength={90} className="input" placeholder="ex. Le résultat vous est présenté par…" />
            </label>
            <label className="block text-sm sm:col-span-2">
              <span className="label">Lien du logo (en bas des résultats)</span>
              <input name="url" defaultValue={recap.url} maxLength={300} className="input" placeholder="https://… (vide : logo non cliquable)" />
            </label>
          </div>
        </ActionForm>
        <div className="space-y-1 rounded-lg bg-neutral-950 p-3 text-neutral-100 ring-1 ring-neutral-800">
          <p className="text-xs font-bold uppercase tracking-wide text-neutral-300">Logo complet · thème sombre (obligatoire, fond noir)</p>
          <GeneralRewardImageUpload endpoint="/api/recap-partner-logo" current={recap.logo} />
          <p className="text-[11px] text-neutral-400">Sans logo déposé, le nom du partenaire s’affiche en toutes lettres.</p>
        </div>
      </section>
      <section className="space-y-3">
        <div>
          <h2 className="font-display text-xl font-bold uppercase tracking-wide">Emplacements</h2>
          <p className="text-sm text-neutral-600">
            Un partenaire par emplacement. Sans logo déposé, le logo dessiné du partenaire fictif reste affiché tant que son nom ne
            change pas ; avec un autre nom, ce nom s’affiche en toutes lettres. Le pied de page « Nos partenaires » reprend les
            partenaires des emplacements.
          </p>
        </div>
        {(Object.keys(SLOTS) as SlotId[]).map((k) => {
          const ad = slots[k];
          return (
            <div key={k} className="card space-y-3">
              <h3 className="font-display text-lg font-bold uppercase tracking-wide">{SLOTS[k].label}</h3>
              <ActionForm action={saveAdSlotAction} submits={[{ label: "Enregistrer" }]} className="space-y-3">
                <input type="hidden" name="slot" value={k} />
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-sm">
                    <span className="label">Nom du partenaire</span>
                    <input name="name" defaultValue={ad.name} maxLength={60} required className="input" />
                  </label>
                  <label className="block text-sm">
                    <span className="label">{k === "homeBand" ? "Accroche du bandeau" : "Texte avant le logo"}</span>
                    <input name="text" defaultValue={ad.text} maxLength={120} className="input" placeholder={k === "homeBand" ? "Une phrase courte" : SLOT_TEXT[k]} />
                  </label>
                  <label className="block text-sm">
                    <span className="label">Lien de redirection</span>
                    <input name="url" defaultValue={ad.url} maxLength={300} className="input" placeholder="https://… (vide : logo non cliquable)" />
                  </label>
                  <label className="block text-sm">
                    <span className="label">Couleur principale du logo{k === "homeBand" ? " (contour du bandeau)" : ""}</span>
                    <input type="color" name="color" defaultValue={ad.color} className="h-10 w-20 cursor-pointer rounded border border-neutral-300 bg-surface p-1" />
                  </label>
                </div>
              </ActionForm>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1 rounded-lg bg-white p-3 text-neutral-900 ring-1 ring-neutral-200">
                  <p className="text-xs font-bold uppercase tracking-wide text-neutral-600">Logo · thème clair</p>
                  <GeneralRewardImageUpload endpoint={`/api/ad-logo/${k}`} current={ad.logo} />
                </div>
                <div className="space-y-1 rounded-lg bg-neutral-950 p-3 text-neutral-100 ring-1 ring-neutral-800">
                  <p className="text-xs font-bold uppercase tracking-wide text-neutral-300">Logo · thème sombre</p>
                  <GeneralRewardImageUpload endpoint={`/api/ad-logo/${k}?theme=dark`} current={ad.logoDark} />
                  <p className="text-[11px] text-neutral-400">Sans logo pour le thème sombre, celui du thème clair est utilisé.</p>
                </div>
                <div className="space-y-1 rounded-lg bg-white p-3 text-neutral-900 ring-1 ring-neutral-200">
                  <p className="text-xs font-bold uppercase tracking-wide text-neutral-600">Logo complet · pied de page · thème clair</p>
                  <GeneralRewardImageUpload endpoint={`/api/ad-logo/${k}?kind=full`} current={ad.fullLogo} />
                </div>
                <div className="space-y-1 rounded-lg bg-neutral-950 p-3 text-neutral-100 ring-1 ring-neutral-800">
                  <p className="text-xs font-bold uppercase tracking-wide text-neutral-300">Logo complet · pied de page · thème sombre</p>
                  <GeneralRewardImageUpload endpoint={`/api/ad-logo/${k}?kind=full&theme=dark`} current={ad.fullLogoDark} />
                  <p className="text-[11px] text-neutral-400">Logo avec le nom, affiché dans « Nos partenaires ». Sans logo complet, le logo ci-dessus est utilisé.</p>
                </div>
              </div>
              {!ad.logo && !ad.logoDark && ad.name === SPONSORS[ad.fake].name && (
                <p className="flex items-center gap-2 text-xs text-neutral-500">
                  Logo actuel (fictif) : <SponsorLogo id={ad.fake} className="h-6 w-auto text-noir" />
                </p>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}
