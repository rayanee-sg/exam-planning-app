import { useEffect, useState } from 'react'
import Table from '../../components/ui/Table'
import Alert from '../../components/ui/Alert'
import { listerVersions } from '../../services/versionService'
import { STATUTS_VERSION } from '../../utils/versions'

const COLONNES = [
  { key: 'session', label: 'Session' },
  { key: 'numero', label: 'Version' },
  { key: 'etat', label: 'Statut' },
  { key: 'creeLe', label: 'Créée le' },
  { key: 'soumisLe', label: 'Soumise le' },
  { key: 'publieLe', label: 'Publiée le' },
]

const dateFr = (iso) => (iso ? new Date(iso).toLocaleDateString('fr-FR') : '—')

export default function Versions() {
  const [versions, setVersions] = useState([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')

  useEffect(() => {
    listerVersions()
      .then(setVersions)
      .catch((err) => setErreur(err.message))
      .finally(() => setChargement(false))
  }, [])

  const lignes = versions.map((v) => ({
    id: v.id,
    session: v.session,
    numero: `Version ${v.numero}`,
    etat: (
      <span
        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUTS_VERSION[v.statut]?.style}`}
      >
        {STATUTS_VERSION[v.statut]?.libelle}
      </span>
    ),
    creeLe: dateFr(v.creeLe),
    soumisLe: dateFr(v.soumisLe),
    publieLe: dateFr(v.publieLe),
  }))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-univ">Versions du planning</h1>
        <p className="text-sm text-slate-500">Suivi de chaque version, du brouillon à la publication</p>
      </div>

      {erreur && <Alert type="error">{erreur}</Alert>}

      {chargement ? (
        <p className="text-slate-500">Chargement...</p>
      ) : (
        !erreur && <Table columns={COLONNES} rows={lignes} />
      )}
    </div>
  )
}
