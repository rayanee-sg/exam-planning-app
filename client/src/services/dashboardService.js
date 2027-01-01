import { listerTout } from './apiOutils'
import { chargerPlanning } from './epreuveService'
import { detecterConflits } from '../utils/conflits'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

// Données fictives. parNiveau sert aussi en mode API : le backend ne connaît pas les niveaux (L1, M1...)
const DONNEES_TEST = {
  session: { nom: 'Session S1 2026-2027', type: 'S1' },
  version: { numero: 3, statut: 'brouillon' },
  epreuvesPlacees: 42,
  epreuvesNonPlacees: 2,
  dureeGenerationSecondes: 4.2,
  parNiveau: [
    { niveau: 'L1', placees: 10, total: 10 },
    { niveau: 'L2', placees: 8, total: 8 },
    { niveau: 'L3', placees: 11, total: 12 },
    { niveau: 'M1', placees: 7, total: 8 },
    { niveau: 'M2', placees: 6, total: 6 },
  ],
  activite: [
    { id: 1, texte: 'Version 3 générée en 4,2 s', date: "Aujourd'hui, 09:12" },
    { id: 2, texte: 'Épreuve « Réseaux avancés » déplacée au 15/01', date: 'Hier, 16:40' },
    { id: 3, texte: 'Salle 12 ajoutée à la session', date: 'Hier, 11:05' },
    { id: 4, texte: 'Session S1 2026-2027 créée', date: 'Il y a 3 jours' },
  ],
}

const STATUTS = {
  DRAFT: 'brouillon',
  SUBMITTED: 'en_validation',
  APPROVED: 'valide',
  REJECTED: 'refuse',
  PUBLISHED: 'publie',
  ARCHIVED: 'archive',
}

// Même calcul que la page Conflits, pour afficher le même nombre
function compterConflits({ session, epreuves, capacites }) {
  const regles = { intervalleMinJours: session?.intervalle_min_jours ?? 2 }
  return detecterConflits(epreuves, capacites, regles).length
}

// Lignes du backend -> données du tableau de bord
export function depuisApi({ session, version, epreuves, capacites, examens = [], generations = [], journal = [] }) {
  const deLaVersion = (x) => x.planning_version_id === version?.id
  const recentDAbord = (champ) => (a, b) => b[champ].localeCompare(a[champ])
  const nbExamens = examens.filter((e) => e.exam_session_id === session?.id).length
  const generation = generations
    .filter((g) => deLaVersion(g) && g.duration_ms !== null)
    .sort(recentDAbord('started_at'))[0]

  return {
    session: session && { nom: session.nom, type: session.type },
    version: version && { numero: version.version_number, statut: STATUTS[version.status] },
    epreuvesPlacees: epreuves.length,
    epreuvesNonPlacees: Math.max(0, nbExamens - epreuves.length),
    conflits: compterConflits({ session, epreuves, capacites }),
    dureeGenerationSecondes: generation ? generation.duration_ms / 1000 : null,
    parNiveau: DONNEES_TEST.parNiveau,
    niveauxFictifs: true,
    activite: journal
      .filter(deLaVersion)
      .sort(recentDAbord('created_at'))
      .slice(0, 5)
      .map((j) => ({
        id: j.id,
        texte: `${j.action} · ${j.entity_type}${j.entity_id ? ` n° ${j.entity_id}` : ''}`,
        date: new Date(j.created_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }),
      })),
  }
}

export async function getDashboard() {
  if (USE_MOCK) {
    return { ...DONNEES_TEST, conflits: compterConflits(await chargerPlanning()) }
  }
  const [planning, examens, generations, journal] = await Promise.all([
    chargerPlanning(),
    listerTout('/exams'),
    listerTout('/planning_generation_runs'),
    listerTout('/planning_change_logs'),
  ])
  return depuisApi({ ...planning, examens, generations, journal })
}