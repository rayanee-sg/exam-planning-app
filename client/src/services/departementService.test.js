import { describe, expect, it } from 'vitest'
import { depuisApi, versApi } from './departementService'

const SOUMISE = { id: 9, status: 'SUBMITTED', submitted_at: '2027-01-02T09:00:00.000Z' }

describe('depuisApi (validation du département)', () => {
  it.each([
    ['aucune demande', undefined, SOUMISE, 'non_transmis'],
    ['aucune version', undefined, null, 'non_transmis'],
    ['brouillon', { id: 1, status: 'PENDING' }, { id: 9, status: 'DRAFT' }, 'non_transmis'],
    ['en attente', { id: 1, status: 'PENDING' }, SOUMISE, 'en_validation'],
    ['validé', { id: 1, status: 'APPROVED', reviewed_at: '2027-01-03T09:00:00.000Z' }, SOUMISE, 'valide'],
  ])('%s', (_cas, approbation, version, statut) => {
    expect(depuisApi(approbation, version).statut).toBe(statut)
  })

  it('garde le motif du refus en tête du suivi', () => {
    const suivi = depuisApi(
      { id: 1, status: 'REJECTED', comment: 'Libérer A26', reviewed_at: '2027-01-03T09:00:00.000Z' },
      SOUMISE
    )
    expect(suivi.historique.map((h) => h.action)).toEqual([
      'Modifications demandées : « Libérer A26 »',
      'Planning transmis pour validation',
    ])
  })
})

it.each([
  [{ statut: 'valide' }, 'APPROVED', null],
  [{ statut: 'refuse', motif: 'Libérer A26' }, 'REJECTED', 'Libérer A26'],
])('versApi traduit la décision %o', (decision, status, comment) => {
  expect(versApi(decision, 4, new Date('2027-01-03T09:05:06.000Z'))).toEqual({
    status, comment, reviewed_by: 4, reviewed_at: '2027-01-03 09:05:06',
  })
})
