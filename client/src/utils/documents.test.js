import { describe, it, expect } from 'vitest'
import {
  convocationsGroupe,
  convocationsSurveillant,
  genererCsv,
  genererPlaces,
} from './documents'

const EPREUVES_TEST = [
  {
    id: 2,
    module: 'Algo3',
    promo: 'ING 2',
    date: '2027-01-12',
    debut: '12:30',
    fin: '14:00',
    salles: [
      { salle: 'A26', groupes: ['G1', 'G2'], effectif: 60, surveillants: ['M. Larbi', 'Dr Cherif'] },
    ],
  },
  {
    id: 1,
    module: 'Introduction aux SI',
    promo: 'ING 2',
    date: '2027-01-09',
    debut: '08:30',
    fin: '10:00',
    salles: [
      { salle: 'A26', groupes: ['G1', 'G2'], effectif: 60, surveillants: ['Mme Amrani', 'Dr Cherif'] },
      { salle: 'A16', groupes: ['G3'], effectif: 30, surveillants: ['M. Ferhat'] },
    ],
  },
]

describe('documents utils', () => {
  it('convocationsSurveillant trie chronologiquement et filtre par surveillant', () => {
    const res = convocationsSurveillant(EPREUVES_TEST, 'Dr Cherif')
    expect(res).toHaveLength(2)
    expect(res[0].module).toBe('Introduction aux SI')
    expect(res[1].module).toBe('Algo3')
  })

  it('convocationsGroupe ne retourne que les salles contenant le groupe ciblé', () => {
    const res = convocationsGroupe(EPREUVES_TEST, 'ING 2', 'G3')
    expect(res).toHaveLength(1)
    expect(res[0].salle).toBe('A16')
  })

  it('genererPlaces crée les places occupées par groupe puis les places libres jusqu’à la capacité', () => {
    const places = genererPlaces({ groupes: ['G1', 'G2'], effectif: 4 }, 6)
    expect(places).toHaveLength(6)
    expect(places[0]).toEqual({ numero: 1, code: 'P01', groupe: 'G1', occupee: true })
    expect(places[3]).toEqual({ numero: 4, code: 'P04', groupe: 'G2', occupee: true })
    expect(places[4]).toEqual({ numero: 5, code: 'P05', groupe: null, occupee: false })
  })

  it('genererCsv génère un CSV Excel avec BOM UTF-8 et échappe les séparateurs', () => {
    const csv = genererCsv(['Module', 'Salles'], [['Algo3', 'A26; A16']])
    expect(csv.startsWith('\uFEFFModule;Salles')).toBe(true)
    expect(csv).toContain('Algo3;"A26; A16"')
  })
})
