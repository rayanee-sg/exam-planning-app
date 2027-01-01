import { listerTout } from './apiOutils'
import { creerService } from './crudService'
import { statutDepuisApi } from '../utils/versions'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

const S1 = 'Session S1 2026-2027'
const S2 = 'Session S2 2025-2026'
const mock = creerService('/planning_versions', [
  { id: 5, session: S1, numero: 3, statut: 'brouillon', creeLe: '2026-12-28T09:12:00.000Z', soumisLe: null, publieLe: null },
  { id: 4, session: S1, numero: 2, statut: 'refuse', creeLe: '2026-12-20T10:00:00.000Z', soumisLe: '2026-12-21T08:30:00.000Z', publieLe: null },
  { id: 3, session: S1, numero: 1, statut: 'refuse', creeLe: '2026-12-14T10:00:00.000Z', soumisLe: '2026-12-15T08:30:00.000Z', publieLe: null },
  { id: 2, session: S2, numero: 2, statut: 'publie', creeLe: '2026-05-10T10:00:00.000Z', soumisLe: '2026-05-11T09:00:00.000Z', publieLe: '2026-05-14T09:00:00.000Z' },
  { id: 1, session: S2, numero: 1, statut: 'archive', creeLe: '2026-05-02T10:00:00.000Z', soumisLe: '2026-05-03T09:00:00.000Z', publieLe: '2026-05-06T09:00:00.000Z' },
])

// Ligne planning_versions + sa session -> version de l'interface
export function depuisApi(version, session) {
  return {
    id: version.id,
    session: session?.name ?? '—',
    numero: version.version_number,
    statut: statutDepuisApi(version.status),
    creeLe: version.created_at,
    soumisLe: version.submitted_at,
    publieLe: version.published_at,
  }
}

// Les versions les plus récentes d'abord
export async function listerVersions() {
  if (USE_MOCK) return mock.lister()
  const [versions, sessions] = await Promise.all([
    listerTout('/planning_versions'),
    listerTout('/exam_sessions'),
  ])
  return versions
    .map((v) => depuisApi(v, sessions.find((s) => s.id === v.exam_session_id)))
    .sort((a, b) => b.creeLe.localeCompare(a.creeLe) || b.numero - a.numero)
}
