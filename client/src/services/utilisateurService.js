import { api } from './api'
import { listerTout } from './apiOutils'
import { creerService } from './crudService'
import { ROLE_PRIORITE } from '../utils/roles'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

// Données de test : les mêmes personnes que les comptes de connexion fictifs
const mock = creerService('/users', [
  { id: 1, prenom: 'Administrateur', nom: 'Système', email: 'admin@exemple.dz', actif: true, roles: ['admin_systeme'] },
  { id: 2, prenom: 'Service', nom: 'Planification', email: 'planif@exemple.dz', actif: true, roles: ['administration'] },
  { id: 3, prenom: 'Dr', nom: 'Bennai', email: 'bennai@exemple.dz', actif: true, roles: ['resp_dept', 'enseignant'] },
  { id: 4, prenom: 'Alicia', nom: 'Z', email: 'alicia.z@exemple.dz', actif: true, roles: ['etudiant'] },
  { id: 5, prenom: 'Ancien', nom: 'Compte', email: 'ancien@exemple.dz', actif: false, roles: ['enseignant'] },
])

// Range les rôles toujours dans le même ordre ; un rôle inconnu passe à la fin
function trierRoles(roles) {
  const rang = (r) => (ROLE_PRIORITE.includes(r) ? ROLE_PRIORITE.indexOf(r) : ROLE_PRIORITE.length)
  return [...roles].sort((a, b) => rang(a) - rang(b))
}

// Ligne users + ses lignes user_roles -> utilisateur de l'interface
export function depuisApi(user, affectations = [], rolesApi = []) {
  const noms = affectations.map((a) => rolesApi.find((r) => r.id === a.role_id)?.name).filter(Boolean)
  return {
    id: user.id,
    prenom: user.first_name,
    nom: user.last_name,
    email: user.email,
    actif: Boolean(user.is_active),
    roles: trierRoles(new Set(noms)),
  }
}

// Utilisateur de l'interface -> colonnes de users (les rôles sont dans une autre table).
// Le mot de passe n'est envoyé que s'il est rempli, donc à la création.
export function versApi({ prenom, nom, email, actif, motDePasse }) {
  return {
    first_name: prenom.trim(),
    last_name: nom.trim(),
    email: email.trim().toLowerCase(),
    is_active: actif,
    ...(motDePasse && { password: motDePasse }),
  }
}

// Compare les rôles voulus aux lignes user_roles existantes.
// Renvoie les role_id à ajouter et les id de lignes à supprimer.
export function differenceRoles(voulus, affectations, rolesApi) {
  const idsVoulus = rolesApi.filter((r) => voulus.includes(r.name)).map((r) => r.id)
  return {
    ajouts: idsVoulus.filter((id) => !affectations.some((a) => a.role_id === id)),
    retraits: affectations.filter((a) => !idsVoulus.includes(a.role_id)).map((a) => a.id),
  }
}

// Rôle global (department_id NULL) : le seul type pris en compte par les permissions du backend
const ajouterRole = (user_id, role_id) =>
  api('/user_roles', { method: 'POST', body: { user_id, role_id, department_id: null } })
const retirerRole = (id) => api(`/user_roles/${id}`, { method: 'DELETE' })

// { utilisateurs, roles } : roles = noms des rôles que l'on peut attribuer
export async function chargerUtilisateurs() {
  if (USE_MOCK) return { utilisateurs: await mock.lister(), roles: ROLE_PRIORITE }
  const [users, affectations, rolesApi] = await Promise.all([
    listerTout('/users'),
    listerTout('/user_roles'),
    listerTout('/roles'),
  ])
  return {
    utilisateurs: users.map((u) =>
      depuisApi(u, affectations.filter((a) => a.user_id === u.id), rolesApi)
    ),
    roles: trierRoles(rolesApi.map((r) => r.name)),
  }
}

export async function ajouterUtilisateur(utilisateur) {
  const { motDePasse, ...visible } = utilisateur // jamais gardé dans la page
  const propre = { ...visible, ...nettoyer(visible), roles: trierRoles(visible.roles) }
  if (USE_MOCK) return mock.creer(propre)

  const rolesApi = await listerTout('/roles')
  const { id } = await api('/users', { method: 'POST', body: versApi({ ...visible, motDePasse }) })
  const lignesCreees = []
  try {
    for (const roleId of differenceRoles(visible.roles, [], rolesApi).ajouts) {
      lignesCreees.push((await ajouterRole(id, roleId)).id)
    }
  } catch (erreur) {
    // Pas de compte à moitié créé : on retire les rôles déjà ajoutés, puis le compte
    try {
      for (const ligne of lignesCreees) await retirerRole(ligne)
      await api(`/users/${id}`, { method: 'DELETE' })
    } catch {
      throw new Error("Le compte a été créé, mais pas tous ses rôles. Rechargez la page puis modifiez-le.")
    }
    throw erreur
  }
  return { ...propre, id }
}

export async function modifierUtilisateur(id, utilisateur) {
  const propre = { ...utilisateur, ...nettoyer(utilisateur), roles: trierRoles(utilisateur.roles) }
  if (USE_MOCK) return mock.modifier(id, propre)

  const [toutes, rolesApi] = await Promise.all([listerTout('/user_roles'), listerTout('/roles')])
  const { ajouts, retraits } = differenceRoles(
    utilisateur.roles,
    toutes.filter((a) => a.user_id === id),
    rolesApi
  )
  await api(`/users/${id}`, { method: 'PATCH', body: versApi(utilisateur) })
  for (const roleId of ajouts) await ajouterRole(id, roleId)
  for (const ligne of retraits) await retirerRole(ligne)
  return { ...propre, id }
}

export async function changerActivation(utilisateur, actif) {
  if (USE_MOCK) return mock.modifier(utilisateur.id, { actif })
  await api(`/users/${utilisateur.id}`, { method: 'PATCH', body: { is_active: actif } })
  return { ...utilisateur, actif }
}

// Mêmes espaces et même casse que ce qui est enregistré
function nettoyer({ prenom, nom, email }) {
  return { prenom: prenom.trim(), nom: nom.trim(), email: email.trim().toLowerCase() }
}
