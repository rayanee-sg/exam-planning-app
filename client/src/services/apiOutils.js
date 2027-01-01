import { api } from './api'

const TAILLE_PAGE = 100 // maximum accepté par le backend
const PAGES_EN_PARALLELE = 4

// Le backend renvoie au plus 100 lignes à la fois : on lit toutes les pages d'une table
export async function listerTout(chemin) {
  const lirePage = (n) => api(`${chemin}?limit=${TAILLE_PAGE}&offset=${n * TAILLE_PAGE}`)

  const lignes = await lirePage(0)
  let derniere = lignes.length
  for (let n = 1; derniere === TAILLE_PAGE; n += PAGES_EN_PARALLELE) {
    const pages = await Promise.all(
      Array.from({ length: PAGES_EN_PARALLELE }, (_, i) => lirePage(n + i))
    )
    lignes.push(...pages.flat())
    derniere = pages.at(-1).length
  }
  return lignes
}

// Colonne DATE -> 'AAAA-MM-JJ'.
// MySQL/Express envoie minuit à l'heure du serveur ('2027-01-09T23:00:00.000Z' pour le 10 à Alger) :
// ajouter 12 h avant de lire la date UTC donne le bon jour quel que soit le fuseau du serveur.
export function dateDepuisApi(valeur) {
  if (!valeur) return ''
  if (!valeur.includes('T')) return valeur.slice(0, 10)
  return new Date(Date.parse(valeur) + 12 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

// Colonne TIME -> 'HH:MM' ('08:30:00' -> '08:30')
export function heureDepuisApi(valeur) {
  return valeur ? valeur.slice(0, 5) : ''
}

// Id du compte connecté (enregistré par AuthContext à la connexion)
export function idUtilisateur() {
  try {
    return JSON.parse(localStorage.getItem('user'))?.id ?? null
  } catch {
    return null
  }
}
