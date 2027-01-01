import { api } from './api'
import { idUtilisateur, listerTout } from './apiOutils'
import { chargerPlanning } from './epreuveService'
import { departements as departementsTest } from './mockData'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

const STATUTS = { PENDING: 'en_validation', APPROVED: 'valide', REJECTED: 'refuse' }
const STATUTS_API = { valide: 'APPROVED', refuse: 'REJECTED' }

const dateHeure = (iso) =>
  new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })

// Ligne planning_approvals + version du planning -> suivi de validation d'un département
export function depuisApi(approbation, version) {
  const historique = []
  if (approbation?.reviewed_at) {
    historique.push({
      id: 'decision',
      action:
        approbation.status === 'REJECTED'
          ? `Modifications demandées : « ${approbation.comment} »`
          : 'Planning validé',
      auteur: 'Responsable de département',
      date: dateHeure(approbation.reviewed_at),
    })
  }
  if (version?.submitted_at) {
    historique.push({
      id: 'envoi',
      action: 'Planning transmis pour validation',
      auteur: 'Service Planification',
      date: dateHeure(version.submitted_at),
    })
  }
  // Un brouillon n'est pas encore soumis au département, même si sa ligne d'approbation est prête
  const transmis = approbation && version && version.status !== 'DRAFT'
  return {
    id: approbation?.id ?? null,
    statut: transmis ? STATUTS[approbation.status] : 'non_transmis',
    historique,
  }
}

// Décision du responsable -> colonnes de planning_approvals
export function versApi({ statut, motif }, utilisateurId, maintenant = new Date()) {
  return {
    status: STATUTS_API[statut],
    comment: motif ?? null,
    reviewed_by: utilisateurId,
    reviewed_at: maintenant.toISOString().slice(0, 19).replace('T', ' '), // la base est en UTC
  }
}

const suiviTest = () => ({
  id: null,
  statut: 'en_validation',
  historique: [
    { id: 1, action: 'Planning transmis pour validation', auteur: 'Service Planification', date: 'Aujourd’hui, 09:30' },
  ],
})

// suivis : { [id du département]: { id, statut, historique } }
export async function chargerValidation() {
  if (USE_MOCK) {
    return {
      ...(await chargerPlanning()),
      departements: departementsTest,
      suivis: Object.fromEntries(departementsTest.map((d) => [d.id, suiviTest()])),
    }
  }
  const [planning, lignes, approbations] = await Promise.all([
    chargerPlanning(),
    listerTout('/departments'),
    listerTout('/planning_approvals'),
  ])
  const approbationDe = (id) =>
    approbations.find((a) => a.department_id === id && a.planning_version_id === planning.version?.id)
  return {
    ...planning,
    departements: lignes.map((d) => ({ id: d.id, nom: d.name })),
    suivis: Object.fromEntries(lignes.map((d) => [d.id, depuisApi(approbationDe(d.id), planning.version)])),
  }
}

// En mode test on peut changer d'avis ; la base n'accepte qu'une décision par planning transmis
export const peutDecider = (suivi) => USE_MOCK || suivi?.statut === 'en_validation'

export async function enregistrerDecision(suivi, decision) {
  if (USE_MOCK) return
  await api(`/planning_approvals/${suivi.id}`, {
    method: 'PATCH',
    body: versApi(decision, idUtilisateur()),
  })
}
