# **ExamPlan** : Application de gestion et de planification des examens

**ExamPlan** est une application web dédiée à l’organisation et à la planification des sessions d’examens. Elle permet de gérer efficacement le déroulement des épreuves en définissant leur date, leur horaire, leur salle ainsi que les surveillants affectés à chaque session. L’objectif est d’assurer une organisation optimale, d’éviter les conflits de planification et de faciliter la communication grâce à des convocations claires destinées aux étudiants et aux surveillants.

Ce projet s’inscrit dans le cadre du mini-projet du module DevOps. Au-delà de l’application elle-même, l’objectif principal est de mettre en pratique les différentes étapes du cycle de vie d’un projet logiciel : développement, tests, intégration et déploiement continus, livraison et maintenance.



---

## Fonctionnalités

| Fonctionnalité | Rôle | État |
|---|---|---|
| Connexion et redirection selon le rôle | tous | OK |
| Connexion via l'API (JWT) | tous | OK |
| Menu latéral adapté à chaque rôle | tous | OK |
| Tableau de bord de la planification | administration | OK |
| Gestion des salles (capacité) | administration | OK |
| Salles reliées à l'API | administration | OK |
| Pages reliées à l'API (sessions, épreuves, calendrier, conflits, dashboard, espaces étudiant/enseignant/département) | tous | EN COURS |
| Sessions d'examens (S1, S2, rattrapage, jours ouvrés, créneaux, intervalle minimal) | administration | OK |
| Détection des conflits (étudiant, salle, surveillant) avec alertes explicites | administration | OK |
| Mesure du temps de vérification du planning | administration | OK |
| Épreuves (module, groupes, date, créneau, salles, surveillants) | administration | EN COURS |
| Convocations étudiant | étudiant | EN COURS  |
| Surveillances et indisponibilités | enseignant | EN COURS  |
| Planning officiel imprimable (PDF) | administration | EN COURS  |
| Validation du planning | responsable de département | PREVU |
| Gestion des utilisateurs | administrateur | PREVU |

---

## Architecture

```
exam-planning-app/
├── .github/workflows/ci.yml   Pipeline d'intégration continue
├── client/                    Frontend React + Vite + Tailwind
│   ├── Dockerfile             Build Vite puis service par Nginx
│   └── src/
│       ├── components/ui/     Composants réutilisables (Button, Input, Modal, Table, Alert)
│       ├── components/layout/ Cadre commun (menu latéral, barre du haut)
│       ├── context/           Authentification (AuthContext)
│       ├── pages/             Écrans de l'application
│       ├── routes/            Protection des routes par rôle
│       ├── services/          Accès aux données (API réelle ou données simulées)
│       └── utils/             Logique métier pure (rôles, menus, conflits, validations)
└── server/                    Backend Node.js + Express + MySQL
    ├── Dockerfile
    ├── src/                   Routes, middlewares, configuration
    └── tests/                 Tests du backend (Vitest + Supertest)
```



**Détection des conflits.** Le fichier `client/src/utils/conflits.js` contient des fonctions pures qui vérifient un planning :

| Règle | Type de conflit |
|---|---|
| Un groupe n'a qu'une épreuve par jour | étudiant |
| Intervalle minimal entre deux épreuves d'un même groupe (réglable par session) | étudiant |
| Une salle n'accueille qu'une épreuve à la fois | salle |
| L'effectif ne dépasse pas la capacité de la salle | salle |
| Un surveillant n'est jamais dans deux salles à la fois | surveillant |

La vérification est chronométrée (`mesurer()`) et sa durée est affichée sur la page Conflits, avec l'historique des dernières mesures.

---

## Démarrage rapide

Prérequis : Node.js 20 et npm.

```bash
git clone https://github.com/rayanee-sg/exam-planning-app.git
cd exam-planning-app/client
npm install
cp .env.example .env        # sous Windows : copy .env.example .env
npm run dev
```

Ouvrir http://localhost:5173.

| Commande (dans `client/`) | Rôle |
|---|---|
| `npm run dev` | Lance le serveur de développement |
| `npm run lint` | Vérifie le style et les erreurs du code (ESLint) |
| `npm test` | Lance les tests automatiques (Vitest) |
| `npm run build` | Construit la version de production dans `dist/` |

Configuration locale et Docker : copiez le fichier racine `.env.example` vers
`.env`, définissez `MYSQL_PASSWORD` et `MYSQL_ROOT_PASSWORD`, puis générez un
secret JWT avec `openssl rand -base64 48` et placez-le dans `JWT_SECRET`. Le
serveur local lit ce même fichier `.env`; il refuse de démarrer si le secret est
absent ou fait moins de 32 caractères. Ne renseignez pas de secret dans
`.env.example` et ne le commitez jamais.

Pour le développement local, adaptez `MYSQL_USER`, `MYSQL_HOST` et `MYSQL_PORT`
à votre instance MySQL, puis lancez `npm install` et `npm run dev` dans
`server/`. Le serveur écoute sur le port défini par `PORT` (5000 par défaut).

### API et autorisations

La route de santé est disponible sur `GET /health`. La connexion se fait sur
`POST /api/auth/login` avec `{ "identifiant": "...", "motDePasse": "..." }`;
l'identifiant peut être l'email, le numéro étudiant ou le matricule enseignant.
Les routes des ressources suivent le nom de leur table (`/api/groups`,
`/api/exam_sessions`, etc.) et acceptent les opérations `GET`, `POST`, `PATCH`
et `DELETE`. Toute route de ressource exige un Bearer token.

L'accès est refusé par défaut. Chaque opération exige une permission telle que
`groups.read` ou `exam_sessions.update`, liée à un rôle dans `role_permissions`.
Seules les affectations globales (`user_roles.department_id IS NULL`) sont
prises en charge par ces routes; les rôles départementaux nécessitent encore un
filtrage des données par département avant d'être utilisés.

Après création du schéma, provisionnez l'administrateur initial une seule fois.
Pour Docker Compose, définissez `BOOTSTRAP_ADMIN_EMAIL`,
`BOOTSTRAP_ADMIN_FIRST_NAME`, `BOOTSTRAP_ADMIN_LAST_NAME` et un
`BOOTSTRAP_ADMIN_PASSWORD` fort dans le fichier `.env`, puis suivez la section
[Lancer toute l'application avec Docker](#lancer-toute-lapplication-avec-docker).

En local, définissez ces mêmes variables dans le `.env` racine, puis exécutez
`npm run bootstrap:admin` depuis `server/`. Le bootstrap crée l'utilisateur
avec le hachage scrypt existant et accorde au rôle `admin_systeme` les seules
permissions CRUD des ressources API. Il est transactionnel et idempotent : une
réexécution pour le même administrateur ne modifie rien; il refuse d'écraser
un administrateur existant ou de promouvoir silencieusement un compte existant.
Les variables de bootstrap ne sont pas transmises au serveur web dans Compose.
Les rôles non-administrateurs peuvent être créés avec
`database/seed_api_permissions.sql`; leurs permissions doivent être accordées
explicitement.

Les créations et changements de mot de passe via `/api/users` acceptent le
champ `password`; le serveur ne permet pas d'écrire directement `password_hash`.

---

## Comptes de test

Disponibles en mode simulé (`VITE_USE_MOCK=true`).

| Identifiant | Mot de passe | Rôle | Page d'arrivée |
|---|---|---|---|
| `admin` | `admin123` | Administrateur système | /utilisateurs |
| `planif` | `test1234` | Administration (planification) | /dashboard |
| `chef.info` | `test1234` | Enseignant et chef de département | /departement |
| `Dr.bennai` | `test1234` | Enseignant | /mes-surveillances |
| `202233006501` | `test1234` | Étudiant | /mes-examens |

---

## Tests

Les tests tournent avec **Vitest**, en local (`npm test`) et dans la CI à chaque push et chaque pull request. Le frontend compte 114 tests.

Le sujet demande des **tests paramétrés sur des jeux de contraintes**. Ils sont écrits avec `it.each`, et chaque cas est nommé selon sa nature : **cas réalisable**, **cas impossible** ou **cas limite**.

| Fichier | Ce qui est testé |
|---|---|
| `client/src/utils/conflits.test.js` | Détection des conflits : chevauchement de créneaux, groupe deux fois le même jour, intervalle trop court ou exactement égal au minimum, salle réservée deux fois, effectif supérieur ou égal à la capacité, surveillant dans deux salles |
| `client/src/utils/ValidationSession.test.js` | Validation d'une session : dates, jours ouvrés, format des créneaux, intervalle |
| `client/src/services/salleService.test.js` | Validation d'une salle : capacité nulle, négative, non entière |
| `client/src/components/ui/ui.test.jsx` | Rendu des composants réutilisables |
| `client/src/utils/roles.test.js`, `menus.test.js` | Redirection et menu selon le rôle |
| `server/tests/overlap.test.js` | Chevauchement de deux épreuves (backend) |
| `server/tests/health.test.js` | Route de santé `/health` |

---

## Intégration et livraison continues

Fichier : `.github/workflows/ci.yml`. Déclenché à chaque push sur `main` ou sur une branche `feature/**`, et à chaque pull request. Un nouveau push annule l'exécution précédente de la même branche (`concurrency`), pour garder un pipeline rapide.

| Job | Quand | Étapes |
|---|---|---|
| `frontend` | toujours | `npm ci` → `npm run lint` → `npm test` → `npm run build` |
| `backend` | toujours | `npm ci` → `npm run lint` → `npm test` |
| `security` | toujours | Échoue si un fichier `.env` (autre que `.env.example`) est suivi par Git |
| `docker` | PR et branches | Vérifie que les images client et serveur se construisent |
| `publish` | merge sur `main` | Construit et publie les images sur GitHub Container Registry |

Les jobs `docker` et `publish` ne démarrent que si `frontend`, `backend` et `security` sont verts.

**Versions des images.** Chaque publication porte trois étiquettes :

- `1.0.<numéro d'exécution>` : version lisible, qui augmente à chaque livraison ;
- `sha-<commit>` : lien direct avec le commit livré ;
- `latest` : dernière version.

```
ghcr.io/rayanee-sg/exam-planning-app/client:1.0.42
ghcr.io/rayanee-sg/exam-planning-app/server:1.0.42
```

**Retour arrière (rollback).** Les anciennes versions restent disponibles : pour revenir en arrière, on relance l'image de la version précédente, par exemple `docker run -p 8080:80 ghcr.io/rayanee-sg/exam-planning-app/client:1.0.41`.

**Exemple de problème détecté.** Lors d'une résolution de conflit Git, l'étape `npm test` du job frontend a disparu du fichier `ci.yml` : les tests du frontend ne tournaient plus. Le problème a été repéré en relisant le pipeline, puis corrigé (PR #9).

---

## Docker

Chaque partie a son `Dockerfile` :

- `client/Dockerfile` : build multi-étapes, Vite construit l'application puis Nginx la sert sur le port 80 ;
- `server/Dockerfile` : image Node 20 Alpine, dépendances de production uniquement, port 5000.

Construire et lancer en local :

```bash
docker build -t examplan-client ./client
docker run -p 8080:80 examplan-client      # http://localhost:8080
```

Pour démarrer le backend avec MySQL, créez le fichier `.env` racine à partir de
`.env.example` (il est ignoré par Git) et renseignez au minimum :

```env
MYSQL_ROOT_PASSWORD=choose-a-local-root-password
MYSQL_PASSWORD=choose-a-local-app-password
JWT_SECRET=output-of-openssl-rand-base64-48
```

`JWT_SECRET` doit contenir au moins 32 caractères. La commande de génération
est `openssl rand -base64 48`; ne réutilisez pas l'exemple ci-dessus.

Puis lancez les services depuis cette même racine :

```bash
docker compose up --build
```

Compose attend que MySQL soit prêt avant de lancer le backend. Le schéma de
[`database/schema.sql`](./database/schema.sql) est appliqué automatiquement à la
première initialisation du volume `mysql_data`. Pour arrêter les services sans
supprimer les données, utilisez `docker compose down`. Le backend est disponible
sur `http://localhost:5000`.

**Rôles et permissions.** Compose n'applique que `schema.sql`. Il faut ensuite
lancer le bootstrap de l'administrateur, puis
[`database/grant_administration.sql`](./database/grant_administration.sql) : les
commandes sont dans la section
[Lancer toute l'application avec Docker](#lancer-toute-lapplication-avec-docker).

Ce script crée le rôle `administration` s'il n'existe pas, lui donne les
permissions de `admin_systeme` sauf celles sur `users`, `user_roles`,
`role_permissions`, `roles` et `permissions`, puis l'attribue aux administrateurs
système globaux. Il peut être relancé sans erreur. Sans le bootstrap préalable,
il n'accorde aucune permission.

`database/seed_api_permissions.sql` est facultatif ici : il sert à créer les
autres rôles (`resp_dept`, `enseignant`, `etudiant`).

Ou récupérer directement la dernière version publiée :

```bash
docker run -p 8080:80 ghcr.io/rayanee-sg/exam-planning-app/client:latest
```

---

## Lancer toute l'application avec Docker

Prérequis : Docker et Docker Compose. Toutes les commandes se lancent dans **Git Bash**, depuis la racine du projet.

1. Copier le fichier de configuration :

   ```bash
   cp .env.example .env
   ```

2. Remplir dans `.env` :
   - `MYSQL_ROOT_PASSWORD` et `MYSQL_PASSWORD` ;
   - `JWT_SECRET`, généré avec `openssl rand -base64 48` ;
   - `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_FIRST_NAME`, `BOOTSTRAP_ADMIN_LAST_NAME` et `BOOTSTRAP_ADMIN_PASSWORD` (8 caractères minimum).

3. Construire et démarrer la base, le serveur et le client :

   ```bash
   docker compose up --build
   ```

4. Dans un second terminal, créer l'administrateur :

   ```bash
   docker compose --profile bootstrap run --rm bootstrap
   ```

5. Donner ses permissions au rôle `administration` (le mot de passe demandé est `MYSQL_PASSWORD`) :

   ```bash
   docker compose cp database/grant_administration.sql db:/tmp/grant.sql
   docker compose exec db sh -c 'mysql -u examplan -p < /tmp/grant.sql'
   ```

6. Ouvrir http://localhost:8080 et se connecter avec l'email et le mot de passe de l'administrateur.

Les comptes de test ne fonctionnent pas ici : l'application utilise l'API réelle. Les étapes 4 et 5 ne sont à faire qu'une fois, tant que le volume `mysql_data` est conservé. Pour le détail des rôles et des permissions, voir la section [Docker](#docker).

---

## Organisation du travail en équipe

- **Une branche par fonctionnalité** : `feature/page-salles`, `feature/detection-conflits`, etc. Personne ne pousse directement sur `main`.
- **Pull request obligatoire**, relue par un autre membre avant la fusion, avec une CI verte.
- **Messages de commit** au format `type(partie): description`, par exemple `feat(client): page salles`, `fix(client): ...`, `test(client): ...`, `ci: ...`.
- **Fichiers partagés** : `App.jsx` et `menus.js` sont gérés par une seule personne. Toute nouvelle bibliothèque (`package.json`) est annoncée à l'équipe pour éviter les conflits.
- **Secrets** : le fichier `.env` n'est jamais commité. Seul `.env.example` l'est.

---

## Perspectives

- Terminer la liaison avec l'API. Côté backend, il reste à :
  - limiter les données à la personne connectée avec des routes `/api/me` (par exemple `/api/me/exams`), car les rôles `etudiant`, `enseignant` et `resp_dept` n'ont encore aucune permission ;
  - accepter le rôle `resp_dept` dans le trigger de validation, qui attend aujourd'hui `DEPARTMENT_HEAD` ;
  - créer et supprimer une épreuve avec une seule route, dans une transaction ;
  - permettre d'ajouter une année universitaire, obligatoire pour créer une session ;
  - aligner l'intervalle minimal, compté en minutes dans la base et en jours dans l'interface ;
  - activer `dateStrings` dans la connexion MySQL, pour que les dates et heures ne dépendent plus du fuseau du serveur (avec une petite adaptation du client).
- Relier la page Documents à l'API.
- Déplacer la détection des conflits côté serveur et enregistrer la durée de chaque génération pour la comparer d'une version à l'autre.
- Déploiement automatique de la nouvelle version après publication de l'image.
- Guide utilisateur pour chaque rôle.
- Documentation de l'API avec Swagger.
- Sauvegarde régulière de la base de données.
- Calendrier visuel, exports Excel, versions du planning et validation par le chef de département.

