import { describe, it, expect } from 'vitest'
import { accueilPour } from './roles'

describe('accueilPour', () => {
  it('envoie un étudiant vers ses examens', () => {
    expect(accueilPour(['etudiant'])).toBe('/mes-examens')
  })

  it('envoie un admin système vers la gestion des utilisateurs', () => {
    expect(accueilPour(['admin_systeme'])).toBe('/utilisateurs')
  })

  it('choisit le rôle le plus élevé : chef de département avant enseignant', () => {
    expect(accueilPour(['enseignant', 'resp_dept'])).toBe('/departement')
  })

  it('renvoie vers la connexion sans rôle', () => {
    expect(accueilPour([])).toBe('/login')
  })
})