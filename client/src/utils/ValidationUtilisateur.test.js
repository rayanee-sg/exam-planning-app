import { describe, expect, it } from 'vitest'
import { validerUtilisateur } from './ValidationUtilisateur'

const VALIDE = { prenom: 'Lina', nom: 'Amrani', email: 'lina.amrani@univ-bejaia.dz', motDePasse: 'motdepasse' }

describe("validerUtilisateur à la création", () => {
  it.each([
    ['cas valide : utilisateur complet', {}, []],
    ['cas impossible : nom vide', { nom: '  ' }, ['nom']],
    ['cas impossible : prénom absent', { prenom: undefined }, ['prenom']],
    ['cas impossible : email vide', { email: '' }, ['email']],
    ['cas impossible : email sans @', { email: 'lina.univ-bejaia.dz' }, ['email']],
    ['cas impossible : email sans domaine complet', { email: 'lina@univ' }, ['email']],
    ['cas impossible : email avec une espace', { email: 'li na@univ.dz' }, ['email']],
    ['cas impossible : email déjà pris, autre casse', { email: 'Chef@Univ.dz' }, ['email']],
    ['cas impossible : mot de passe vide', { motDePasse: '' }, ['motDePasse']],
    ['cas limite : mot de passe de 7 caractères', { motDePasse: 'a'.repeat(7) }, ['motDePasse']],
    ['cas limite : mot de passe de 8 caractères', { motDePasse: 'a'.repeat(8) }, []],
    ['cas limite : mot de passe de 128 caractères', { motDePasse: 'a'.repeat(128) }, []],
    ['cas limite : mot de passe de 129 caractères', { motDePasse: 'a'.repeat(129) }, ['motDePasse']],
    ['cas limite : email le plus court', { email: 'a@b.c' }, []],
    ['cas limite : email entouré d\'espaces', { email: ' lina@univ.dz ' }, []],
  ])('%s', (_cas, changement, champsEnErreur) => {
    const erreurs = validerUtilisateur(
      { ...VALIDE, ...changement },
      { creation: true, emailsPris: ['chef@univ.dz'] }
    )
    expect(Object.keys(erreurs)).toEqual(champsEnErreur)
  })
})

it('ne demande pas de mot de passe à la modification', () => {
  expect(validerUtilisateur({ ...VALIDE, motDePasse: '' })).toEqual({})
})
