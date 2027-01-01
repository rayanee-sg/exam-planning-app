import { afterEach, describe, expect, it, vi } from 'vitest'
import { depuisApi } from './versionService'
import { STATUTS_VERSION, statutDepuisApi } from '../utils/versions'

const LIGNE = {
  id: 9, exam_session_id: 1, version_number: 2, status: 'SUBMITTED',
  created_at: '2027-01-02T10:00:00.000Z', submitted_at: '2027-01-03T10:00:00.000Z', published_at: null,
}

it.each([
  ['DRAFT', 'Brouillon'],
  ['SUBMITTED', 'En validation'],
  ['APPROVED', 'Validé'],
  ['REJECTED', 'Refusé'],
  ['PUBLISHED', 'Publié'],
  ['ARCHIVED', 'Archivé'],
])('le statut %s est affiché « %s »', (statut, libelle) => {
  expect(STATUTS_VERSION[statutDepuisApi(statut)].libelle).toBe(libelle)
})

it('depuisApi assemble la version et le nom de sa session', () => {
  expect(depuisApi(LIGNE, { id: 1, name: 'Session S1' })).toEqual({
    id: 9, session: 'Session S1', numero: 2, statut: 'en_validation',
    creeLe: LIGNE.created_at, soumisLe: LIGNE.submitted_at, publieLe: null,
  })
})

describe('listerVersions en mode API', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  it('range les plus récentes en premier', async () => {
    vi.stubEnv('VITE_USE_MOCK', 'false')
    vi.stubEnv('VITE_API_URL', '/api')
    vi.resetModules()
    vi.stubGlobal('localStorage', { getItem: () => null })
    const tables = {
      '/api/planning_versions': [
        { ...LIGNE, id: 1, version_number: 1, created_at: '2027-01-01T10:00:00.000Z' },
        LIGNE,
        { ...LIGNE, id: 10, version_number: 3 }, // créée à la même seconde que la version 2
      ],
      '/api/exam_sessions': [{ id: 1, name: 'Session S1' }],
    }
    vi.stubGlobal('fetch', async (url) => ({ ok: true, status: 200, json: async () => tables[url.split('?')[0]] }))
    const { listerVersions } = await import('./versionService')
    expect((await listerVersions()).map((v) => [v.session, v.numero])).toEqual([
      ['Session S1', 3], ['Session S1', 2], ['Session S1', 1],
    ])
  })
})
