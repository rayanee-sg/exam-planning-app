import { api } from './api'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

// Fausses données, à supprimer quand le backend sera prêt
let salles = [
  { id: 1, nom: 'Amphi A', batiment: 'Bloc pédagogique', capacite: 200 },
  { id: 2, nom: 'Amphi B', batiment: 'Bloc pédagogique', capacite: 150 },
  { id: 3, nom: 'Salle 12', batiment: 'Bloc informatique', capacite: 40 },
  { id: 4, nom: 'Salle 13', batiment: 'Bloc informatique', capacite: 40 },
  { id: 5, nom: 'Labo 2', batiment: 'Bloc informatique', capacite: 25 },
]
let prochainId = 6

const attendre = () => new Promise((r) => setTimeout(r, 300)) // simule le réseau

// Salle reçue du backend -> salle utilisée par l'interface
export function depuisApi(room) {
  return { id: room.id, nom: room.name, batiment: room.building, capacite: room.capacity }
}

// Salle de l'interface -> données attendues par le backend
export function versApi(salle) {
  return { name: salle.nom, building: salle.batiment, capacity: Number(salle.capacite) }
}

// Vérifie le formulaire. Renvoie les erreurs ({} si tout est bon)
export function validerSalle({ nom, batiment, capacite }) {
  const erreurs = {}
  if (!nom || !nom.trim()) erreurs.nom = 'Le nom est obligatoire.'
  if (!batiment || !batiment.trim()) erreurs.batiment = 'Le bâtiment est obligatoire.'
  const cap = Number(capacite)
  if (!Number.isInteger(cap) || cap <= 0) {
    erreurs.capacite = 'La capacité doit être un nombre entier positif.'
  }
  return erreurs
}

export async function listerSalles() {
  if (USE_MOCK) {
    await attendre()
    return [...salles]
  }
  const rooms = await api('/rooms')
  return rooms.map(depuisApi)
}

export async function ajouterSalle(salle) {
  if (USE_MOCK) {
    await attendre()
    if (salles.some((s) => s.nom.toLowerCase() === salle.nom.trim().toLowerCase())) {
      throw new Error('Une salle porte déjà ce nom.')
    }
    const nouvelle = { ...salle, nom: salle.nom.trim(), capacite: Number(salle.capacite), id: prochainId++ }
    salles.push(nouvelle)
    return nouvelle
  }
  const room = versApi(salle)
  // Le backend ne renvoie que l'id de la salle créée
  const { id } = await api('/rooms', { method: 'POST', body: room })
  return depuisApi({ ...room, id })
}

export async function modifierSalle(id, salle) {
  if (USE_MOCK) {
    await attendre()
    const modifiee = { ...salle, nom: salle.nom.trim(), capacite: Number(salle.capacite), id }
    salles = salles.map((s) => (s.id === id ? modifiee : s))
    return modifiee
  }
  return depuisApi(await api(`/rooms/${id}`, { method: 'PATCH', body: versApi(salle) }))
}

export async function supprimerSalle(id) {
  if (USE_MOCK) {
    await attendre()
    salles = salles.filter((s) => s.id !== id)
    return
  }
  return api(`/rooms/${id}`, { method: 'DELETE' })
}
