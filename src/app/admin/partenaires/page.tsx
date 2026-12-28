import { ActionForm } from "@/components/ActionForm";
import { PageTitle } from "@/components/PageTitle";
import { SponsorLogo } from "@/components/SponsorLogo";
import { setAdsEnabledAction } from "@/app/actions/admin";
import { SLOTS, SPONSORS, adsEnabled, type SlotId } from "@/lib/sponsors";

export default async function PartnersAdminPage() {
  const on = await adsEnabled();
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
