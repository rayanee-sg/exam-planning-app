# Architecture du système ExamPlan

## 1. Vue d'ensemble

ExamPlan est une application web de planification des examens destinée aux universités.
Elle organise les sessions d'examens, les épreuves, les salles, les surveillants, les
convocations et les validations départementales.

Le dépôt est organisé en deux applications indépendantes :

- un frontend React/Vite ;
- un backend Node.js/Express ;
- une base de données MySQL relationnelle ;
- une pipeline GitHub Actions pour les tests, les builds Docker et la publication des images.

```text
Navigateur
   │
   ▼
Frontend React + Vite
   │  HTTP REST /api
   ▼
Backend Express
   │  mysql2
   ▼
MySQL
```

Les deux applications peuvent être lancées ensemble depuis la racine avec
`npm run dev`. En production, elles sont distribuées sous forme de deux images Docker
distinctes : le frontend est servi par Nginx et le backend écoute sur le port 5000.

## 2. Organisation du dépôt

```text
exam-planning-app/
├── client/                 Application React
│   ├── src/
│   │   ├── components/     Mise en page et composants UI
│   │   ├── context/        Authentification globale
│   │   ├── pages/          Écrans accessibles aux utilisateurs
│   │   ├── routes/         Protection des routes
│   │   ├── services/       Accès API et données simulées
│   │   └── utils/          Règles métier purement fonctionnelles
│   └── Dockerfile
├── server/                 API REST Express
│   ├── src/
│   │   ├── config/         Chargement environnement et MySQL
│   │   ├── controllers/    Traitement des requêtes HTTP
│   │   ├── models/         Accès aux tables MySQL
│   │   ├── middleware/     Erreurs et route inconnue
│   │   ├── routes/         Points d'entrée HTTP
│   │   ├── services/       Logique applicative
│   │   └── utils/          Fonctions métier serveur
│   └── Dockerfile
├── database/               Schéma SQL
├── docs/                   Documentation technique
└── .github/workflows/      Pipeline CI/CD
```

## 3. Architecture frontend

### 3.1 Technologies

Le frontend utilise :

- React 19 ;
- React Router 7 ;
- Vite 8 ;
- Tailwind CSS 4 ;
- Vitest et Testing Library ;
- ESLint.

Le point d'entrée [main.jsx](../client/src/main.jsx) monte l'application et fournit
le contexte d'authentification. [App.jsx](../client/src/App.jsx) centralise les routes.

### 3.2 Routes et autorisations

L'application distingue les rôles suivants :

- `admin_systeme` : gestion des utilisateurs ;
- `administration` : planification des examens ;
- `resp_dept` : validation au niveau département ;
- `enseignant` : surveillance ;
- `etudiant` : consultation des examens.

`ProtectedRoute` vérifie d'abord la présence d'un utilisateur connecté, puis autorise
une route uniquement si l'utilisateur possède au moins un des rôles requis.
`AppLayout` encapsule les pages protégées avec la barre de navigation et le menu latéral.

Le menu est construit dynamiquement à partir des rôles par [menus.js](../client/src/utils/menus.js).
Les liens appartenant à plusieurs rôles ne sont pas dupliqués.

### 3.3 Authentification côté client

`AuthContext` conserve l'utilisateur dans `localStorage` et expose les actions `login`
et `logout`. `authService` prend deux modes :

- `VITE_USE_MOCK=true` : comptes de démonstration et fausse latence réseau ;
- autre valeur : appel de `/api/auth/login`.

Le client HTTP central [api.js](../client/src/services/api.js) :

- utilise `VITE_API_URL` ou `/api` comme URL de base ;
- ajoute le token Bearer stocké dans `localStorage` ;
- sérialise le corps JSON ;
- transforme les réponses HTTP en erreurs lisibles ;
- supprime la session locale et redirige vers `/login` en cas de réponse 401,
  sauf pour la tentative de connexion elle-même.

### 3.4 Services et état

Les pages utilisent des services dédiés pour isoler l'accès aux données :

- authentification ;
- salles ;
- tableau de bord ;
- API HTTP générique.

Les services peuvent basculer entre API réelle et données simulées selon
`VITE_USE_MOCK`. Les salles sont aussi actuellement conservées en mémoire côté
navigateur dans le mode simulé.

### 3.5 Logique métier frontend

Les règles de conflit sont concentrées dans [conflits.js](../client/src/utils/conflits.js)
sous forme de fonctions purement testables :

1. effectif supérieur à la capacité d'une salle ;
2. deux épreuves du même groupe le même jour ;
3. intervalle minimal insuffisant entre deux épreuves du même groupe ;
4. chevauchement temporel de deux épreuves dans une même salle ;
5. même surveillant affecté à deux salles simultanément ;
6. même surveillant présent dans deux salles d'une même épreuve.

Les heures sont comparées en minutes depuis minuit. Deux créneaux sont considérés
sans chevauchement lorsqu'une épreuve finit exactement au début de l'autre.

[Conflits.jsx](../client/src/pages/administration/Conflits.jsx) lance la vérification,
mesure sa durée et conserve les cinq dernières mesures en mémoire.
La mesure est actuellement locale au frontend ; elle n'est pas encore enregistrée par
le backend.

## 4. Architecture backend

### 4.1 Technologies

Le backend utilise :

- Node.js 20 ;
- Express 5 ;
- MySQL via `mysql2/promise` ;
- CORS ;
- dotenv ;
- Vitest et Supertest ;
- ESLint.

[server.js](../server/src/server.js) charge la configuration puis démarre le serveur.
[app.js](../server/src/app.js) compose les middlewares, monte l'API sous `/api`,
et configure les gestionnaires de route inconnue et d'erreurs.

### 4.2 Points d'entrée HTTP

Le routeur principal monte actuellement :

- `/api/auth` ;
- `/api/users`.

Une route de santé existe dans [health.js](../server/src/routes/health.js),
mais elle est commentée dans `app.js` et n'est donc pas exposée actuellement.

La structure présente des écarts temporaires avec les fonctionnalités du frontend :
les modules `authRoutes.js` et `userRoutes.js` sont référencés par le routeur principal
mais ne sont pas encore présents dans le dépôt. Cette intégration doit être complétée
pour que les routes correspondantes soient exécutables.

Les réponses d'erreur sont normalisées par `errorHandler` :

- une erreur avec `status` renvoie son message et son code HTTP ;
- les autres erreurs renvoient `500 Internal server error`.

Une route inconnue renvoie `404 Not found`.

### 4.3 Configuration MySQL

Le pool MySQL est créé dans [database.js](../server/src/config/database.js).
Les paramètres proviennent de variables d'environnement :

| Variable | Défaut |
|---|---|
| `MYSQL_HOST` | `localhost` |
| `MYSQL_PORT` | `3306` |
| `MYSQL_USER` | `root` |
| `MYSQL_PASSWORD` | chaîne vide |
| `MYSQL_DATABASE` | `my_app` |
| `PORT` | `5000` |

Le pool autorise jusqu'à dix connexions simultanées.

### 4.4 Modèles et accès aux données

Chaque table du schéma dispose d'un module dans `server/src/models/`. Les modules
déclarent leur clé primaire et délèguent les opérations SQL courantes à
`baseModel.js` : lecture paginée et filtrée, recherche par clé primaire, création,
mise à jour et suppression. Les valeurs sont transmises comme paramètres SQL ;
les clés primaires composites sont prises en charge. Les colonnes générées par
MySQL ne peuvent pas être écrites depuis les modèles.

### 4.5 Utilitaires serveur

[overlap.js](../server/src/utils/overlap.js) fournit la détection de chevauchement
entre deux intervalles horaires en minutes. Elle constitue la base à réutiliser dans
une future validation serveur des affectations.

## 5. Modèle de données

Le schéma relationnel MySQL est défini dans
[schema.sql](../database/schema.sql). Il couvre les domaines suivants :

| Domaine | Tables principales |
|---|---|
| Identité | `users`, `roles`, `permissions`, `user_roles`, `role_permissions` |
| Organisation | `departments`, `programs`, `academic_years` |
| Structure universitaire | `groups`, `students`, `teachers`, `modules`, `group_students` |
| Sessions | `exam_sessions`, `session_working_days`, `session_calendar_dates`, `session_time_windows`, `session_rules` |
| Ressources | `rooms`, `room_unavailabilities`, `teacher_unavailabilities` |
| Épreuves | `exams`, `exam_groups` |
| Planning | `planning_versions`, `planning_version_departments`, `planning_version_rules` |
| Affectations | `exam_sittings`, `exam_sitting_groups`, `exam_sitting_students`, `sitting_rooms`, `student_room_assignments` |
| Surveillance | `invigilator_requirement_rules`, `invigilator_assignments` |
| Validation | `planning_approvals` |
| Documents | `generated_documents`, `convocations`, `invigilator_convocations` |
| Suivi | `attendance_records`, `planning_conflicts`, `planning_generation_runs`, `planning_change_logs` |

### 5.1 Principes structurants

- InnoDB et les clés étrangères assurent l'intégralité référentielle.
- Les identifiants sont des entiers non signés sur 64 bits.
- Les rôles sont associés aux utilisateurs avec une portée départementale optionnelle.
- Les périmètres des années universitaires et des programmes sont vérifiés par
  des contraintes de clés composites.
- Les résultats du planning sont versionnés : une session peut avoir plusieurs
  versions avec leurs propres règles et affectations.
- Les épreuves placées sont des « sittings » indépendants qui conservent les
  instantanés utiles des modules, groupes, salles et participants.
- Les créneaux, salles et surveillants sont tous reliés à une version de planning.
- Les états du planning suivent les transitions `DRAFT`, `SUBMITTED`, `APPROVED`,
  `REJECTED`, `PUBLISHED` et `ARCHIVED`.
- Les contraintes SQL complètent les validations applicatives pour les dates,
  capacités, horaires, versions publiées et autres invariants.

### 5.2 Traçabilité

Le schéma conserve :

- les règles figées de chaque version ;
- les conflits détectés avec leur gravité et leur état ;
- les durées des générations ;
- les approbations départementales ;
- les changements anciens et nouveaux sous forme JSON ;
- les documents générés et les convocations envoyées.

## 6. Flux fonctionnels

### 6.1 Connexion

```text
Utilisateur
  -> écran Login
  -> authService
  -> /api/auth/login ou compte simulé
  -> token + utilisateur
  -> AuthContext
  -> redirection selon le rôle
```

### 6.2 Configuration du planning

```text
Administration
  -> crée ou configure une session
  -> définit les jours ouvrés, exceptions, créneaux et règles
  -> ajoute les salles
  -> crée une version du planning
  -> place les épreuves
  -> vérifie les conflits
  -> soumet à validation
```

### 6.3 Détection des conflits

Le chemin actuellement implémenté est entièrement côté frontend :

```text
Épreuves + capacités + règles
  -> detecterConflits()
  -> liste typée des conflits
  -> filtrage, affichage et mesure
```

Dans l'architecture cible, cette logique devra être exécutée côté serveur après
chaque génération ou modification, puis persistée dans `planning_conflicts`.
Les durées devront être enregistrées dans `planning_generation_runs` afin d'être
comparables entre versions.

## 7. Conteneurisation

### 7.1 Frontend

Le Dockerfile du client utilise une construction multi-étapes :

1. Node 20 Alpine installe les dépendances et construit Vite ;
2. Nginx Alpine sert le contenu statique sur le port 80.

### 7.2 Backend

Le Dockerfile du serveur utilise Node 20 Alpine, installe uniquement les dépendances
de production et lance `node src/server.js` sur le port 5000.

## 8. Qualité, tests et CI/CD

### 8.1 Tests frontend

Vitest couvre notamment :

- la détection des conflits ;
- la validation des sessions ;
- la validation des salles ;
- les composants UI ;
- la redirection et les menus selon les rôles ;
- les services de tableau de bord.

### 8.2 Tests backend

Vitest et Supertest couvrent actuellement :

- la route de santé ;
- l'algorithme de chevauchement de créneaux.

### 8.3 Pipeline

GitHub Actions lance les jobs suivant :

| Job | Responsabilité |
|---|---|
| `frontend` | `npm ci`, lint, tests Vitest et build Vite |
| `backend` | `npm ci`, lint et tests |
| `security` | interdit tout fichier `.env` suivi, sauf `.env.example` |
| `docker` | vérifie les builds des deux images pour les PR et les branches |
| `publish` | publie les images sur GHCR après fusion sur `main` |

La publication crée trois tags par image :

- `1.0.<run_number>` ;
- `sha-<commit court>` ;
- `latest`.

Les tags versionnés permettent un retour arrière en lançant l'image précédente.

## 9. État actuel et évolutions

Le frontend est partiellement fonctionnel avec des données simulées. Les écrans de
salles, sessions, tableau de bord et conflits sont présents, tandis que plusieurs
liens du menu sont encore représentés par des écrans temporaires.

Les principales évolutions prévues sont :

- compléter les routes Express d'authentification et d'utilisateurs ;
- exposer et utiliser la route de santé ;
- remplacer les données simulées par les services API ;
- implémenter les moteurs de génération et de détection de conflits côté serveur ;
- persister les conflits, les générations, les versions et les approbations ;
- activer les examens, convocations, documents, calendriers et validations ;
- ajouter Docker Compose pour MySQL, le backend et le frontend ;
- automatiser le déploiement après publication des images ;
- prévoir les exports Excel/PDF et les historiques complets des versions.