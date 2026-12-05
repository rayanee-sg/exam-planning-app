import { api } from './api'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

// Faux comptes, à supprimer quand le backend sera prêt
const COMPTES_TEST = [
  { identifiant: 'admin', motDePasse: 'admin123', nom: 'Administrateur', roles: ['admin_systeme'] },
  { identifiant: 'planif', motDePasse: 'test1234', nom: 'Service Planification', roles: ['administration'] },
  { identifiant: 'chef.info', motDePasse: 'test1234', nom: 'Dr Bennai', roles: ['enseignant', 'resp_dept'] },
  { identifiant: 'Dr.bennai', motDePasse: 'test1234', nom: 'Dr Bennai', roles: ['enseignant'] },
  { identifiant: '202233006501', motDePasse: 'test1234', nom: 'Alicia Z', roles: ['etudiant'] },
]

export async function login(identifiant, motDePasse) {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 500)) // simule le délai réseau
    const compte = COMPTES_TEST.find(
      (c) => c.identifiant === identifiant && c.motDePasse === motDePasse
    )
    if (!compte) throw new Error('Identifiant ou mot de passe incorrect')
    return {
      token: `faux-token-${compte.identifiant}`,
      utilisateur: { nom: compte.nom, roles: compte.roles },
    }
  }
  return api('/auth/login', { method: 'POST', body: { identifiant, motDePasse } })
}