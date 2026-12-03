# CONTEXT.md — Plateforme de Gestion et de Planification des Examens

## 1. Présentation du projet

### 1.1. Description

Le projet consiste à développer une application web de gestion et de planification des sessions d'examens universitaires.

La plateforme permet à l'administration d'une université de planifier les épreuves, d'affecter les étudiants aux salles, d'attribuer les surveillants et de détecter automatiquement les conflits liés à l'organisation des examens.

Le système doit produire un planning cohérent, sans chevauchements ni violations des contraintes définies, et permettre à chaque acteur de consulter les informations qui le concernent.

### 1.2. Objectif principal

Automatiser et faciliter l'organisation des examens universitaires en répondant aux questions suivantes :

- Quand chaque épreuve doit-elle avoir lieu ?
- Dans quelle(s) salle(s) doit-elle se dérouler ?
- Quels groupes d'étudiants sont concernés ?
- Quels surveillants sont affectés à chaque salle ?
- Comment garantir l'absence de conflits ?
- Comment communiquer les convocations aux étudiants et aux surveillants ?

Le système doit privilégier la cohérence du planning, le respect des contraintes et l'équité dans la répartition des ressources.

### 1.3. Périmètre fonctionnel

Le projet concerne exclusivement la planification et l'organisation logistique des examens.

**Fonctionnalités incluses :**
- Gestion des sessions d'examens.
- Gestion des modules, groupes et épreuves.
- Gestion des créneaux horaires.
- Affectation des salles.
- Affectation des surveillants.
- Détection et prévention des conflits.
- Génération des plannings.
- Génération des convocations.
- Plans de placement et listes d'émargement.
- Gestion des versions du planning.
- Historique des modifications.
- Exportation PDF et Excel.

**Fonctionnalités explicitement exclues :**
- Gestion des sujets d'examens.
- Création et distribution des sujets.
- Correction des copies.
- Saisie ou calcul des notes.
- Gestion des résultats universitaires.

Les agents IA ne doivent pas introduire ces fonctionnalités dans le projet.

---

## 2. Acteurs et gestion des permissions

Le système repose sur une gestion des rôles et des autorisations (RBAC : Role-Based Access Control).

### 2.1. Administrateur

L'administrateur possède les droits les plus élevés sur la plateforme.

Responsabilités :
- Gérer les comptes utilisateurs.
- Gérer les rôles et permissions.
- Configurer les paramètres généraux du système.
- Consulter et administrer les données.
- Assurer le bon fonctionnement de la plateforme.

### 2.2. Administration / Gestionnaire des examens

Cet acteur est responsable de l'organisation des examens.

Responsabilités :
- Créer et configurer les sessions.
- Gérer les épreuves et les créneaux.
- Gérer les salles et leurs capacités.
- Affecter les groupes aux épreuves.
- Générer et modifier les plannings.
- Affecter les surveillants.
- Consulter les alertes de conflits.
- Publier le planning.
- Générer les convocations et les documents.
- Gérer les versions du planning.

### 2.3. Responsable de département

Responsabilités :
- Consulter les plannings de son département.
- Vérifier la cohérence des affectations.
- Valider ou rejeter un planning avant sa publication.
- Consulter les conflits éventuels concernant son département.

### 2.4. Enseignant / Surveillant

Responsabilités :
- Consulter ses affectations de surveillance.
- Consulter les dates, horaires et salles de surveillance.
- Déclarer ses indisponibilités.
- Consulter les modifications apportées à ses affectations.

Un enseignant ne doit pas pouvoir modifier directement le planning.

### 2.5. Étudiant

Responsabilités :
- Consulter ses convocations.
- Consulter les épreuves concernant son groupe.
- Consulter les dates, horaires et salles.
- Consulter les éventuelles modifications du planning.
- Télécharger sa convocation si cette fonctionnalité est disponible.

Un étudiant ne peut accéder qu'aux informations qui le concernent.

---

## 3. Modules fonctionnels

### 3.1. Gestion des sessions d'examens

Une session représente une période durant laquelle plusieurs épreuves universitaires sont organisées.

Exemples :
- Session normale S1.
- Session normale S2.
- Session de rattrapage.

Chaque session doit contenir :
- Identifiant.
- Nom.
- Type de session.
- Année universitaire.
- Date de début.
- Date de fin.
- Jours ouvrés.
- Plages horaires disponibles.
- Statut (brouillon, en planification, validée, publiée, terminée).

Règles :
- Une session possède une période de validité.
- Les épreuves doivent être comprises dans cette période.
- Les épreuves ne peuvent être programmées que pendant les jours ouvrés autorisés.
- Les horaires doivent respecter les plages définies.
- Une session publiée doit être protégée contre les modifications non autorisées.

### 3.2. Gestion des modules et des groupes

Un module représente une matière enseignée dans un programme universitaire.

Informations principales :
- Identifiant.
- Code du module.
- Nom.
- Département.
- Filière ou formation.
- Niveau d'étude.

Un groupe représente un ensemble d'étudiants appartenant à une même organisation pédagogique.

Informations principales :
- Identifiant.
- Nom ou code du groupe.
- Effectif.
- Filière.
- Niveau.
- Département.
- Liste des étudiants.

Un groupe peut être concerné par plusieurs épreuves pendant une session.

### 3.3. Gestion des épreuves

Une épreuve représente un examen associé à un module et à un ou plusieurs groupes.

Informations principales :
- Identifiant.
- Module concerné.
- Groupes concernés.
- Session associée.
- Date.
- Heure de début.
- Durée.
- Heure de fin calculée.
- Statut.
- Observations éventuelles.

Règles :
- Une épreuve appartient à une session.
- Une épreuve concerne un ou plusieurs groupes.
- Une épreuve possède une durée positive.
- L'heure de fin est calculée à partir de l'heure de début et de la durée.
- Une épreuve doit respecter les contraintes de planification.
- Les étudiants d'un même groupe ne doivent pas avoir deux épreuves simultanées.

### 3.4. Gestion des salles

Une salle est une ressource physique utilisée pour accueillir les étudiants.

Informations principales :
- Identifiant.
- Nom ou numéro de salle.
- Bâtiment.
- Capacité maximale.
- Localisation.
- Type de salle.
- Disponibilité.

Règles :
- Une salle ne peut accueillir qu'une seule épreuve à la fois.
- L'effectif affecté à une salle ne doit jamais dépasser sa capacité.
- Une épreuve peut utiliser plusieurs salles.
- Un groupe peut être réparti sur plusieurs salles lorsque sa taille dépasse la capacité d'une seule salle.
- La somme des places attribuées doit permettre d'accueillir tous les étudiants concernés.

Exemple :

Un groupe contient 120 étudiants et la capacité disponible est répartie comme suit :
- Salle A : 60 places.
- Salle B : 40 places.
- Salle C : 30 places.

Le système peut répartir les étudiants entre ces trois salles.

### 3.5. Gestion des surveillants

Un surveillant est un enseignant ou un membre du personnel autorisé à surveiller une épreuve.

Informations principales :
- Identifiant.
- Nom.
- Prénom.
- Email.
- Département.
- Disponibilités.
- Indisponibilités.
- Nombre de surveillances effectuées.
- Statut.

Règles :
- Chaque salle doit disposer du nombre requis de surveillants.
- Le nombre de surveillants requis doit être configurable.
- Un surveillant ne peut pas être affecté à deux salles pendant des périodes qui se chevauchent.
- Les indisponibilités doivent être respectées.
- La charge de surveillance doit être répartie aussi équitablement que possible.
- Une modification du planning doit entraîner une vérification des affectations concernées.

### 3.6. Gestion des créneaux

Un créneau représente une période horaire disponible pour organiser une épreuve.

Informations :
- Identifiant.
- Date.
- Heure de début.
- Heure de fin.
- Session associée.

Règles :
- Le créneau doit appartenir à la période autorisée.
- La durée de l'épreuve doit être compatible avec le créneau.
- Les créneaux ne doivent pas dépasser les plages horaires autorisées.
- Les conflits temporels doivent être détectés même lorsque les heures de début sont différentes.

### 3.7. Affectation des ressources

Le système doit permettre d'associer :
- Une épreuve à un ou plusieurs créneaux.
- Une épreuve à une ou plusieurs salles.
- Des étudiants à leurs salles respectives.
- Des surveillants aux salles d'une épreuve.

Chaque affectation doit être enregistrée et vérifiée.

L'affectation doit tenir compte de la capacité des salles, de la disponibilité des ressources et des contraintes de planification.

### 3.8. Détection des conflits

La détection des conflits constitue une fonctionnalité centrale du système.

Le système doit identifier au minimum les catégories suivantes :

**Conflit étudiant :**
- Un étudiant possède deux épreuves qui se chevauchent.
- Un groupe possède plusieurs épreuves le même jour lorsque la règle d'une seule épreuve quotidienne est activée.
- L'intervalle minimal entre deux épreuves n'est pas respecté.

**Conflit salle :**
- Une salle est affectée à plusieurs épreuves pendant des périodes qui se chevauchent.
- La capacité de la salle est dépassée.
- Une salle est indisponible pendant le créneau concerné.

**Conflit surveillant :**
- Un surveillant est affecté à deux salles pendant des périodes qui se chevauchent.
- Un surveillant est affecté pendant une période d'indisponibilité.
- Le nombre requis de surveillants n'est pas atteint.

Chaque conflit doit produire une alerte explicite contenant :
- Le type de conflit.
- Les ressources concernées.
- Les épreuves concernées.
- La date et les horaires.
- Une description compréhensible.
- Une proposition éventuelle de correction.

Un planning contenant des conflits bloquants ne doit pas pouvoir être publié.

### 3.9. Génération des plannings

Le système doit proposer un mécanisme de génération automatique du planning.

Le générateur doit prendre en considération :
- Les sessions et leurs périodes.
- Les épreuves à programmer.
- Les groupes concernés.
- Les effectifs.
- Les durées.
- Les créneaux disponibles.
- Les règles de séparation entre épreuves.
- Les salles disponibles et leurs capacités.
- Les surveillants disponibles.
- Le nombre requis de surveillants.

Le système doit distinguer deux catégories de contraintes :

**Contraintes strictes (Hard Constraints)**

Elles doivent impérativement être respectées :
- Aucun étudiant ne peut passer deux épreuves simultanément.
- Une salle ne peut pas accueillir deux épreuves simultanément.
- Un surveillant ne peut pas surveiller deux salles simultanément.
- La capacité des salles ne peut pas être dépassée.
- Les indisponibilités doivent être respectées.
- Les épreuves doivent se dérouler dans la période autorisée.
- Les règles obligatoires configurées doivent être respectées.

**Contraintes souples (Soft Constraints)**

Elles servent à améliorer la qualité du planning :
- Répartir équitablement les surveillances.
- Éviter les journées trop chargées.
- Répartir les épreuves sur les jours disponibles.
- Limiter les changements de salle.
- Éviter les créneaux peu pratiques.

Le générateur doit essayer de satisfaire les contraintes souples sans violer les contraintes strictes.

Si aucune solution n'existe, le système doit indiquer que le planning est impossible à générer avec les contraintes actuelles et fournir des explications exploitables.

Il ne doit jamais présenter un planning invalide comme une solution valide.

### 3.10. Plans de placement et listes d'émargement

Pour chaque salle affectée à une épreuve, le système doit permettre de générer :

- Une liste des étudiants affectés à la salle.
- Une liste d'émargement.
- Un plan de placement.
- Les informations relatives à l'épreuve.
- Les informations relatives aux surveillants.

La répartition des étudiants doit être cohérente et ne doit jamais affecter un même étudiant à plusieurs salles pour la même épreuve.

### 3.11. Convocations et affichage

Le système doit proposer plusieurs vues du planning.

**Vue étudiant :**
- Liste des épreuves.
- Module.
- Date.
- Heure.
- Durée.
- Salle affectée.
- Convocation téléchargeable.

**Vue surveillant :**
- Liste des surveillances.
- Date.
- Horaires.
- Salle.
- Épreuve concernée.

**Vue salle :**
- Liste des épreuves organisées dans la salle.
- Date et horaires.
- Nombre d'étudiants.
- Surveillants affectés.

**Vue administration :**
- Planning global.
- Filtres par session, département, module, groupe, date et salle.
- Alertes de conflits.
- Statut de validation et de publication.

Les documents doivent pouvoir être exportés en PDF et Excel.

### 3.12. Gestion des versions du planning

Le système doit conserver les différentes versions du planning.

Une version représente un état du planning à un moment donné.

Informations :
- Identifiant.
- Numéro de version.
- Session associée.
- Date de création.
- Auteur.
- Description.
- Statut.
- État du planning.

Le système doit conserver un historique des modifications, notamment :
- Report d'une épreuve.
- Modification d'un créneau.
- Changement de salle.
- Modification d'une affectation de surveillant.
- Modification de la répartition des étudiants.

Chaque modification importante doit être traçable.

Une publication doit correspondre à une version identifiable du planning.

Les modifications après publication doivent produire une nouvelle version et permettre d'identifier les acteurs concernés par les changements.

---

## 4. Règles de gestion fondamentales

Les agents IA doivent respecter les règles suivantes lors de toute implémentation.

| ID | Règle |
|---|---|
| RG-01 | Une session possède une date de début et une date de fin. |
| RG-02 | Une épreuve appartient à une seule session. |
| RG-03 | Une épreuve concerne un ou plusieurs groupes. |
| RG-04 | Une épreuve possède une durée strictement positive. |
| RG-05 | Une épreuve doit être programmée dans la période de sa session. |
| RG-06 | Un groupe ne doit pas avoir deux épreuves simultanées. |
| RG-07 | La règle d'une seule épreuve par jour et par groupe est configurable. |
| RG-08 | L'intervalle minimal entre deux épreuves d'un même groupe est configurable. |
| RG-09 | Une salle ne peut accueillir deux épreuves simultanément. |
| RG-10 | L'effectif affecté à une salle ne doit pas dépasser sa capacité. |
| RG-11 | Une épreuve peut être répartie sur plusieurs salles. |
| RG-12 | Chaque étudiant doit être affecté à une seule salle par épreuve. |
| RG-13 | Une salle doit disposer du nombre requis de surveillants. |
| RG-14 | Un surveillant ne peut pas surveiller deux salles simultanément. |
| RG-15 | Les indisponibilités des surveillants doivent être respectées. |
| RG-16 | La répartition des surveillances doit favoriser l'équité. |
| RG-17 | Un planning présentant des conflits bloquants ne peut pas être publié. |
| RG-18 | Toute modification importante doit être historisée. |
| RG-19 | Les droits d'accès dépendent du rôle de l'utilisateur. |
| RG-20 | Une version publiée du planning doit être identifiable et consultable. |

Les paramètres qui peuvent varier d'une université à l'autre doivent être configurables plutôt que codés en dur.

---

## 5. Modèle conceptuel des données

Les principales entités métier du système sont les suivantes :

| Entité | Responsabilité |
|---|---|
| Utilisateur | Informations communes aux utilisateurs. |
| Rôle | Définition des permissions. |
| Étudiant | Informations relatives aux étudiants. |
| Enseignant | Informations relatives aux enseignants et surveillants. |
| Département | Organisation administrative. |
| Filière | Organisation pédagogique. |
| Groupe | Regroupement d'étudiants. |
| Module | Matière universitaire. |
| Session | Période d'organisation des examens. |
| Épreuve | Examen à planifier. |
| Créneau | Période horaire disponible. |
| Salle | Ressource physique et capacité. |
| Affectation | Association entre une épreuve et une ressource. |
| Convocation | Informations individuelles relatives à une épreuve. |
| VersionPlanning | Version d'un planning. |
| HistoriqueModification | Traçabilité des changements. |
| Indisponibilité | Période pendant laquelle une ressource est indisponible. |
| Conflit | Problème détecté dans le planning. |

Ce modèle constitue une base conceptuelle. Les agents chargés de la conception UML et de la base de données doivent préciser les associations, cardinalités, clés étrangères, contraintes d'intégrité et éventuelles entités d'association.

Ne pas confondre :
- Une épreuve et un module.
- Une session et une épreuve.
- Une salle et une affectation.
- Un groupe et un étudiant.
- Un surveillant et une affectation de surveillance.
- Une version du planning et l'historique des modifications.

---

## 6. Architecture et organisation technique

Aucune technologie ne doit être considérée comme définitivement imposée par ce document.

Les agents doivent respecter les technologies, les conventions et l'architecture déjà établies dans le dépôt Git du projet.

Avant toute implémentation :
1. Examiner la structure du dépôt.
2. Lire le README et la documentation existante.
3. Identifier les technologies utilisées.
4. Identifier les conventions de nommage.
5. Examiner les fonctionnalités déjà implémentées.
6. Réutiliser les composants et services existants.

Éviter d'introduire une nouvelle technologie ou une dépendance sans justification.

### Principes d'architecture

- Séparation des responsabilités.
- Code modulaire et maintenable.
- Faible couplage entre les modules.
- Validation des données côté serveur.
- Contrôle des permissions côté serveur.
- Gestion centralisée des erreurs.
- Respect des principes SOLID lorsque cela est pertinent.
- Réutilisation des composants.
- Documentation des fonctionnalités complexes.

La logique métier ne doit pas être directement mélangée à l'interface utilisateur.

Le moteur de planification et de détection des conflits doit être conçu comme un composant métier indépendant, testable sans dépendre de l'interface graphique.

---

## 7. Stratégie de tests

Les tests sont une composante essentielle du projet.

### 7.1. Tests unitaires

Tester individuellement :
- Les validations des sessions.
- Les validations des épreuves.
- Le calcul des heures de fin.
- La détection des chevauchements.
- La vérification des capacités des salles.
- La vérification des disponibilités.
- La répartition des surveillants.
- Les règles d'accès.

### 7.2. Tests d'intégration

Vérifier le fonctionnement conjoint :
- De la gestion des sessions et des épreuves.
- De l'affectation des salles.
- De l'affectation des surveillants.
- Du générateur de planning.
- Du système de publication.
- De la génération des convocations.
- De l'historique des modifications.

### 7.3. Tests du moteur de planification

Trois catégories de jeux de contraintes doivent obligatoirement être présentes.

**Cas 1 : Planning réalisable**

Données :
- Plusieurs groupes.
- Plusieurs épreuves.
- Plusieurs salles.
- Plusieurs surveillants.
- Des créneaux disponibles.

Résultat attendu :
- Le système génère un planning.
- Toutes les contraintes strictes sont respectées.
- Aucune ressource ne présente de conflit.

**Cas 2 : Planning impossible**

Données :
- Nombre insuffisant de salles.
- Créneaux insuffisants.
- Indisponibilités incompatibles.
- Contraintes impossibles à satisfaire.

Résultat attendu :
- Le système identifie l'impossibilité.
- Il ne publie pas de planning invalide.
- Il explique les contraintes responsables de l'échec.

**Cas 3 : Cas limite**

Données :
- Effectifs proches ou égaux à la capacité des salles.
- Épreuves de durées différentes.
- Plusieurs groupes.
- Surveillants avec des disponibilités limitées.
- Épreuves proches dans le temps.

Résultat attendu :
- Les contraintes sont correctement vérifiées.
- Les cas limites ne provoquent pas de conflits non détectés.
- La répartition reste cohérente.

### 7.4. Tests de performance

Le temps de génération du planning doit être mesuré.

Les mesures doivent prendre en compte :
- Le nombre d'épreuves.
- Le nombre de groupes.
- Le nombre d'étudiants.
- Le nombre de salles.
- Le nombre de surveillants.
- La complexité des contraintes.

Les résultats doivent être conservés pour permettre de comparer les performances entre les différentes versions.

---

## 8. DevOps et intégration continue

Le projet doit intégrer une démarche DevOps.

### Objectifs

- Automatiser les tests.
- Détecter rapidement les régressions.
- Vérifier la qualité du code.
- Mesurer les performances du générateur.
- Assurer la reproductibilité des tests.
- Faciliter l'intégration des contributions.

### Pipeline CI attendu

Le pipeline d'intégration continue doit au minimum exécuter :

1. Récupération du code source.
2. Installation des dépendances.
3. Vérification de la qualité du code.
4. Exécution des tests unitaires.
5. Exécution des tests d'intégration.
6. Exécution des jeux de contraintes du moteur de planification.
7. Mesure du temps de génération.
8. Production des rapports de tests.

Les tests doivent être exécutés automatiquement lors des événements configurés dans le dépôt Git, notamment les push et les pull requests.

Un changement ne doit pas être considéré comme validé si les tests critiques échouent.

### Suivi des performances

Conserver les mesures du temps de génération afin de détecter les régressions de performance.

Comparer les résultats entre les versions du projet sur des jeux de données identiques.

---

## 9. Consignes générales pour les agents IA

Tous les agents IA participant au projet doivent respecter les instructions suivantes.

### 9.1. Compréhension du projet

- Lire ce fichier avant de commencer une tâche.
- Comprendre le périmètre fonctionnel.
- Respecter les règles métier.
- Ne pas inventer de fonctionnalités hors périmètre.
- Ne pas supposer que des fonctionnalités non documentées existent déjà.

### 9.2. Analyse avant implémentation

Avant de modifier le code :
- Examiner les fichiers concernés.
- Comprendre les dépendances.
- Identifier les fonctionnalités existantes.
- Vérifier les éventuelles interactions avec d'autres modules.
- Proposer une solution cohérente avec l'architecture existante.

Ne pas réécrire un module entier lorsqu'une modification ciblée suffit.

### 9.3. Qualité du code

- Utiliser des noms explicites.
- Respecter les conventions du projet.
- Éviter la duplication.
- Éviter les fonctions excessivement longues.
- Gérer correctement les erreurs.
- Valider les données entrantes.
- Ne pas contourner les règles métier.
- Ne pas introduire de dépendances inutiles.

### 9.4. Sécurité

- Ne jamais exposer les mots de passe ou les secrets.
- Ne jamais placer les identifiants sensibles dans le dépôt Git.
- Vérifier les permissions côté serveur.
- Protéger les données personnelles des étudiants et des enseignants.
- Empêcher les accès non autorisés aux convocations.
- Valider les données reçues par les API.
- Appliquer les bonnes pratiques de sécurité adaptées à la stack utilisée.

### 9.5. Communication entre agents

Les agents doivent :
- Utiliser ce document comme référence métier commune.
- Respecter les décisions techniques déjà prises.
- Signaler les ambiguïtés.
- Documenter les changements importants.
- Éviter de modifier simultanément les mêmes composants sans coordination.
- Signaler toute modification qui nécessite une adaptation d'un autre module.

En cas de contradiction entre une demande ponctuelle et les règles métier fondamentales, signaler le problème avant de procéder.

### 9.6. Fin de chaque tâche

Lorsqu'une tâche est terminée, l'agent doit fournir :
1. Un résumé du travail réalisé.
2. Les fichiers créés ou modifiés.
3. Les règles métier implémentées.
4. Les tests exécutés et leurs résultats.
5. Les éventuels problèmes rencontrés.
6. Les points restant à traiter.

Ne jamais déclarer une fonctionnalité terminée sans vérifier son fonctionnement.

---

## 10. Principes fondamentaux du projet

Les principes suivants doivent guider toutes les décisions de développement :

1. **Exactitude du planning :** aucune épreuve ne doit être planifiée en violation des contraintes strictes.
2. **Absence de conflits :** les étudiants, les salles et les surveillants ne doivent pas avoir d'affectations incompatibles.
3. **Optimisation des ressources :** exploiter intelligemment les salles et répartir équitablement les surveillances.
4. **Traçabilité :** chaque modification importante doit pouvoir être retrouvée.
5. **Transparence :** les utilisateurs doivent comprendre leurs convocations et les éventuelles modifications.
6. **Modularité :** chaque fonctionnalité doit être indépendante autant que possible.
7. **Testabilité :** le moteur de planification doit pouvoir être testé sur des scénarios reproductibles.
8. **Évolutivité :** les règles et paramètres doivent pouvoir évoluer sans nécessiter une réécriture complète du système.

---

## 11. Instruction finale aux agents

Tu participes au développement d'une plateforme universitaire de gestion et de planification des examens.

Ta mission est de contribuer à la réalisation d'un système fiable, cohérent, maintenable et conforme aux exigences décrites dans ce document.

Tu dois toujours privilégier :
- Le respect des règles métier.
- La cohérence des données.
- La prévention des conflits.
- La qualité du code.
- La simplicité des solutions.
- La compatibilité avec l'architecture existante.
- La couverture par les tests.

**Règle absolue : le projet est une plateforme de planification des examens, et non une plateforme de gestion pédagogique, de correction ou de notation.**

Toute décision technique ou fonctionnelle doit rester cohérente avec cet objectif.