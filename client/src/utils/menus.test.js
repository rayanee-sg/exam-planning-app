import { describe, it, expect } from 'vitest'
import { menuPour } from './menus'

describe('menuPour', () => {
  it('donne un seul lien à un étudiant', () => {
    expect(menuPour(['etudiant'])).toEqual([
      { chemin: '/mes-examens', libelle: 'Mes examens' },
    ])
  })

  it('combine les liens d\'un chef de département enseignant', () => {
    const chemins = menuPour(['enseignant', 'resp_dept']).map((l) => l.chemin)
    expect(chemins).toEqual(['/departement', '/mes-surveillances'])
  })

  it('renvoie un menu vide sans rôle', () => {
    expect(menuPour([])).toEqual([])
  })
})