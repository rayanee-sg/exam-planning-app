import { afterEach, describe, expect, it, vi } from 'vitest'
import { depuisApi, versApi } from './indisponibiliteService'

const LIGNE = {
  id: 4, teacher_id: 3, reason: 'Soutenance', status: 'APPROVED',
  start_datetime_local: '2027-01-19T08:30:00.000Z', end_datetime_local: '2027-01-19T10:00:00.000Z',
}
const INDISPO = { id: 4, date: '2027-01-19', debut: '08:30', fin: '10:00', motif: 'Soutenance', statut: 'acceptee' }

describe('traduction des indisponibilités', () => {
  it('depuisApi sépare la date et les heures', () => {
    expect(depuisApi(LIGNE)).toEqual(INDISPO)
  })

  it('depuisApi accepte un motif vide et une fin le lendemain', () => {
    expect(
      depuisApi({ ...LIGNE, reason: null, status: 'PENDING', end_datetime_local: '2027-01-20T00:00:00.000Z' })
    ).toMatchObject({ motif: '', fin: '23:59', statut: 'en_attente' })
  })

  it('versApi assemble la date et les heures, sans le statut', () => {
    expect(versApi({ ...INDISPO, motif: ' Soutenance ' })).toEqual({
      start_datetime_local: '2027-01-19 08:30:00', end_datetime_local: '2027-01-19 10:00:00', reason: 'Soutenance',
    })
  })
})

describe('en mode API', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  async function preparer(enseignants) {
    vi.stubEnv('VITE_USE_MOCK', 'false')
    vi.stubEnv('VITE_API_URL', '/api')
    vi.resetModules()
    vi.stubGlobal('localStorage', { getItem: (cle) => (cle === 'user' ? '{"id":9}' : null) })
    const tables = { '/api/teachers': enseignants, '/api/teacher_unavailabilities': [LIGNE, { ...LIGNE, id: 5, teacher_id: 8 }] }
    const ecritures = []
    vi.stubGlobal('fetch', async (url, { method, body }) => {
      const chemin = url.split('?')[0]
      if (method === 'GET') return { ok: true, status: 200, json: async () => tables[chemin] }
      ecritures.push([method, chemin, body && JSON.parse(body)])
      return { ok: true, status: method === 'DELETE' ? 204 : 201, json: async () => ({ id: 6 }) }
    })
    return { ecritures, service: await import('./indisponibiliteService') }
  }

  it("ne liste que celles de l'enseignant connecté, et ajoute à son nom", async () => {
    const { ecritures, service } = await preparer([{ id: 3, user_id: 9 }, { id: 8, user_id: 1 }])
    expect(await service.listerIndisponibilites()).toEqual([INDISPO])

    const { date, debut, fin, motif } = INDISPO
    expect(await service.ajouterIndisponibilite({ date, debut, fin, motif })).toEqual({ ...INDISPO, id: 6, statut: 'en_attente' })
    await service.supprimerIndisponibilite(6)
    expect(ecritures).toEqual([
      ['POST', '/api/teacher_unavailabilities', { ...versApi(INDISPO), teacher_id: 3 }],
      ['DELETE', '/api/teacher_unavailabilities/6', undefined],
    ])
  })

  it("explique qu'il manque la fiche enseignant", async () => {
    const { service } = await preparer([])
    await expect(service.listerIndisponibilites()).rejects.toThrow('Aucun dossier enseignant')
  })
})
