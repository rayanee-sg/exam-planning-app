import { afterEach, describe, expect, it, vi } from 'vitest'
import { dateDepuisApi, heureDepuisApi, listerTout } from './apiOutils'

afterEach(() => vi.unstubAllGlobals())

describe('dateDepuisApi', () => {
  it.each([
    ['date simple', '2027-01-10', '2027-01-10'],
    ['serveur en UTC (Docker)', '2027-01-10T00:00:00.000Z', '2027-01-10'],
    ["serveur à l'heure d'Alger", '2027-01-09T23:00:00.000Z', '2027-01-10'],
    ['valeur absente', null, ''],
  ])('%s', (_cas, valeur, attendu) => {
    expect(dateDepuisApi(valeur)).toBe(attendu)
  })
})

it('heureDepuisApi enlève les secondes', () => {
  expect(heureDepuisApi('08:30:00')).toBe('08:30')
})

it.each([0, 99, 100, 101, 730])('listerTout lit toutes les lignes (%i)', async (total) => {
  const table = Array.from({ length: total }, (_, id) => ({ id }))
  vi.stubGlobal('localStorage', { getItem: () => null })
  vi.stubGlobal('fetch', async (url) => {
    const p = new URL(url, 'http://test').searchParams
    const debut = Number(p.get('offset'))
    return { ok: true, status: 200, json: async () => table.slice(debut, debut + Number(p.get('limit'))) }
  })
  expect(await listerTout('/rooms')).toEqual(table)
})
