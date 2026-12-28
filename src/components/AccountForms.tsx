"use client";

import { useActionState } from "react";
import { resendVerificationAction, setMyEmailRemindersAction, setPushPrefsAction, updateContactAction, type FormState } from "@/app/actions/auth";

/** Bandeau « confirme ton adresse e-mail » avec renvoi du lien. */
export function VerifyEmailBanner({ email }: { email: string }) {
  const [state, action, pending] = useActionState<FormState>(resendVerificationAction, {});
  return (
    <div className="border-b border-amber-300 bg-amber-100 px-3 py-2 text-center text-xs text-amber-800 sm:text-sm">
      <form action={action} className="inline">
        Confirme ton adresse e-mail : un lien a été envoyé à <strong>{email}</strong>.{" "}
        <button disabled={pending} className="font-semibold underline underline-offset-2">
          {pending ? "Envoi…" : "Renvoyer le lien"}
        </button>
        {state.success && <span className="ml-2 font-medium">{state.success}</span>}
        {state.error && <span className="ml-2 font-medium text-red-700">{state.error}</span>}
      </form>
    </div>
  );
}

/** Case « rappel par e-mail 2 h avant le match ». */
export function EmailRemindersForm({ enabled, verified }: { enabled: boolean; verified: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(setMyEmailRemindersAction, {});
  return (
    <form action={action} className="space-y-2 text-sm">
      <label className="flex items-start gap-2">
        <input
          type="checkbox"
          name="emailReminders"
          defaultChecked={enabled}
          onChange={(e) => e.currentTarget.form?.requestSubmit()}
          className="mt-0.5"
        />
        <span>Recevoir un e-mail de rappel 2 h avant chaque match si mon pronostic n’est pas saisi</span>
      </label>
      {!verified && <p className="text-xs text-amber-700">Les e-mails ne partent qu’une fois ton adresse confirmée.</p>}
      {pending && <p className="text-xs text-neutral-500">Enregistrement…</p>}
      {state.success && <p className="text-xs text-green-700">{state.success}</p>}
    </form>
  );
}

/** Types de notifications reçues sur les appareils activés. */
export function PushPrefsForm({ live, prematch }: { live: boolean; prematch: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(setPushPrefsAction, {});
  const box = (name: string, checked: boolean, label: string, hint: string) => (
    <label className="flex items-start gap-2">
      <input type="checkbox" name={name} defaultChecked={checked} onChange={(e) => e.currentTarget.form?.requestSubmit()} className="mt-0.5" />
      <span>
        {label}
        <span className="block text-xs text-neutral-500">{hint}</span>
      </span>
    </label>
  );
  return (
    <form action={action} className="space-y-2 text-sm">
      {box("pushLive", live, "Pendant les matchs", "Coup d’envoi, buts, cartons rouges, mi-temps, fin du match, ton buteur remplacé ou entré en jeu")}
      {box("pushPrematch", prematch, "Avant les matchs", "La veille du match, cotes des buteurs disponibles, composition publiée")}
      {pending && <p className="text-xs text-neutral-500">Enregistrement…</p>}
      {state.success && <p className="text-xs text-green-700">{state.success}</p>}
    </form>
  );
}

/** Mes coordonnées : facultatives, pour être contacté et recevoir un cadeau remporté. */
export function ContactForm({
  firstName,
  lastName,
  phone,
  postalAddress,
}: {
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  postalAddress: string | null;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateContactAction, {});
  const field = (name: string, label: string, value: string | null, type = "text", autoComplete?: string) => (
    <label className="block">
      <span className="label">{label}</span>
      <input name={name} type={type} defaultValue={value ?? ""} autoComplete={autoComplete} maxLength={60} className="input" />
    </label>
  );
  return (
    <form action={action} className="space-y-3 text-sm">
      <p className="text-neutral-600">
        Facultatif. Ces informations servent uniquement à te contacter et à t’envoyer un cadeau remporté (boutique des
        Triskells, tirage de Noël, récompense de ligue). Seuls les administrateurs du site les voient. Laisse un champ vide
        pour l’effacer.{" "}
        <a href="/mentions-legales#donnees-personnelles" className="underline underline-offset-2">
          Données personnelles
        </a>
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {field("firstName", "Prénom", firstName, "text", "given-name")}
        {field("lastName", "Nom", lastName, "text", "family-name")}
      </div>
      {field("phone", "Téléphone", phone, "tel", "tel")}
      <label className="block">
        <span className="label">Adresse postale (pour recevoir un cadeau)</span>
        <textarea
          name="postalAddress"
          rows={3}
          maxLength={400}
          defaultValue={postalAddress ?? ""}
          autoComplete="street-address"
          placeholder={"N° et rue\nCode postal et ville"}
          className="input"
        />
        <span className="mt-1 block text-xs text-neutral-500">
          Indique aussi un point de retrait La Poste si tu préfères, ou « remise en main propre à Rennes ».
        </span>
      </label>
      <button type="submit" disabled={pending} className="btn-primary">
        {pending ? "Enregistrement…" : "Enregistrer"}
      </button>
      {state.success && <p className="text-green-700">{state.success}</p>}
      {state.error && (
        <p role="alert" className="text-red-700">
          {state.error}
        </p>
      )}
    </form>
  );
}
