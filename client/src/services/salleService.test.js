import { describe, it, expect } from 'vitest'
import { validerSalle } from './salleService'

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