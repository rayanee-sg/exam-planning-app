import { describe, expect, it } from 'vitest'
import { depuisApi, indispoDepuisApi, indispoVersApi } from './surveillanceService'

it("ne garde que les épreuves et la salle de l'enseignant", () => {
  const salles = ['A26', 'A16'].map((salle) => ({ salle, groupes: ['G1'], effectif: 30, surveillants: ['x', 'y'] }))
  const planning = {
    epreuves: [{ id: 5, salles }, { id: 6, salles }],
    lignes: {
      surveillants: [
        { exam_sitting_id: 5, sitting_room_id: 11, teacher_id: 3 },
        { exam_sitting_id: 6, sitting_room_id: 10, teacher_id: 4 },
      ],
      salles: [{ id: 10, nom: 'A26' }, { id: 11, nom: 'A16' }],
      nomSalle: (s) => s.nom,
    },
  }
  expect(depuisApi(planning, 3, 'Dr Mir')).toEqual([
    { id: 5, salles: [{ salle: 'A16', groupes: ['G1'], effectif: 30, surveillants: ['Dr Mir'] }] },
  ])
})

describe('indisponibilités', () => {
  it.each([
    ['journée entière', 'Toute la journée', '2027-01-19 00:00:00', '2027-01-19 23:59:59'],
    ['un créneau', '08:30-10:00', '2027-01-19 08:30:00', '2027-01-19 10:00:00'],
  ])('%s : aller et retour', (_cas, creneau, debut, fin) => {
    const indispo = { date: '2027-01-19', creneau, motif: 'Soutenance' }
    const ligne = indispoVersApi(indispo)
    expect(ligne).toEqual({ start_datetime_local: debut, end_datetime_local: fin, reason: 'Soutenance' })

    const iso = (d) => `${d.replace(' ', 'T')}.000Z` // format JSON renvoyé par le serveur
    const recue = { id: 1, reason: 'Soutenance', start_datetime_local: iso(debut), end_datetime_local: iso(fin) }
    expect(indispoDepuisApi(recue)).toEqual({ id: 1, ...indispo })
  })
})
