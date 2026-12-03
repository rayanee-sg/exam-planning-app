import { describe, it, expect } from 'vitest'
import {
  ajouterJours,
  creneauxUniques,
  debutSemaineSamedi,
  filtrerEpreuves,
  joursDeLaSemaine,
  semainesAvecEpreuves,
} from './calendrier'

const EPREUVES_TEST = [
  {
    id: 1,
    module: 'Algo3',
    promo: 'ING 2',
    date: '2027-01-12',
    debut: '12:30',
    fin: '14:00',
    salles: [{ salle: 'A26', groupes: ['G1'], effectif: 35, surveillants: ['M. Larbi'] }],
  },
  {
    id: 2,
    module: 'Analyse1',
    promo: 'ING 1',
    date: '2027-01-16',
    debut: '08:30',
    fin: '10:00',
    salles: [{ salle: 'A12', groupes: ['G1'], effectif: 40, surveillants: ['M. Ferhat'] }],
  },
]

describe('calendrier utils', () => {
  it.each([
    ['samedi reste lui-même', '2027-01-09', '2027-01-09'],
    ['mardi renvoie le samedi précédent', '2027-01-12', '2027-01-09'],
    ['jeudi renvoie le samedi précédent', '2027-01-14', '2027-01-09'],
    ['vendredi renvoie le samedi précédent', '2027-01-15', '2027-01-09'],
  ])('debutSemaineSamedi : %s', (_nom, date, attendu) => {
    expect(debutSemaineSamedi(date)).toBe(attendu)
  })

  it('ajouterJours décale correctement la date', () => {
    expect(ajouterJours('2027-01-09', 7)).toBe('2027-01-16')
    expect(ajouterJours('2027-01-09', -1)).toBe('2027-01-08')
  })

  it('joursDeLaSemaine génère 6 jours du samedi au jeudi', () => {
    const jours = joursDeLaSemaine('2027-01-09')
    expect(jours).toHaveLength(6)
    expect(jours[0].libelle).toBe('Sam 09/01')
    expect(jours[5].libelle).toBe('Jeu 14/01')
  })

  it('creneauxUniques fusionne et trie les créneaux', () => {
    expect(creneauxUniques(EPREUVES_TEST, '15:00-16:30, 08:30-10:00')).toEqual([
      '08:30-10:00',
      '12:30-14:00',
      '15:00-16:30',
    ])
  })

  it('semainesAvecEpreuves renvoie les samedis triés sans doublon', () => {
    expect(semainesAvecEpreuves(EPREUVES_TEST)).toEqual(['2027-01-09', '2027-01-16'])
  })

  it('filtrerEpreuves filtre par promo, salle et surveillant', () => {
    expect(filtrerEpreuves(EPREUVES_TEST, { promo: 'ING 1' })).toHaveLength(1)
    expect(filtrerEpreuves(EPREUVES_TEST, { salle: 'A26' })).toHaveLength(1)
    expect(filtrerEpreuves(EPREUVES_TEST, { surveillant: 'M. Ferhat' })[0].module).toBe('Analyse1')
    expect(filtrerEpreuves(EPREUVES_TEST, { promo: 'ING 2', salle: 'A12' })).toHaveLength(0)
  })
})
