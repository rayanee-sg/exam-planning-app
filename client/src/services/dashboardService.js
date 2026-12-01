import { api } from './api'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

// Données fictives, à supprimer quand le backend sera prêt
const DONNEES_TEST = {
  session: { nom: 'Session S1 2026-2027', type: 'S1' },
  version: { numero: 3, statut: 'brouillon' },
  epreuvesPlacees: 42,
  epreuvesNonPlacees: 2,
  conflits: 3,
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

export async function getDashboard() {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400))
    return DONNEES_TEST
  }
  return api('/dashboard')
}