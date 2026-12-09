# Mettre le site en ligne — guide pas à pas

Ce guide explique comment publier **F1 Pronos** pour que tes participants y accèdent depuis leur navigateur, et comment l'exploiter ensuite (compte administrateur, synchronisation, sauvegardes, dépannage).

> **Avant de commencer** : tout ce qui suit n'a pas pu être testé de bout en bout par l'assistant qui a écrit le code (pas d'accès à Internet ni à tes comptes). Les étapes 0 et 7 servent justement à vérifier chaque maillon. Si une étape échoue, copie le message d'erreur complet (sans secrets) pour le faire corriger.

## Vue d'ensemble

| Élément | Rôle | Service proposé (gratuit pour un petit groupe) |
|---|---|---|
| Le site (pages + API) | Ce que voient les participants | **Vercel** |
| La base de données | Comptes, pronostics, scores | **Neon** (PostgreSQL) |
| Le code source | Mise à jour automatique du site | **GitHub** (dépôt privé) |
| La tâche automatique | Récupère les résultats, calcule les points, envoie les rappels (toutes les 15 min) | **GitHub Actions** (ou cron-job.org) |
| Les e-mails | Mot de passe oublié, rappels | Ton adresse e-mail (**SMTP**) |

Les offres gratuites ont des limites (stockage, nombre d'exécutions) qui changent : vérifie-les sur les sites des services avant de t'engager.

---

## Étape 0 — Vérifier le projet sur ton PC

Dans le dossier du projet (`C:\xampp\f1-pronostics`) :

```
npm install
npm test
npm run build
```

- `npm test` doit afficher `fail 0`.
- `npm run build` utilise ton fichier `.env` : ta base de développement doit donc être joignable pendant la construction.
- Vérifie que le dossier `prisma\migrations` existe et contient un sous-dossier par modification de la base (init, sync, sprint, deadlines…) : ce sont eux qui créeront les tables de la base de production. Ils doivent être envoyés sur GitHub (ils ne sont pas ignorés par `.gitignore`).
- Lance `npx prisma migrate dev` : tu dois lire « Already in sync » (ou « Your database is now in sync »). S'il te propose de nommer une nouvelle migration, c'est qu'une modification du schéma n'avait pas encore été enregistrée : donne-lui un nom (par exemple `rattrapage`), il la crée, et elle partira avec le reste.
- Si une simulation de résultats est active (Administration > Simulation), annule-la avant la mise en ligne.
- `npm run build` construit le site comme le fera Vercel. **S'il affiche une erreur (souvent une erreur de typage), ne déploie pas** : colle l'erreur pour la faire corriger. C'est l'étape la plus importante pour éviter une mauvaise surprise en ligne.

## Étape 1 — Créer la base de production (Neon)

Utilise une base **distincte** de celle de développement : tes essais locaux (rappels, comptes de test) ne doivent pas toucher les vraies données.

1. Sur neon.tech, crée un **nouveau projet** (nom : `f1-pronostics-prod`). Choisis une région en Europe (par exemple Francfort).
2. Clique sur **Connect** et copie l'adresse de connexion (elle commence par `postgresql://`). **Désactive l'option « Pooled connection »** pour obtenir l'adresse directe.
3. Garde cette adresse de côté : ce sera `DATABASE_URL` en production. Elle contient un mot de passe : ne la partage pas.

## Étape 2 — Publier le code sur GitHub

1. Installe **Git** (git-scm.com) et crée un compte sur github.com.
2. Sur GitHub, crée un dépôt **privé** vide (par exemple `f1-pronostics`), sans README.
3. Vérifie que le fichier `.gitignore` est bien présent à la racine du projet : il empêche d'envoyer `.env` (tes secrets) et `node_modules`.
4. Dans un terminal, dans le dossier du projet :

```
git init
git add .
git commit -m "Première version"
git branch -M main
git remote add origin https://github.com/TON-COMPTE/f1-pronostics.git
git push -u origin main
```

5. **Contrôle important** : sur la page GitHub du dépôt, vérifie qu'aucun fichier `.env` n'apparaît. S'il y en a un, supprime le dépôt, change tous tes secrets et recommence.

## Étape 3 — Déployer sur Vercel

1. Sur vercel.com, connecte-toi avec ton compte GitHub, puis **Add New… > Project** et importe le dépôt.
2. Vercel détecte Next.js. Ne change pas les commandes : il utilise automatiquement le script `vercel-build`, qui **applique les migrations de la base** puis construit le site.
3. Avant de cliquer sur **Deploy**, ajoute les **variables d'environnement** (section *Environment Variables*) :

| Variable | Valeur |
|---|---|
| `DATABASE_URL` | l'adresse Neon de l'étape 1 |
| `AUTH_SECRET` | un secret aléatoire (voir ci-dessous) |
| `CRON_SECRET` | un autre secret aléatoire |
| `APP_URL` | l'adresse du site, par exemple `https://f1-pronostics.vercel.app` (à compléter après le premier déploiement) |
| `ADMIN_EMAIL` | l'adresse e-mail avec laquelle **tu** créeras ton compte administrateur |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | ceux de ton `.env` actuel (voir le guide e-mail) |

Pour générer un secret : `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Génère-en **de nouveaux** pour la production, différents de ceux de ton PC.

**Ne renseigne pas** `SEASON_OVERRIDE` (ni l'ancienne variable `SEASON`) : la saison suit l'année toute seule.

4. Clique sur **Deploy**. Au bout de quelques minutes, Vercel donne l'adresse du site.
5. Si tu avais mis une valeur provisoire dans `APP_URL`, corrige-la avec la vraie adresse (*Settings > Environment Variables*), puis **Redeploy**.

Le fichier `vercel.json` place les fonctions à Paris pour rester proches de la base : vérifie que ta base Neon est bien en Europe.

## Étape 4 — Premier démarrage

1. **Crée ton compte administrateur** : ouvre `https://TON-SITE/inscription` et inscris-toi avec **exactement** l'adresse `ADMIN_EMAIL`. Ce compte reçoit automatiquement le rôle administrateur. Fais-le **avant** de communiquer l'adresse du site, car l'adresse e-mail n'est pas vérifiée.
   - Si le compte existait déjà avec un autre rôle : dans Neon, onglet *SQL Editor*, exécute
     `UPDATE "User" SET role = 'ADMIN' WHERE email = 'ton-adresse@exemple.fr';`
2. **Lance la première synchronisation** (calendrier, pilotes, résultats) depuis PowerShell, en remplaçant le secret et l'adresse :

```
Invoke-RestMethod -Headers @{Authorization="Bearer TON_CRON_SECRET"} "https://TON-SITE/api/cron/sync?force=1"
```

   Tu peux aussi le faire depuis **Administration > Synchronisation > Lancer la synchronisation maintenant**.
3. Recharge la page d'accueil : les Grands Prix doivent apparaître.

## Étape 5 — Synchronisation automatique (toutes les 15 minutes)

Sans cette étape, **ni les résultats, ni les points, ni les rappels ne se mettent à jour tout seuls**.

**Option A (recommandée) : cron-job.org**, gratuit, horaires réguliers, et sans consommer de minutes GitHub.
1. Crée un compte sur cron-job.org puis une nouvelle tâche (« Create cronjob »).
2. URL : `https://TON-SITE/api/cron/sync` ; fréquence : toutes les 15 minutes.
3. Dans les options avancées, ajoute l'en-tête `Authorization` avec la valeur `Bearer TON_CRON_SECRET` (le même `CRON_SECRET` que sur Vercel), et si possible un délai d'attente de 60 secondes.
4. Active la notification en cas d'échec, enregistre, puis lance un test : la réponse doit être un petit texte JSON commençant par `{"ok":true`.
5. Désactive ou supprime le workflow GitHub `.github/workflows/sync.yml` (onglet Actions, « sync-resultats », menu `…`, « Disable workflow ») pour ne pas lancer deux synchronisations.
(Vérifie sur leur site la présentation exacte des options.)

**Option B — GitHub Actions** (le fichier `.github/workflows/sync.yml` est dans le projet) :
1. Sur GitHub : **Settings > Secrets and variables > Actions > New repository secret**.
2. Crée `SITE_URL` (l'adresse du site, sans `/` à la fin) et `CRON_SECRET` (identique à celui de Vercel).
3. Onglet **Actions** : lance une fois « sync-resultats » avec **Run workflow** et vérifie qu'il est vert.

Attention : une exécution toutes les 15 minutes représente environ 2 900 exécutions par mois, chacune comptée au minimum 1 minute, ce qui peut dépasser le quota gratuit des dépôts privés (vérifie le quota actuel sur GitHub). Si tu choisis cette option, passe le `cron` du fichier à toutes les 30 minutes (`*/30 * * * *`). GitHub peut aussi retarder les exécutions de plusieurs minutes, et désactive les tâches planifiées d'un dépôt **public** sans activité depuis 60 jours.

> Le **Plan gratuit de Vercel** n'accepte que des tâches planifiées peu fréquentes : c'est pour cela qu'on passe par GitHub Actions ou cron-job.org.

## Étape 6 — Vérifier les e-mails

1. Sur le site en ligne, utilise « Mot de passe oublié ? » avec l'adresse d'un compte de test.
2. Le message doit arriver (regarde les indésirables). Sinon, regarde **Vercel > Logs** : une erreur « Échec d'envoi d'e-mail » donne la cause.

## Étape 7 — Liste de contrôle avant d'inviter les participants

- [ ] `https://TON-SITE` s'affiche, avec le calendrier.
- [ ] Mon compte administrateur existe et le menu affiche « Administration ».
- [ ] Un compte de test peut s'inscrire, saisir des pronostics et les modifier.
- [ ] La page `/regles` affiche le bon barème.
- [ ] L'exécution « sync-resultats » est verte dans GitHub Actions.
- [ ] Un e-mail « mot de passe oublié » arrive.
- [ ] Le fichier `.env` n'est pas dans GitHub.
- [ ] Les secrets de production sont différents de ceux de développement.

Supprime ensuite les comptes de test dans **Administration > Participants**.

---

## Mettre à jour le site

1. Modifie le code sur ton PC et teste avec `npm test` et `npm run build`.
2. Envoie la modification :

```
git add .
git commit -m "Description de la modification"
git push
```

3. Vercel redéploie automatiquement. Si la modification change la base de données (nouvelle migration), elle est appliquée au moment du déploiement. Si le déploiement échoue, l'ancienne version reste en ligne.

## Sauvegardes

- Neon conserve un historique de restauration limité dans le temps (vérifie la durée de ton offre dans la console Neon, rubrique *Restore*).
- En plus, fais une sauvegarde manuelle **avant chaque changement important** et régulièrement (par exemple chaque mois). Avec les outils PostgreSQL installés sur ton PC :

```
pg_dump "ADRESSE_DATABASE_URL" -Fc -f sauvegarde-2026-10-18.dump
```

- Pour restaurer dans une base vide : `pg_restore -d "ADRESSE_BASE_VIDE" sauvegarde-2026-10-18.dump`.
- Une sauvegarde contient des données personnelles (e-mails) : garde-la privée, ne la mets jamais sur GitHub (les fichiers `.dump` sont ignorés par `.gitignore`).

## Procédures d'exploitation

**Relancer une synchronisation** : *Administration > Synchronisation > Lancer la synchronisation maintenant*. Le journal en dessous affiche les erreurs. Un résultat absent ou incomplet n'écrase jamais l'existant.

**Corriger un résultat** : *Administration > Résultats* : saisis les premières positions ; les points et le classement sont recalculés, et la synchronisation automatique ne l'écrasera plus (bouton pour la réactiver).

**Rouvrir ou fermer une session** : *Administration > Dates limites*.

**Modifier le barème** : *Administration > Barème* (le recalcul de tous les scores de la saison est automatique). La page `/regles` se met à jour.

**Nouvelle saison** : rien à faire. Le 1er janvier à 00h00 (heure de Paris) le site passe à la nouvelle année ; le calendrier de la nouvelle saison est récupéré par la synchronisation dès que la source le publie. Les saisons passées restent consultables (onglets « Saison »).

**Changer de fournisseur de données** : toute la communication avec la source est dans `src/lib/jolpica.ts` (récupération et lecture des données) et `src/lib/sync.ts` (enregistrement). Un autre fournisseur doit simplement produire les mêmes structures (`ParsedRace`, `ParsedDriver`, résultats classés par position). Adapte `fetchJson`, les fonctions `parse…` et leurs tests dans `tests/jolpica.test.ts`. L'adresse de l'API se règle avec la variable `JOLPICA_BASE_URL`.

**Changer un secret** (`AUTH_SECRET`, `CRON_SECRET`, mot de passe SMTP) : modifie-le dans Vercel (et dans les secrets GitHub pour `CRON_SECRET`), puis **Redeploy**. Changer `AUTH_SECRET` déconnecte tout le monde.

## Dépannage

| Symptôme | Cause probable | Que faire |
|---|---|---|
| Le déploiement échoue à la construction | Erreur de typage ou variable manquante | Ouvre le journal de construction sur Vercel et lance `npm run build` sur ton PC pour reproduire |
| `Environment variable not found: DATABASE_URL` | Variable non définie pour l'environnement « Production » | Ajoute-la dans Vercel, puis Redeploy |
| `Can't reach database server` | Mauvaise adresse, base en pause ou `sslmode` retiré | Recopie l'adresse Neon ; la base se réveille à la première requête |
| Page 500 après connexion | `AUTH_SECRET` absent | Ajoute-le et redéploie |
| « Calendrier pas encore disponible » | Première synchronisation non faite | Lance-la (étape 4) |
| Erreur 401 sur `/api/cron/sync` | Secret différent de `CRON_SECRET` | Recopie le secret sans guillemets ni espace |
| Les résultats ne se mettent pas à jour | Tâche GitHub Actions absente ou en échec | Onglet Actions du dépôt ; regarde le journal dans *Administration > Synchronisation* |
| Pas de rappels envoyés | Tâche automatique absente, SMTP en erreur, ou rappels désactivés par le joueur | Vérifie l'étape 5 puis les journaux Vercel |
| `/admin` affiche « introuvable » | Compte non administrateur | Voir l'étape 4 (`ADMIN_EMAIL`) |
| Les e-mails arrivent dans les indésirables | Envoi depuis une adresse ordinaire | Normal au début ; demande aux joueurs de marquer « Pas un spam » |
| Un chargement de page est très lent le matin | Base Neon gratuite en veille | Premier chargement lent, les suivants sont rapides |

## Sécurité et données personnelles

- Les mots de passe sont enregistrés hachés (jamais en clair) ; les liens de réinitialisation expirent au bout d'une heure et ne servent qu'une fois.
- Les pronostics des autres joueurs ne sont jamais envoyés au navigateur avant le début de la session.
- Données conservées : e-mail, pseudo, mot de passe haché, pronostics, scores, date d'inscription. L'e-mail n'est jamais visible des autres participants.
- Un participant qui demande l'effacement de ses données peut être supprimé dans **Administration > Participants** (ses pronostics et scores sont effacés avec).
- Ce guide n'est pas un avis juridique : si le site dépasse un cercle d'amis, ajoute une page de confidentialité avec un contact et vérifie les obligations qui s'appliquent.
- Le logo « F1 » est une marque déposée de Formula One : prévu pour un usage privé entre amis ; remplace `public/f1-logo.png` par ton propre logo si le site devient public.

## Notifications de rappel sur mobile (Web Push)

Une notification est envoyée **1 h avant la clôture de chaque session** (qualifications, sprint, course) aux joueurs qui ont activé les notifications sur leur appareil **et** dont le pronostic de cette session n'est pas saisi. Une seule notification par joueur et par session. Les e-mails de rappel existants continuent de fonctionner.

1. **Générer les clés** (une seule fois) : `node scripts/vapid-keys.mjs`. Il affiche `VAPID_PUBLIC_KEY` et `VAPID_PRIVATE_KEY`.
2. **Les enregistrer** : dans `.env` (test en local) et dans Vercel > Settings > Environment Variables (production), puis **redéployer**. `VAPID_SUBJECT` est facultatif (par défaut : `mailto:` + `ADMIN_EMAIL`). Ne partage jamais la clé privée.
3. **Base de données** : `npx prisma migrate dev --name push` (deux nouvelles tables : appareils abonnés et rappels déjà envoyés).
4. **La tâche planifiée** (cron-job.org, toutes les 15 minutes) envoie les notifications : rien de plus à configurer.
5. **Chaque joueur** active les notifications dans **Mon profil > Notifications** (bouton « Activer », puis « Envoyer un test »).
   - Android : fonctionne dans Chrome, même sans installer l'appli.
   - iPhone / iPad (iOS 16.4 ou plus) : l'appli doit d'abord être **installée sur l'écran d'accueil** (page `/installer`) et ouverte depuis son icône.

Dépannage : si rien n'arrive, vérifie dans l'ordre que les deux clés sont bien dans Vercel (et redéployé), que « Envoyer un test » fonctionne, que la tâche cron répond `"push"` dans sa réponse JSON, et que le téléphone n'est pas en mode « Ne pas déranger ».
