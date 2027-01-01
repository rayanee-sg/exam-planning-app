import { idUtilisateur, listerTout } from './apiOutils'
import { chargerPlanning, lirePlanning } from './epreuveService'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

// Planning publié + lignes brutes -> épreuves d'un seul étudiant, avec seulement sa salle
export function depuisApi({ epreuves, lignes }, etudiantId) {
  const participations = lignes.etudiants.filter((e) => e.student_id === etudiantId)
  const mesEpreuves = epreuves.flatMap((epreuve) => {
    const moi = participations.find((p) => p.exam_sitting_id === epreuve.id)
    if (!moi) return []
    const place = lignes.placements.find((p) => p.exam_sitting_student_id === moi.id)
    const ligneSalle = lignes.salles.find((s) => s.id === place?.sitting_room_id)
    const salle = ligneSalle ? lignes.nomSalle(ligneSalle) : 'À définir'
    const details = epreuve.salles.find((s) => s.salle === salle)
    return [{
      ...epreuve,
      salles: [{
        salle,
        groupes: [moi.group_name_snapshot],
        effectif: details?.effectif ?? 0,
        surveillants: details?.surveillants ?? [],
      }],
    }]
  })
  return {
    epreuves: mesEpreuves,
    promo: mesEpreuves[0]?.promo ?? '',
    groupe: mesEpreuves[0]?.salles[0].groupes[0] ?? '',
  }
}

// personnel = true : les épreuves sont déjà celles de la personne connectée
export async function chargerMesExamens() {
  if (USE_MOCK) return { ...(await chargerPlanning()), personnel: false }

  const etudiants = await listerTout('/students')
  const etudiant = etudiants.find((e) => e.user_id === idUtilisateur())
  if (!etudiant) throw new Error("Aucun dossier étudiant n'est lié à votre compte.")
  const planning = await lirePlanning({ publie: true })
  return { session: planning.session, ...depuisApi(planning, etudiant.id), personnel: true }
}
