import { expect, it } from 'vitest'
import { depuisApi } from './surveillanceService'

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
