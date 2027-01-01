import { afterEach, describe, expect, it, vi } from 'vitest'
import { depuisApi, differenceRoles, versApi } from './utilisateurService'

const ROLES = [
  { id: 1, name: 'admin_systeme' },
  { id: 2, name: 'administration' },
  { id: 3, name: 'enseignant' },
]
const LIGNE = { id: 7, first_name: 'Lina', last_name: 'Amrani', email: 'lina@univ.dz', is_active: 1 }
const LINA = { id: 7, prenom: 'Lina', nom: 'Amrani', email: 'lina@univ.dz', actif: true, roles: ['administration', 'enseignant'] }

describe('traduction des utilisateurs', () => {
  it('depuisApi assemble le compte et ses rôles, sans doublon', () => {
    const affectations = [
      { id: 10, role_id: 3, department_id: 1 },
      { id: 11, role_id: 3, department_id: 2 },
      { id: 12, role_id: 2, department_id: null },
    ]
    expect(depuisApi(LIGNE, affectations, ROLES)).toEqual(LINA)
  })

  it('depuisApi accepte un compte désactivé et sans rôle', () => {
    expect(depuisApi({ ...LIGNE, is_active: 0 })).toMatchObject({ actif: false, roles: [] })
  })

  it('versApi nettoie les champs et envoie le mot de passe à la création', () => {
    expect(
      versApi({ prenom: ' Lina ', nom: 'Amrani', email: ' Lina@Univ.dz', actif: true, motDePasse: 'motdepasse' })
    ).toEqual({
      first_name: 'Lina', last_name: 'Amrani', email: 'lina@univ.dz', is_active: true, password: 'motdepasse',
    })
  })

  it("versApi n'envoie pas de mot de passe à la modification", () => {
    expect(versApi({ ...LINA, motDePasse: '' })).not.toHaveProperty('password')
  })
})

it.each([
  ['aucun changement', ['enseignant'], [], []],
  ['ajout', ['enseignant', 'administration'], [2], []],
  ['remplacement', ['administration'], [2], [10, 11]],
  ['plus aucun rôle', [], [], [10, 11]],
])('differenceRoles : %s', (_cas, voulus, ajouts, retraits) => {
  const affectations = [{ id: 10, role_id: 3 }, { id: 11, role_id: 3 }]
  expect(differenceRoles(voulus, affectations, ROLES)).toEqual({ ajouts, retraits })
})

// Faux backend : on vérifie les requêtes d'écriture envoyées
describe('écriture en mode API', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  async function preparer(rolesEnEchec = []) {
    vi.stubEnv('VITE_USE_MOCK', 'false')
    vi.stubEnv('VITE_API_URL', '/api')
    vi.resetModules()
    vi.stubGlobal('localStorage', { getItem: () => null })
    const tables = { '/api/roles': ROLES, '/api/user_roles': [{ id: 10, user_id: 7, role_id: 3 }, { id: 20, user_id: 8, role_id: 2 }] }
    const ecritures = []
    vi.stubGlobal('fetch', async (url, { method, body }) => {
      const chemin = url.split('?')[0]
      if (method === 'GET') return { ok: true, status: 200, json: async () => tables[chemin] }
      const donnees = body && JSON.parse(body)
      ecritures.push([`${method} ${chemin.replace('/api', '')}`, donnees])
      if (rolesEnEchec.includes(donnees?.role_id)) return { ok: false, status: 500, json: async () => ({}) }
      return { ok: true, status: method === 'DELETE' ? 204 : 200, json: async () => ({ id: chemin.endsWith('/users') ? 7 : 30 }) }
    })
    return { ecritures, service: await import('./utilisateurService') }
  }
  const NOUVEAU = { ...LINA, id: undefined, motDePasse: 'motdepasse' }

  it('crée le compte puis ses rôles, sans renvoyer le mot de passe', async () => {
    const { ecritures, service } = await preparer()
    expect(await service.ajouterUtilisateur(NOUVEAU)).toEqual(LINA)
    expect(ecritures.map(([requete]) => requete)).toEqual(['POST /users', 'POST /user_roles', 'POST /user_roles'])
    expect(ecritures[1][1]).toEqual({ user_id: 7, role_id: 2, department_id: null })
  })

  it('annule le compte si un rôle échoue', async () => {
    const { ecritures, service } = await preparer([3])
    await expect(service.ajouterUtilisateur(NOUVEAU)).rejects.toThrow()
    expect(ecritures.slice(-2).map(([requete]) => requete)).toEqual(['DELETE /user_roles/30', 'DELETE /users/7'])
  })

  it('ne modifie que les rôles de cet utilisateur', async () => {
    const { ecritures, service } = await preparer()
    await service.modifierUtilisateur(7, { ...LINA, roles: ['administration'] })
    expect(ecritures.map(([requete]) => requete)).toEqual(['PATCH /users/7', 'POST /user_roles', 'DELETE /user_roles/10'])
  })

  it("n'envoie que is_active pour désactiver", async () => {
    const { ecritures, service } = await preparer()
    expect(await service.changerActivation(LINA, false)).toEqual({ ...LINA, actif: false })
    expect(ecritures).toEqual([['PATCH /users/7', { is_active: false }]])
  })
})
