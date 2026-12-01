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
    jours_ouvres: 'dim,lun,mar,mer,jeu',
  },
]