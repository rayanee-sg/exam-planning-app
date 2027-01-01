import { afterEach, describe, expect, it, vi } from 'vitest'
import { depuisApi, sessionCourante, versApi } from './sessionService'

const LIGNE = {
  id: 3, academic_year_id: 1, name: 'Session S1', session_type: 'S1',
  start_date: '2027-01-10T00:00:00.000Z', end_date: '2027-01-24T00:00:00.000Z', status: 'DRAFT',
}
const DETAILS = {
  jours: [{ id: 1, day_of_week: 1 }, { id: 2, day_of_week: 6 }, { id: 3, day_of_week: 7 }],
  fenetres: [
    { id: 1, start_time: '12:30:00', end_time: '14:00:00' },
    { id: 2, start_time: '08:30:00', end_time: '10:00:00' },
  ],
  regles: [{ id: 1, rule_code: 'MIN_INTERVAL_MINUTES', integer_value: 2880, is_active: 1 }],
}
const SESSION = {
  id: 3, nom: 'Session S1', type: 'S1', date_debut: '2027-01-10', date_fin: '2027-01-24',
  jours_ouvres: 'sam,dim,lun', creneaux: '08:30-10:00, 12:30-14:00', intervalle_min_jours: 2, statut: 'DRAFT',
}

describe('traduction des sessions', () => {
  it('depuisApi assemble la session, ses jours, ses créneaux et son intervalle', () => {
    expect(depuisApi(LIGNE, DETAILS)).toEqual(SESSION)
  })

  it('depuisApi accepte une session sans détails', () => {
    expect(depuisApi({ ...LIGNE, session_type: 'RESIT' })).toMatchObject({
      type: 'Rattrapage', jours_ouvres: '', creneaux: '', intervalle_min_jours: 0,
    })
  })

  it('versApi prépare une ligne par table', () => {
    expect(versApi({ ...SESSION, type: 'Rattrapage' })).toEqual({
      session: { name: 'Session S1', session_type: 'RESIT', start_date: '2027-01-10', end_date: '2027-01-24' },
      jours: [{ day_of_week: 6 }, { day_of_week: 7 }, { day_of_week: 1 }],
      fenetres: [
        { name: 'Créneau 08:30-10:00', start_time: '08:30:00', end_time: '10:00:00' },
        { name: 'Créneau 12:30-14:00', start_time: '12:30:00', end_time: '14:00:00' },
      ],
      regle: { rule_code: 'MIN_INTERVAL_MINUTES', value_type: 'INTEGER', integer_value: 2880, is_active: true },
    })
  })
})

it.each([
  ['en cours', ['CLOSED', 'IN_PROGRESS', 'DRAFT'], 2],
  ['la plus récente non clôturée', ['DRAFT', 'DRAFT', 'CLOSED'], 2],
  ['toutes clôturées', ['CLOSED', 'CLOSED', 'CLOSED'], 3],
])('sessionCourante : %s', (_cas, statuts, attendu) => {
  const sessions = statuts.map((statut, i) => ({ id: i + 1, statut, date_debut: `2027-0${i + 1}-01` }))
  expect(sessionCourante(sessions).id).toBe(attendu)
})

// Faux backend : on vérifie les requêtes d'écriture envoyées
describe('écriture en mode API', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  async function preparer(echec) {
    vi.stubEnv('VITE_USE_MOCK', 'false')
    vi.stubEnv('VITE_API_URL', '/api')
    vi.resetModules()
    vi.stubGlobal('localStorage', { getItem: (cle) => (cle === 'user' ? '{"id":9}' : null) })
    const ecritures = []
    const avecSession = (l) => ({ ...l, exam_session_id: 3 })
    const tables = {
      '/api/exam_sessions/3': LIGNE,
      '/api/academic_years': [{ id: 1, start_date: '2026-09-01', end_date: '2027-07-31' }],
      '/api/session_working_days': [...DETAILS.jours, { id: 8, day_of_week: 5 }].map(avecSession),
      '/api/session_time_windows': DETAILS.fenetres.map(avecSession),
      '/api/session_rules': DETAILS.regles.map(avecSession),
    }
    vi.stubGlobal('fetch', async (url, { method, body }) => {
      const chemin = url.split('?')[0]
      if (method === 'GET') return { ok: true, status: 200, json: async () => tables[chemin] }
      ecritures.push([method, chemin.replace('/api', ''), body && JSON.parse(body)])
      if (method === 'POST' && chemin.endsWith(echec)) return { ok: false, status: 500, json: async () => ({}) }
      return { ok: true, status: method === 'DELETE' ? 204 : 200, json: async () => ({ id: 3 }) }
    })
    return { ecritures, service: await import('./sessionService') }
  }

  it("crée la session avec son auteur et son année, puis ses détails", async () => {
    const { ecritures, service } = await preparer()
    expect(await service.creerSession(SESSION)).toEqual(SESSION)
    expect(ecritures[0][2]).toMatchObject({ academic_year_id: 1, created_by: 9 })
    expect(ecritures).toHaveLength(7) // 1 session + 3 jours + 2 créneaux + 1 règle
  })

  it('annule la session si un détail échoue', async () => {
    const { ecritures, service } = await preparer('/session_rules')
    await expect(service.creerSession(SESSION)).rejects.toThrow()
    expect(ecritures.at(-1).slice(0, 2)).toEqual(['DELETE', '/exam_sessions/3'])
  })

  it("refuse des dates hors de toute année universitaire, sans rien écrire", async () => {
    const { ecritures, service } = await preparer()
    await expect(service.creerSession({ ...SESSION, date_fin: '2028-01-01' })).rejects.toThrow('année universitaire')
    expect(ecritures).toEqual([])
  })

  it("n'écrit que les différences et garde le vendredi", async () => {
    const { ecritures, service } = await preparer()
    await service.modifierSession(3, {
      ...SESSION, jours_ouvres: 'sam,dim,mar', creneaux: '08:30-10:00, 14:30-16:00', intervalle_min_jours: 1,
    })
    expect(ecritures.map(([m, c]) => `${m} ${c}`)).toEqual([
      'PATCH /exam_sessions/3',
      'POST /session_working_days', 'DELETE /session_working_days/1',
      'POST /session_time_windows', 'DELETE /session_time_windows/1',
      'PATCH /session_rules/1',
    ])
  })
})
