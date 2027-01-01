import { api } from './api'
import { dateDepuisApi, heureDepuisApi, listerTout } from './apiOutils'
import { creerService } from './crudService'
import { capacites as capacitesTest, epreuves as epreuvesTest } from './mockData'
import { listerSessions, sessionCourante } from './sessionService'
import { enMinutes } from '../utils/conflits'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'
const mock = creerService('/epreuves', epreuvesTest)

// Avec le backend, on peut seulement déplacer une épreuve (date et heures) :
// la créer ou la supprimer touche une dizaine de tables, sans route qui le fasse en une fois.
export const ECRITURE_COMPLETE = USE_MOCK

const unique = (liste) => [...new Set(liste)]

// Une épreuve placée (exam_sitting) et ses lignes liées -> épreuve de l'interface
export function depuisApi(
  sitting,
  { programme, salles = [], groupes = [], surveillants = [], etudiants = [], placements = [], nomSalle = (s) => s.room_name_snapshot } = {}
) {
  const codeGroupe = new Map(groupes.map((g) => [g.group_id, g.group_code_snapshot]))
  const groupeEtudiant = new Map(etudiants.map((e) => [e.id, codeGroupe.get(e.group_id)]))

  return {
    id: sitting.id,
    module: sitting.module_name_snapshot,
    promo: programme?.code ?? '—',
    departement_id: programme?.department_id ?? null,
    date: dateDepuisApi(sitting.exam_date),
    debut: heureDepuisApi(sitting.start_time),
    fin: heureDepuisApi(sitting.end_time),
    salles: salles.map((s) => {
      const places = placements.filter((p) => p.sitting_room_id === s.id)
      const groupesPlaces = unique(places.map((p) => groupeEtudiant.get(p.exam_sitting_student_id)))
      return {
        salle: nomSalle(s),
        // Tant que les étudiants ne sont pas répartis, on ne sait pas quel groupe va où
        groupes: (places.length > 0 ? groupesPlaces : [...codeGroupe.values()]).filter(Boolean).sort(),
        effectif: places.length,
        surveillants: surveillants
          .filter((v) => v.sitting_room_id === s.id)
          .map((v) => v.teacher_name_snapshot),
      }
    }),
  }
}

// Date et heures de l'interface -> colonnes de exam_sittings
export function versApi({ date, debut, fin }) {
  return {
    exam_date: date,
    start_time: `${debut}:00`,
    end_time: `${fin}:00`,
    duration_minutes_snapshot: enMinutes(fin) - enMinutes(debut),
  }
}

// { nom de salle: capacité }. Deux bâtiments peuvent avoir une salle du même nom : on précise alors lequel.
export function nommerSalles(rooms) {
  const fois = (nom) => rooms.filter((r) => r.name === nom).length
  return new Map(
    rooms.map((r) => [
      r.id,
      { nom: fois(r.name) > 1 ? `${r.name} (${r.building})` : r.name, capacite: r.capacity },
    ])
  )
}

// Choisit la session et la version du planning à afficher.
// publie = true : seulement un planning publié (étudiants et enseignants ne voient pas les brouillons)
export function choisirVersion(sessions, versions, publie = false) {
  const visibles = publie ? versions.filter((v) => v.status === 'PUBLISHED') : versions
  const session = sessionCourante(
    publie ? sessions.filter((s) => visibles.some((v) => v.exam_session_id === s.id)) : sessions
  )
  const version = visibles
    .filter((v) => v.exam_session_id === session?.id)
    .sort((a, b) => b.version_number - a.version_number)[0]
  return { session, version: version ?? null }
}

const grouper = (lignes, cle) => {
  const groupes = new Map()
  for (const ligne of lignes) {
    if (!groupes.has(ligne[cle])) groupes.set(ligne[cle], [])
    groupes.get(ligne[cle]).push(ligne)
  }
  return (id) => groupes.get(id) ?? []
}

// Lit le planning complet du backend, avec les lignes brutes utiles aux pages personnelles
export async function lirePlanning({ publie = false } = {}) {
  const [sessions, versions] = await Promise.all([listerSessions(), listerTout('/planning_versions')])
  const { session, version } = choisirVersion(sessions, versions, publie)

  const [rooms, programmes, sittings, salles, groupes, surveillants, etudiants, placements] =
    await Promise.all([
      listerTout('/rooms'),
      listerTout('/programs'),
      ...[
        '/exam_sittings', '/sitting_rooms', '/exam_sitting_groups',
        '/invigilator_assignments', '/exam_sitting_students', '/student_room_assignments',
      ].map((chemin) => (version ? listerTout(chemin) : [])),
    ])

  const infosSalles = nommerSalles(rooms)
  const nomSalle = (s) => infosSalles.get(s.room_id)?.nom ?? s.room_name_snapshot
  const par = (lignes) => grouper(lignes, 'exam_sitting_id')
  const [sallesDe, groupesDe, surveillantsDe, etudiantsDe, placementsDe] =
    [salles, groupes, surveillants, etudiants, placements].map(par)

  const epreuves = sittings
    .filter((s) => s.planning_version_id === version?.id)
    .map((s) =>
      depuisApi(s, {
        programme: programmes.find((p) => p.id === s.program_id),
        salles: sallesDe(s.id),
        groupes: groupesDe(s.id),
        surveillants: surveillantsDe(s.id),
        etudiants: etudiantsDe(s.id),
        placements: placementsDe(s.id),
        nomSalle,
      })
    )

  return {
    session,
    version,
    epreuves,
    capacites: Object.fromEntries([...infosSalles.values()].map((r) => [r.nom, r.capacite])),
    lignes: { sittings, surveillants, etudiants, placements, salles, nomSalle },
  }
}

// { session, epreuves, capacites } : ce dont les pages de planification ont besoin
export async function chargerPlanning(options) {
  if (USE_MOCK) {
    const [epreuves, sessions] = await Promise.all([mock.lister(), listerSessions()])
    return { session: sessions[0] ?? null, version: null, epreuves, capacites: capacitesTest }
  }
  const { session, version, epreuves, capacites } = await lirePlanning(options)
  return { session, version, epreuves, capacites }
}

export async function creerEpreuve(donnees) {
  if (USE_MOCK) return mock.creer(donnees)
  throw new Error("La création d'une épreuve n'est pas encore reliée au backend.")
}

export async function modifierEpreuve(epreuve, donnees) {
  if (USE_MOCK) return mock.modifier(epreuve.id, donnees)
  const body = versApi(donnees)
  // La base exige que la durée reste celle de l'examen
  if (body.duration_minutes_snapshot !== versApi(epreuve).duration_minutes_snapshot) {
    throw new Error("La durée de l'épreuve ne peut pas changer : gardez le même écart entre début et fin.")
  }
  await api(`/exam_sittings/${epreuve.id}`, { method: 'PATCH', body })
  return { ...epreuve, date: donnees.date, debut: donnees.debut, fin: donnees.fin }
}

export async function supprimerEpreuve(id) {
  if (USE_MOCK) return mock.supprimer(id)
  throw new Error("La suppression d'une épreuve n'est pas encore reliée au backend.")
}
