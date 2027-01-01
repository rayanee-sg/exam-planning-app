import { describe, it, expect, vi } from 'vitest'
import { depuisApi } from './dashboardService'

describe('getDashboard', () => {
  it('renvoie les données fictives du tableau de bord', async () => {
    vi.stubEnv('VITE_USE_MOCK', 'true')
    vi.resetModules()
    const { getDashboard } = await import('./dashboardService')
    const donnees = await getDashboard()
    expect(donnees.version.statut).toBe('brouillon')
    expect(donnees.conflits).toBe(6) // les mêmes que sur la page Conflits
  })
})

describe('depuisApi (tableau de bord)', () => {
  const salles = [{ salle: 'A26', groupes: ['G1'], effectif: 30, surveillants: ['Dr Mir'] }]
  const base = { promo: 'ING 2', debut: '08:30', fin: '10:00', salles }

  it('compte les épreuves, les conflits et garde la dernière génération', () => {
    const donnees = depuisApi({
      session: { id: 1, nom: 'S1', type: 'S1', intervalle_min_jours: 2 },
      version: { id: 9, version_number: 3, status: 'SUBMITTED' },
      epreuves: [
        { ...base, id: 1, module: 'Algo', date: '2027-01-10' },
        { ...base, id: 2, module: 'BDD', date: '2027-01-11' }, // 1 jour d'écart au lieu de 2
      ],
      capacites: { A26: 70 },
      examens: [1, 1, 1, 2].map((exam_session_id) => ({ exam_session_id })),
      generations: [
        { planning_version_id: 9, started_at: '2027-01-02', duration_ms: 4200 },
        { planning_version_id: 9, started_at: '2027-01-01', duration_ms: 9000 },
        { planning_version_id: 9, started_at: '2027-01-03', duration_ms: null },
      ],
      journal: [
        { id: 1, planning_version_id: 9, action: 'UPDATE', entity_type: 'exam_sittings', entity_id: 2, created_at: '2027-01-02T10:00:00.000Z' },
        { id: 2, planning_version_id: 8, action: 'UPDATE', entity_type: 'exams', entity_id: null, created_at: '2027-01-02T10:00:00.000Z' },
      ],
    })
    expect(donnees).toMatchObject({
      session: { nom: 'S1', type: 'S1' },
      version: { numero: 3, statut: 'en_validation' },
      epreuvesPlacees: 2, epreuvesNonPlacees: 1, conflits: 1,
      dureeGenerationSecondes: 4.2, niveauxFictifs: true,
    })
    expect(donnees.activite.map((a) => a.texte)).toEqual(['UPDATE · exam_sittings n° 2'])
  })

  it('accepte une base vide', () => {
    expect(depuisApi({ session: null, version: null, epreuves: [], capacites: {} })).toMatchObject({
      session: null, version: null, epreuvesPlacees: 0, epreuvesNonPlacees: 0, conflits: 0,
      dureeGenerationSecondes: null, activite: [],
    })
  })
})
