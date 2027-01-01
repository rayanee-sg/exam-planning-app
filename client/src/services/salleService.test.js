import { describe, it, expect } from 'vitest'
import { depuisApi, validerSalle, versApi } from './salleService'

describe('validerSalle', () => {
  it.each([
    ['cas valide', { nom: 'Amphi A', batiment: 'Bloc A', capacite: '200' }, []],
    ['nom vide', { nom: '  ', batiment: 'Bloc A', capacite: '200' }, ['nom']],
    ['capacité à zéro (cas limite)', { nom: 'S1', batiment: 'Bloc A', capacite: '0' }, ['capacite']],
    ['capacité négative', { nom: 'S1', batiment: 'Bloc A', capacite: '-5' }, ['capacite']],
    ['capacité non entière', { nom: 'S1', batiment: 'Bloc A', capacite: '12.5' }, ['capacite']],
    ['tout vide', { nom: '', batiment: '', capacite: '' }, ['nom', 'batiment', 'capacite']],
  ])('%s', (_cas, salle, champsEnErreur) => {
    expect(Object.keys(validerSalle(salle)).sort()).toEqual([...champsEnErreur].sort())
  })
})

describe('conversion avec le backend', () => {
  it('depuisApi traduit une room du backend en salle', () => {
    const room = { id: 7, name: 'Amphi A', building: 'Bloc A', capacity: 200, is_active: 1 }
    expect(depuisApi(room)).toEqual({ id: 7, nom: 'Amphi A', batiment: 'Bloc A', capacite: 200 })
  })

  it('versApi traduit une salle et convertit la capacité en nombre', () => {
    const salle = { nom: 'Amphi A', batiment: 'Bloc A', capacite: '200' }
    expect(versApi(salle)).toEqual({ name: 'Amphi A', building: 'Bloc A', capacity: 200 })
  })
})
