import { api } from './api'
import { dateDepuisApi, heureDepuisApi, idUtilisateur, listerTout } from './apiOutils'
import { creerService } from './crudService'
import { sessions as sessionsTest } from './mockData'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'
const mock = creerService('/sessions', sessionsTest)

const REGLE_INTERVALLE = 'MIN_INTERVAL_MINUTES'
const MINUTES_PAR_JOUR = 24 * 60

const TYPES_API = { S1: 'S1', S2: 'S2', Rattrapage: 'RESIT', Autre: 'OTHER' }
const TYPES_INTERFACE = { S1: 'S1', S2: 'S2', RESIT: 'Rattrapage', OTHER: 'Autre' }

// Numéros ISO des jours dans la base (lundi = 1), dans l'ordre de la semaine universitaire
const JOURS_ISO = { sam: 6, dim: 7, lun: 1, mar: 2, mer: 3, jeu: 4, ven: 5 }

const creneauDe = (fenetre) =>
  `${heureDepuisApi(fenetre.start_time)}-${heureDepuisApi(fenetre.end_time)}`

// Lignes du backend -> session de l'interface.
// Les jours, créneaux et règles sont dans des tables séparées.
export function depuisApi(session, { jours = [], fenetres = [], regles = [] } = {}) {
  const numeros = jours.map((j) => j.day_of_week)
  const intervalle = regles.find((r) => r.rule_code === REGLE_INTERVALLE && r.is_active)
  return {
    id: session.id,
    nom: session.name,
    type: TYPES_INTERFACE[session.session_type],
    date_debut: dateDepuisApi(session.start_date),
    date_fin: dateDepuisApi(session.end_date),
    jours_ouvres: Object.keys(JOURS_ISO).filter((j) => numeros.includes(JOURS_ISO[j])).join(','),
    creneaux: fenetres.map(creneauDe).sort().join(', '),
    intervalle_min_jours: intervalle ? Math.ceil(intervalle.integer_value / MINUTES_PAR_JOUR) : 0,
    statut: session.status,
  }
}

// Session de l'interface -> lignes attendues par le backend, une clé par table
export function versApi(session) {
  const separer = (texte) => texte.split(',').map((x) => x.trim()).filter(Boolean)
  return {
    session: {
      name: session.nom,
      session_type: TYPES_API[session.type],
      start_date: session.date_debut,
      end_date: session.date_fin,
    },
    jours: separer(session.jours_ouvres).map((j) => ({ day_of_week: JOURS_ISO[j] })),
    fenetres: [...new Set(separer(session.creneaux))].map((c) => {
      const [debut, fin] = c.split('-')
      return { name: `Créneau ${c}`, start_time: `${debut}:00`, end_time: `${fin}:00` }
    }),
    regle: {
      rule_code: REGLE_INTERVALLE,
      value_type: 'INTEGER',
      integer_value: Number(session.intervalle_min_jours) * MINUTES_PAR_JOUR,
      is_active: true,
    },
  }
}

// Session la plus utile à afficher : en cours, sinon la plus récente non clôturée
export function sessionCourante(sessions) {
  const recentes = [...sessions].sort((a, b) => b.date_debut.localeCompare(a.date_debut))
  return (
    recentes.find((s) => s.statut === 'IN_PROGRESS') ??
    recentes.find((s) => s.statut !== 'CLOSED') ??
    recentes[0] ??
    null
  )
}

async function lireDetails() {
  const [jours, fenetres, regles] = await Promise.all([
    listerTout('/session_working_days'),
    listerTout('/session_time_windows'),
    listerTout('/session_rules'),
  ])
  return (id) => ({
    jours: jours.filter((x) => x.exam_session_id === id),
    fenetres: fenetres.filter((x) => x.exam_session_id === id),
    regles: regles.filter((x) => x.exam_session_id === id),
  })
}

// Une session doit tenir dans une année universitaire ; on garde l'actuelle si elle convient
async function trouverAnnee(debut, fin, anneeActuelle) {
  const annees = (await listerTout('/academic_years')).filter(
    (a) => dateDepuisApi(a.start_date) <= debut && dateDepuisApi(a.end_date) >= fin
  )
  const annee = annees.find((a) => a.id === anneeActuelle) ?? annees[0]
  if (!annee) throw new Error('Aucune année universitaire enregistrée ne couvre ces dates.')
  return annee.id
}

const ajouter = (chemin, body) => api(chemin, { method: 'POST', body })
const supprimer = (chemin, id) => api(`${chemin}/${id}`, { method: 'DELETE' })

export async function listerSessions() {
  if (USE_MOCK) return mock.lister()
  const [sessions, detailsDe] = await Promise.all([listerTout('/exam_sessions'), lireDetails()])
  return sessions.map((s) => depuisApi(s, detailsDe(s.id)))
}

export async function creerSession(donnees) {
  if (USE_MOCK) return mock.creer(donnees)
  const { session, jours, fenetres, regle } = versApi(donnees)
  const academic_year_id = await trouverAnnee(session.start_date, session.end_date)
  const { id } = await ajouter('/exam_sessions', {
    ...session,
    academic_year_id,
    created_by: idUtilisateur(),
  })

  try {
    const lien = { exam_session_id: id }
    for (const j of jours) await ajouter('/session_working_days', { ...j, ...lien })
    for (const f of fenetres) await ajouter('/session_time_windows', { ...f, ...lien })
    await ajouter('/session_rules', { ...regle, ...lien })
  } catch (erreur) {
    // Pas de session à moitié créée : ses jours, créneaux et règles partent avec elle
    await supprimer('/exam_sessions', id).catch(() => {})
    throw erreur
  }
  return { ...donnees, id, statut: 'DRAFT' }
}

export async function modifierSession(id, donnees) {
  if (USE_MOCK) return mock.modifier(id, donnees)
  const { session, jours, fenetres, regle } = versApi(donnees)
  const [actuelle, detailsDe] = await Promise.all([api(`/exam_sessions/${id}`), lireDetails()])
  const details = detailsDe(id)
  const avant = depuisApi(actuelle, details)
  const lien = { exam_session_id: id }

  const academic_year_id = await trouverAnnee(
    session.start_date,
    session.end_date,
    actuelle.academic_year_id
  )
  await api(`/exam_sessions/${id}`, { method: 'PATCH', body: { ...session, academic_year_id } })

  // On n'écrit que les différences. Le formulaire ne propose pas le vendredi : on n'y touche pas.
  const numeros = jours.map((j) => j.day_of_week)
  for (const j of jours) {
    if (!details.jours.some((x) => x.day_of_week === j.day_of_week)) {
      await ajouter('/session_working_days', { ...j, ...lien })
    }
  }
  for (const x of details.jours) {
    if (x.day_of_week !== JOURS_ISO.ven && !numeros.includes(x.day_of_week)) {
      await supprimer('/session_working_days', x.id)
    }
  }

  const voulus = fenetres.map(creneauDe)
  const existants = details.fenetres.map(creneauDe)
  for (const f of fenetres) {
    if (!existants.includes(creneauDe(f))) await ajouter('/session_time_windows', { ...f, ...lien })
  }
  for (const x of details.fenetres) {
    if (!voulus.includes(creneauDe(x))) await supprimer('/session_time_windows', x.id)
  }

  if (Number(donnees.intervalle_min_jours) !== avant.intervalle_min_jours) {
    const ligne = details.regles.find((r) => r.rule_code === REGLE_INTERVALLE)
    if (ligne) await api(`/session_rules/${ligne.id}`, { method: 'PATCH', body: regle })
    else await ajouter('/session_rules', { ...regle, ...lien })
  }

  const [relue, relireDetails] = await Promise.all([api(`/exam_sessions/${id}`), lireDetails()])
  return depuisApi(relue, relireDetails(id))
}

export async function supprimerSession(id) {
  if (USE_MOCK) return mock.supprimer(id)
  return supprimer('/exam_sessions', id)
}
