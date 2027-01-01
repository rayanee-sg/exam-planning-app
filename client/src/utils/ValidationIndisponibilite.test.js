import { describe, expect, it } from 'vitest'
import { aujourdHui, validerIndisponibilite } from './ValidationIndisponibilite'

const JOUR = '2027-01-10'
const VALIDE = { date: '2027-01-19', debut: '08:30', fin: '10:00', motif: 'Soutenance' }

describe('validerIndisponibilite', () => {
  it.each([
    ['cas valide : créneau à venir', {}, []],
    ['cas impossible : date vide', { date: '' }, ['date']],
    ['cas impossible : date dans le passé', { date: '2026-12-31' }, ['date']],
    ['cas limite : hier', { date: '2027-01-09' }, ['date']],
    ["cas limite : aujourd'hui", { date: JOUR }, []],
    ['cas impossible : fin avant début', { debut: '10:00', fin: '08:30' }, ['fin']],
    ['cas limite : fin égale au début', { debut: '10:00', fin: '10:00' }, ['fin']],
    ['cas limite : une minute', { debut: '10:00', fin: '10:01' }, []],
    ['cas limite : journée entière', { debut: '00:00', fin: '23:59' }, []],
    ['cas impossible : heures vides', { debut: '', fin: '' }, ['debut', 'fin']],
    ['cas impossible : motif vide', { motif: '  ' }, ['motif']],
    ['cas limite : motif de 255 caractères', { motif: 'a'.repeat(255) }, []],
    ['cas limite : motif de 256 caractères', { motif: 'a'.repeat(256) }, ['motif']],
  ])('%s', (_cas, changement, champsEnErreur) => {
    expect(Object.keys(validerIndisponibilite({ ...VALIDE, ...changement }, JOUR))).toEqual(champsEnErreur)
  })
})

it('aujourdHui utilise la date locale', () => {
  expect(aujourdHui(new Date(2027, 0, 5, 0, 30))).toBe('2027-01-05')
})
