import { describe, it, expect } from 'vitest'
import { menuPour, groupesPour, actionsPour } from './menus'

describe('menuPour', () => {
  it('donne un seul lien à un étudiant', () => {
    expect(menuPour(['etudiant']).map((l) => l.chemin)).toEqual(['/mes-examens'])
  })

  it("combine les liens d'un chef de département enseignant", () => {
    const chemins = menuPour(['enseignant', 'resp_dept']).map((l) => l.chemin)
    expect(chemins).toEqual(['/departement', '/mes-surveillances', '/mes-indisponibilites'])
  })

  it('renvoie un menu vide sans rôle', () => {
    expect(menuPour([])).toEqual([])
  })
})

describe('groupesPour', () => {
  it("range les deux pages de l'enseignant dans « Mes espaces »", () => {
    const groupes = groupesPour(['enseignant'])
    expect(groupes.map((g) => [g.nom, g.liens.map((l) => l.libelle)])).toEqual([
      ['Mes espaces', ['Mes surveillances', 'Mes indisponibilités']],
    ])
  })

  it("regroupe les liens de l'administration par thème", () => {
    const noms = groupesPour(['administration']).map((g) => g.nom)
    expect(noms).toEqual(['Principal', 'Planification', 'Suivi', 'Référentiel'])
  })

  it('range Documents et Versions dans « Suivi »', () => {
    const suivi = groupesPour(['administration']).find((g) => g.nom === 'Suivi')
    expect(suivi.liens.map((l) => l.chemin)).toEqual(['/documents', '/versions'])
  })
})

describe('actionsPour', () => {
  it("donne trois accès rapides à l'administration", () => {
    expect(actionsPour(['administration'])).toHaveLength(3)
  })

  it("n'en donne aucun à un étudiant", () => {
    expect(actionsPour(['etudiant'])).toEqual([])
  })
})