import { api } from './api'
import { idUtilisateur, listerTout } from './apiOutils'
import { creerService } from './crudService'
import { chargerPlanning, lirePlanning } from './epreuveService'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

const mockIndispos = creerService('/indisponibilites', [
  { id: 1, date: '2027-01-19', creneau: 'Toute la journée', motif: 'Soutenance de mémoire' },
])

export const TOUTE_LA_JOURNEE = 'Toute la journée'

// Planning publié + lignes brutes -> épreuves surveillées par un seul enseignant
export function depuisApi({ epreuves, lignes }, enseignantId, nom) {
  const affectations = lignes.surveillants.filter((v) => v.teacher_id === enseignantId)
  return epreuves.flatMap((epreuve) => {
    const affectation = affectations.find((a) => a.exam_sitting_id === epreuve.id)
    const ligneSalle = lignes.salles.find((s) => s.id === affectation?.sitting_room_id)
    if (!ligneSalle) return []
    const salle = lignes.nomSalle(ligneSalle)
    return [{
      ...epreuve,
      salles: epreuve.salles.filter((s) => s.salle === salle).map((s) => ({ ...s, surveillants: [nom] })),
    }]
  })
}

// Les colonnes *_datetime_local contiennent l'heure locale de l'université.
// On lit l'heure telle quelle, ce qui suppose un serveur en UTC (cas de Docker).
export function indispoDepuisApi(ligne) {
  const debut = ligne.start_datetime_local
  const fin = ligne.end_datetime_local
  const [heureDebut, heureFin] = [debut.slice(11, 16), fin.slice(11, 16)]
  const journee = heureDebut === '00:00' && ['23:59', '00:00'].includes(heureFin)
  return {
    id: ligne.id,
    date: debut.slice(0, 10),
    creneau: journee ? TOUTE_LA_JOURNEE : `${heureDebut}-${heureFin}`,
    motif: ligne.reason ?? '',
  }
}

export function indispoVersApi({ date, creneau, motif }) {
  const [debut, fin] = creneau === TOUTE_LA_JOURNEE ? ['00:00:00', '23:59:59'] : creneau.split('-').map((h) => `${h}:00`)
  return {
    start_datetime_local: `${date} ${debut}`,
    end_datetime_local: `${date} ${fin}`,
    reason: motif,
  }
}

async function enseignantConnecte() {
  const enseignants = await listerTout('/teachers')
  const enseignant = enseignants.find((e) => e.user_id === idUtilisateur())
  if (!enseignant) throw new Error("Aucun dossier enseignant n'est lié à votre compte.")
  return enseignant
}

// personnel = true : les épreuves sont déjà celles de la personne connectée
export async function chargerMesSurveillances(nom) {
  if (USE_MOCK) {
    const [planning, indispos] = await Promise.all([chargerPlanning(), mockIndispos.lister()])
    return { ...planning, indispos, personnel: false }
  }
  const enseignant = await enseignantConnecte()
  const [planning, indispos] = await Promise.all([
    lirePlanning({ publie: true }),
    listerTout('/teacher_unavailabilities'),
  ])
  return {
    session: planning.session,
    epreuves: depuisApi(planning, enseignant.id, nom),
    indispos: indispos.filter((i) => i.teacher_id === enseignant.id).map(indispoDepuisApi),
    personnel: true,
  }
}

export async function creerIndispo(donnees) {
  if (USE_MOCK) return mockIndispos.creer(donnees)
  const enseignant = await enseignantConnecte()
  const { id } = await api('/teacher_unavailabilities', {
    method: 'POST',
    body: { ...indispoVersApi(donnees), teacher_id: enseignant.id },
  })
  return { ...donnees, id }
}

export async function supprimerIndispo(id) {
  if (USE_MOCK) return mockIndispos.supprimer(id)
  return api(`/teacher_unavailabilities/${id}`, { method: 'DELETE' })
}
