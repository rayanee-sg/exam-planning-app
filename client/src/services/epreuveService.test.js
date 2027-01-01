import { describe, expect, it } from 'vitest'
import { choisirVersion, depuisApi, nommerSalles, versApi } from './epreuveService'

const SITTING = {
  id: 5, module_name_snapshot: 'Algo3', exam_date: '2027-01-12T00:00:00.000Z',
  start_time: '12:30:00', end_time: '14:00:00',
}
const LIENS = {
  programme: { id: 1, code: 'ING 2', department_id: 4 },
  salles: [{ id: 10, room_name_snapshot: 'A26' }, { id: 11, room_name_snapshot: 'A16' }],
  groupes: [
    { group_id: 1, group_code_snapshot: 'G1' },
    { group_id: 2, group_code_snapshot: 'G2' },
  ],
  surveillants: [
    { sitting_room_id: 10, teacher_name_snapshot: 'Dr Mir' },
    { sitting_room_id: 11, teacher_name_snapshot: 'Pr Farah' },
  ],
}

describe('traduction des épreuves', () => {
  it('depuisApi répartit groupes, effectifs et surveillants par salle', () => {
    const epreuve = depuisApi(SITTING, {
      ...LIENS,
      etudiants: [{ id: 1, group_id: 1 }, { id: 2, group_id: 2 }, { id: 3, group_id: 1 }],
      placements: [
        { sitting_room_id: 10, exam_sitting_student_id: 1 },
        { sitting_room_id: 11, exam_sitting_student_id: 2 },
        { sitting_room_id: 10, exam_sitting_student_id: 3 },
      ],
    })
    expect(epreuve).toEqual({
      id: 5, module: 'Algo3', promo: 'ING 2', departement_id: 4,
      date: '2027-01-12', debut: '12:30', fin: '14:00',
      salles: [
        { salle: 'A26', groupes: ['G1'], effectif: 2, surveillants: ['Dr Mir'] },
        { salle: 'A16', groupes: ['G2'], effectif: 1, surveillants: ['Pr Farah'] },
      ],
    })
  })

  it('depuisApi montre tous les groupes tant que les étudiants ne sont pas placés', () => {
    expect(depuisApi(SITTING, LIENS).salles[0]).toMatchObject({ groupes: ['G1', 'G2'], effectif: 0 })
  })

  it('depuisApi accepte une épreuve sans salle', () => {
    expect(depuisApi(SITTING)).toMatchObject({ promo: '—', salles: [] })
  })

  it('versApi prépare la date, les heures et la durée', () => {
    expect(versApi({ date: '2027-01-12', debut: '08:30', fin: '10:00' })).toEqual({
      exam_date: '2027-01-12', start_time: '08:30:00', end_time: '10:00:00', duration_minutes_snapshot: 90,
    })
  })
})

it('nommerSalles précise le bâtiment seulement pour les noms en double', () => {
  const noms = nommerSalles([
    { id: 1, name: 'S1', building: 'A', capacity: 30 },
    { id: 2, name: 'S1', building: 'B', capacity: 40 },
    { id: 3, name: 'Amphi', building: 'A', capacity: 200 },
  ])
  expect([...noms.values()].map((s) => s.nom)).toEqual(['S1 (A)', 'S1 (B)', 'Amphi'])
})

describe('choisirVersion', () => {
  const sessions = [
    { id: 1, statut: 'CLOSED', date_debut: '2026-06-01' },
    { id: 2, statut: 'DRAFT', date_debut: '2027-01-10' },
  ]
  const versions = [
    { id: 7, exam_session_id: 1, version_number: 1, status: 'PUBLISHED' },
    { id: 8, exam_session_id: 2, version_number: 1, status: 'REJECTED' },
    { id: 9, exam_session_id: 2, version_number: 2, status: 'DRAFT' },
  ]
  it.each([
    ['dernière version de la session courante', versions, false, 2, 9],
    ['planning publié uniquement', versions, true, 1, 7],
    ['aucune version', [], false, 2, undefined],
    ['rien de publié', [], true, undefined, undefined],
  ])('%s', (_cas, v, publie, sessionId, versionId) => {
    const choix = choisirVersion(sessions, v, publie)
    expect(choix.session?.id).toBe(sessionId)
    expect(choix.version?.id).toBe(versionId)
  })
})
