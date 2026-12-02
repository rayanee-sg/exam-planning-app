import { describe, it, expect } from 'vitest'
import { detecterConflits, seChevauchent, mesurer } from './conflits'

// Petite fonction pour fabriquer une épreuve de test rapidement
function epreuve(id, { date = '2027-01-09', debut = '08:30', fin = '10:00', salles }) {
  return { id, module: `Module${id}`, promo: 'ING 2', date, debut, fin, salles }
}
const salle = (nom, groupes, effectif = 30, surveillants = []) => ({ salle: nom, groupes, effectif, surveillants })
const CAPACITES = { A26: 70, A16: 70, A12: 40 }

describe('seChevauchent', () => {
  it.each([
    ['cas réalisable : jours différents', '2027-01-09', '08:30', '10:00', '2027-01-10', '08:30', '10:00', false],
    ['cas impossible : même créneau', '2027-01-09', '08:30', '10:00', '2027-01-09', '08:30', '10:00', true],
    ['cas impossible : chevauchement partiel', '2027-01-09', '08:30', '10:00', '2027-01-09', '09:30', '11:00', true],
    ["cas limite : l'une finit quand l'autre commence", '2027-01-09', '08:30', '10:00', '2027-01-09', '10:00', '11:30', false],
  ])('%s', (_cas, dA, debA, finA, dB, debB, finB, attendu) => {
    const a = { date: dA, debut: debA, fin: finA }
    const b = { date: dB, debut: debB, fin: finB }
    expect(seChevauchent(a, b)).toBe(attendu)
  })
})

describe('detecterConflits', () => {
  it.each([
    [
      'cas réalisable : deux épreuves espacées, aucune contrainte violée',
      [
        epreuve(1, { date: '2027-01-09', salles: [salle('A26', ['G1', 'G2'], 60, ['Mme Amrani'])] }),
        epreuve(2, { date: '2027-01-12', salles: [salle('A26', ['G1', 'G2'], 60, ['Mme Amrani'])] }),
      ],
      [],
    ],
    [
      'cas impossible : un groupe a deux épreuves le même jour',
      [
        epreuve(1, { debut: '08:30', fin: '10:00', salles: [salle('A26', ['G1'])] }),
        epreuve(2, { debut: '12:30', fin: '14:00', salles: [salle('A16', ['G1'])] }),
      ],
      ['etudiant'],
    ],
    [
      "cas impossible : intervalle trop court (1 jour, minimum 2)",
      [
        epreuve(1, { date: '2027-01-26', salles: [salle('A26', ['G1'])] }),
        epreuve(2, { date: '2027-01-27', salles: [salle('A26', ['G1'])] }),
      ],
      ['etudiant'],
    ],
    [
      'cas limite : intervalle exactement égal au minimum (2 jours)',
      [
        epreuve(1, { date: '2027-01-26', salles: [salle('A26', ['G1'])] }),
        epreuve(2, { date: '2027-01-28', salles: [salle('A26', ['G1'])] }),
      ],
      [],
    ],
    [
      'cas impossible : la même salle réservée deux fois au même créneau',
      [
        epreuve(1, { salles: [salle('A26', ['G1'])] }),
        { ...epreuve(2, { salles: [salle('A26', ['G1'])] }), promo: 'L3' },
      ],
      ['salle'],
    ],
    [
      'cas impossible : effectif supérieur à la capacité',
      [epreuve(1, { salles: [salle('A12', ['G1', 'G2'], 41)] })],
      ['salle'],
    ],
    [
      'cas limite : effectif égal à la capacité',
      [epreuve(1, { salles: [salle('A12', ['G1', 'G2'], 40)] })],
      [],
    ],
    [
      'cas impossible : un surveillant dans deux salles à la fois',
      [
        epreuve(1, { salles: [salle('A26', ['G1'], 30, ['M. Ferhat'])] }),
        { ...epreuve(2, { salles: [salle('A12', ['G1'], 30, ['M. Ferhat'])] }), promo: 'ING 1' },
      ],
      ['surveillant'],
    ],
  ])('%s', (_cas, epreuves, typesAttendus) => {
    const types = detecterConflits(epreuves, CAPACITES).map((c) => c.type)
    expect(types).toEqual(typesAttendus)
  })
})

describe('mesurer', () => {
  it('renvoie le résultat et une durée en millisecondes', () => {
    const { resultat, dureeMs } = mesurer(() => 1 + 1)
    expect(resultat).toBe(2)
    expect(dureeMs).toBeGreaterThanOrEqual(0)
  })
})
