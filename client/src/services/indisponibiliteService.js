import { api } from './api'
import { idUtilisateur, listerTout } from './apiOutils'
import { creerService } from './crudService'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

const mock = creerService('/teacher_unavailabilities', [
  { id: 1, date: '2027-01-19', debut: '00:00', fin: '23:59', motif: 'Soutenance de mémoire', statut: 'en_attente' },
])

const STATUTS = { PENDING: 'en_attente', APPROVED: 'acceptee', REJECTED: 'refusee' }

// Ligne teacher_unavailabilities -> indisponibilité de l'interface.
// Les colonnes *_datetime_local contiennent l'heure locale de l'université :
// on la lit telle quelle, ce qui suppose un serveur en UTC (cas de Docker).
export function depuisApi(ligne) {
  const debut = ligne.start_datetime_local
  const fin = ligne.end_datetime_local
  const date = debut.slice(0, 10)
  return {
    id: ligne.id,
    date,
    debut: debut.slice(11, 16),
    // L'interface ne gère qu'un jour : au-delà, on s'arrête à la fin de la journée
    fin: fin.slice(0, 10) === date ? fin.slice(11, 16) : '23:59',
    motif: ligne.reason ?? '',
    statut: STATUTS[ligne.status],
  }
}

// Indisponibilité de l'interface -> colonnes de la table.
// Le statut n'est pas envoyé : la base met PENDING (en attente).
export function versApi({ date, debut, fin, motif }) {
  return {
    start_datetime_local: `${date} ${debut}:00`,
    end_datetime_local: `${date} ${fin}:00`,
    reason: motif.trim(),
  }
}

// Fiche teachers du compte connecté
export async function enseignantConnecte() {
  const enseignants = await listerTout('/teachers')
  const enseignant = enseignants.find((e) => e.user_id === idUtilisateur())
  if (!enseignant) throw new Error("Aucun dossier enseignant n'est lié à votre compte.")
  return enseignant
}

// Seulement celles de l'enseignant connecté
export async function listerIndisponibilites() {
  if (USE_MOCK) return mock.lister()
  const [enseignant, lignes] = await Promise.all([
    enseignantConnecte(),
    listerTout('/teacher_unavailabilities'),
  ])
  return lignes.filter((l) => l.teacher_id === enseignant.id).map(depuisApi)
}

export async function ajouterIndisponibilite(donnees) {
  const nouvelle = { ...donnees, motif: donnees.motif.trim(), statut: 'en_attente' }
  if (USE_MOCK) return mock.creer(nouvelle)
  const enseignant = await enseignantConnecte()
  // Le backend ne renvoie que l'id de la ligne créée
  const { id } = await api('/teacher_unavailabilities', {
    method: 'POST',
    body: { ...versApi(donnees), teacher_id: enseignant.id },
  })
  return { ...nouvelle, id }
}

export async function supprimerIndisponibilite(id) {
  if (USE_MOCK) return mock.supprimer(id)
  return api(`/teacher_unavailabilities/${id}`, { method: 'DELETE' })
}
