export const departements = [
  { id: 1, nom: 'Informatique' },
  { id: 2, nom: 'Mathématiques' },
]

export const specialites = [
  { id: 1, nom: 'Génie logiciel', departement_id: 1 },
  { id: 2, nom: 'Réseaux', departement_id: 1 },
  { id: 3, nom: 'Analyse', departement_id: 2 },
]

export const groupes = [
  { id: 1, nom: 'GL-G1', effectif: 35, specialite_id: 1 },
  { id: 2, nom: 'GL-G2', effectif: 32, specialite_id: 1 },
  { id: 3, nom: 'RES-G1', effectif: 40, specialite_id: 2 },
  { id: 4, nom: 'ANA-G1', effectif: 120, specialite_id: 3 },
]

export const modules = [
  { id: 1, code: 'INF301', nom: 'Algorithmique', specialite_id: 1 },
  { id: 2, code: 'INF302', nom: 'Bases de données', specialite_id: 1 },
  { id: 3, code: 'INF303', nom: 'DevOps', specialite_id: 1 },
  { id: 4, code: 'RES301', nom: 'Réseaux avancés', specialite_id: 2 },
  { id: 5, code: 'MAT301', nom: 'Analyse numérique', specialite_id: 3 },
]

export const salles = [
  { id: 1, nom: 'Amphi A', capacite: 200 },
  { id: 2, nom: 'Amphi B', capacite: 120 },
  { id: 3, nom: 'Salle 12', capacite: 40 },
  { id: 4, nom: 'Salle 13', capacite: 40 },
  { id: 5, nom: 'Salle 14', capacite: 30 },
]

export const sessions = [
  {
    id: 1,
    nom: 'Session S1 2026-2027',
    type: 'S1',
    date_debut: '2027-01-10',
    date_fin: '2027-01-24',
    jours_ouvres: 'sam,dim,lun,mar,mer',
    creneaux: '08:30-10:00, 12:30-14:00',
    intervalle_min_jours: 2,
  },
]

// Épreuves au format du planning papier : une ligne par salle, avec ses groupes et ses surveillants.
// Quelques erreurs sont glissées exprès pour la démo de la page Conflits.
export const epreuves = [
  {
    id: 1, module: 'Introduction aux SI', promo: 'ING 2',
    date: '2027-01-09', debut: '08:30', fin: '10:00',
    salles: [
      { salle: 'A26', groupes: ['G1', 'G2'], effectif: 68, surveillants: ['Mme Amrani', 'M. Belkacem', 'Dr Cherif'] },
      { salle: 'A16', groupes: ['G3', 'G4'], effectif: 64, surveillants: ['Mme Djouadi', 'M. Ferhat', 'Dr Hamidi'] },
    ],
  },
  {
    id: 2, module: 'Algo3', promo: 'ING 2',
    date: '2027-01-12', debut: '12:30', fin: '14:00',
    salles: [
      { salle: 'A26', groupes: ['G1', 'G2'], effectif: 68, surveillants: ['Dr Djebari ', 'Dr Mir', 'Dr Slimani'] },
      { salle: 'A16', groupes: ['G3', 'G4'], effectif: 64, surveillants: ['Dr Moketfi', 'Dr Bouchebbah', 'Pr Farah'] },
    ],
  },
  {
    // Erreur exprès : la salle A26 est déjà prise par Algo3 à ce créneau
    id: 3, module: 'Bases de données', promo: 'L3',
    date: '2027-01-12', debut: '12:30', fin: '14:00',
    salles: [
      { salle: 'A26', groupes: ['G1'], effectif: 35, surveillants: ['Dr Bennai', 'Dr Bedjou', 'Pr Farah'] },
    ],
  },
  {
    id: 4, module: 'Proba/Stat2', promo: 'ING 2',
    date: '2027-01-16', debut: '08:30', fin: '10:00',
    salles: [
      { salle: 'A26', groupes: ['G1', 'G2'], effectif: 68, surveillants: ['Dr Bennai', 'Dr Bedjou', 'Pr Farah'] },
      { salle: 'A16', groupes: ['G3', 'G4'], effectif: 64, surveillants: ['Dr Bennai', 'Dr Bedjou', 'Pr Farah'] },
    ],
  },
  {
    // Erreur exprès : M. Ferhat surveille déjà Proba/Stat2 à ce créneau
    id: 5, module: 'Analyse1', promo: 'ING 1',
    date: '2027-01-16', debut: '08:30', fin: '10:00',
    salles: [
      { salle: 'A12', groupes: ['G1', 'G2'], effectif: 40, surveillants: ['Mme Gadouche', 'Pr.Hamza'] },
    ],
  },
  {
    id: 6, module: 'POO1', promo: 'ING 2',
    date: '2027-01-26', debut: '12:30', fin: '14:00',
    salles: [
      { salle: 'A26', groupes: ['G1', 'G2'], effectif: 68, surveillants: ['Dr Achroufene', 'Dr.Bennai', 'Mme Cherifi'] },
      { salle: 'A16', groupes: ['G3', 'G4'], effectif: 64, surveillants: ['Dr Mir', 'Pr.Farah', 'Pr.Hamza'] },
    ],
  },
  {
    // Erreur exprès : seulement 1 jour après POO1 (la règle demande 2 jours)
    id: 7, module: 'Entrepreneuriat', promo: 'ING 2',
    date: '2027-01-27', debut: '08:30', fin: '10:00',
    salles: [
      { salle: 'A26', groupes: ['G1', 'G2'], effectif: 68, surveillants: ['Dr Bennai', 'Dr Bedjou', 'Pr Farah'] },
      { salle: 'A16', groupes: ['G3', 'G4'], effectif: 64, surveillants: ['Dr Djebari', 'Dr Bouchebbah', 'Mme Gadouche'] },
    ],
  },
]

// Capacité de chaque salle utilisée dans les épreuves
export const capacites = { A26: 70, A16: 70, A12: 40 }
