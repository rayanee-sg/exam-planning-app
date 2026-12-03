import { describe, it, expect } from 'vitest'
import { validerEpreuve } from './ValidationEpreuve'

const EPREUVE_VALIDE = {
  module: 'Algorithmique',
  promo: 'ING 2',
  date: '2027-01-12',
  debut: '08:30',
  fin: '10:00',
  salles: [
    {
      salle: 'A26',
      groupes: 'G1, G2',
      effectif: '68',
      surveillants: 'Mme Amrani, M. Belkacem',
    },
  ],
}

describe('validerEpreuve', () => {
  it('accepte une épreuve complète et valide', () => {
    expect(validerEpreuve(EPREUVE_VALIDE)).toEqual({})
  })

  it.each([
    ['module manquant', { ...EPREUVE_VALIDE, module: '   ' }, 'module'],
    ['promotion manquante', { ...EPREUVE_VALIDE, promo: '' }, 'promo'],
    ['date manquante', { ...EPREUVE_VALIDE, date: '' }, 'date'],
    ['cas impossible : heure de fin avant début', { ...EPREUVE_VALIDE, debut: '10:00', fin: '08:30' }, 'horaire'],
    ['cas limite : début égal à fin', { ...EPREUVE_VALIDE, debut: '10:00', fin: '10:00' }, 'horaire'],
    ['aucune salle', { ...EPREUVE_VALIDE, salles: [] }, 'salles'],
    [
      'salle en double dans la même épreuve',
      {
        ...EPREUVE_VALIDE,
        salles: [
          ...EPREUVE_VALIDE.salles,
          { salle: 'a26', groupes: 'G3', effectif: '30', surveillants: 'Dr Cherif' },
        ],
      },
      'salles',
    ],
    [
      'cas limite : effectif nul',
      {
        ...EPREUVE_VALIDE,
        salles: [{ salle: 'A26', groupes: 'G1', effectif: '0', surveillants: 'Dr Cherif' }],
      },
      'salles',
    ],
    [
      'aucun surveillant affecté',
      {
        ...EPREUVE_VALIDE,
        salles: [{ salle: 'A26', groupes: 'G1', effectif: '30', surveillants: '' }],
      },
      'salles',
    ],
  ])('%s', (_nom, donnees, champErreur) => {
    const erreurs = validerEpreuve(donnees)
    expect(erreurs[champErreur]).toBeTruthy()
  })
})
