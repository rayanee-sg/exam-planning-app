import { chargerPlanning, lirePlanning } from './epreuveService'
import { enseignantConnecte, listerIndisponibilites } from './indisponibiliteService'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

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

// personnel = true : les épreuves sont déjà celles de la personne connectée
export async function chargerMesSurveillances(nom) {
  if (USE_MOCK) {
    const [planning, indispos] = await Promise.all([chargerPlanning(), listerIndisponibilites()])
    return { ...planning, indispos, personnel: false }
  }
  const enseignant = await enseignantConnecte()
  const [planning, indispos] = await Promise.all([
    lirePlanning({ publie: true }),
    listerIndisponibilites(),
  ])
  return {
    session: planning.session,
    epreuves: depuisApi(planning, enseignant.id, nom),
    indispos,
    personnel: true,
  }
}
