import { describe, it, expect } from 'vitest'
import { validerSession } from './ValidationSession'

const VALIDE = {
  nom: 'Session S1 2026-2027',
  type: 'S1',
  date_debut: '2027-01-09',
  date_fin: '2027-01-28',
  jours_ouvres: ['sam', 'dim', 'lun', 'mar', 'mer'],
  creneaux: '08:30-10:00, 12:30-14:00',
  intervalle_min_jours: '2',
}

describe('validerSession', () => {
  it.each([
    ['cas réalisable : session complète', {}, []],
    ['cas impossible : fin avant début', { date_fin: '2027-01-01' }, ['dates']],
    ['cas limite : session sur un seul jour', { date_fin: '2027-01-09' }, []],
    ['cas impossible : aucun jour ouvré', { jours_ouvres: [] }, ['jours_ouvres']],
    ['cas impossible : créneau mal écrit', { creneaux: '8h30-10h' }, ['creneaux']],
    ['cas impossible : créneau qui finit avant de commencer', { creneaux: '10:00-08:30' }, ['creneaux']],
    ['cas limite : intervalle à 0 jour', { intervalle_min_jours: '0' }, []],
    ['cas impossible : type inconnu', { type: 'S3' }, ['type']],
  ])('%s', (_cas, changement, champsEnErreur) => {
    const erreurs = validerSession({ ...VALIDE, ...changement })
    expect(Object.keys(erreurs)).toEqual(champsEnErreur)
  })
})