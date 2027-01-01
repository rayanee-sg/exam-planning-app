import { expect, it } from 'vitest'
import { depuisApi } from './mesExamensService'

const epreuve = (id) => ({
  id, module: `M${id}`, promo: 'ING 2', date: '2027-01-12', debut: '08:30', fin: '10:00',
  salles: [
    { salle: 'A26', groupes: ['G1'], effectif: 40, surveillants: ['Dr Mir'] },
    { salle: 'A16', groupes: ['G1'], effectif: 30, surveillants: ['Pr Farah'] },
  ],
})
const lignes = {
  etudiants: [
    { id: 1, exam_sitting_id: 5, student_id: 42, group_name_snapshot: 'Groupe 1' },
    { id: 2, exam_sitting_id: 6, student_id: 42, group_name_snapshot: 'Groupe 1' },
    { id: 3, exam_sitting_id: 7, student_id: 99, group_name_snapshot: 'Groupe 2' },
  ],
  placements: [{ exam_sitting_student_id: 1, sitting_room_id: 11 }],
  salles: [{ id: 10, nom: 'A26' }, { id: 11, nom: 'A16' }],
  nomSalle: (s) => s.nom,
}

it("ne garde que les épreuves et la salle de l'étudiant", () => {
  const mes = depuisApi({ epreuves: [5, 6, 7].map(epreuve), lignes }, 42)
  expect(mes).toMatchObject({ promo: 'ING 2', groupe: 'Groupe 1' })
  expect(mes.epreuves.map((e) => [e.id, e.salles.map((s) => s.salle)])).toEqual([
    [5, ['A16']],
    [6, ['À définir']],
  ])
  expect(mes.epreuves[0].salles[0].effectif).toBe(30)
})

it('renvoie une liste vide si rien ne concerne cet étudiant', () => {
  expect(depuisApi({ epreuves: [epreuve(5)], lignes }, 1)).toEqual({ epreuves: [], promo: '', groupe: '' })
})
