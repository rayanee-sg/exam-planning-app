import { useEffect, useState } from 'react'
import Button from '../../components/ui/Button'
import Alert from '../../components/ui/Alert'
import { detecterConflits, mesurer } from '../../utils/conflits'
import { chargerPlanning } from '../../services/epreuveService'

// Libellé et couleur de chaque type de conflit
const TYPES = {
  etudiant: { libelle: 'Étudiant', style: 'bg-red-100 text-red-700' },
  salle: { libelle: 'Salle', style: 'bg-orange-100 text-orange-700' },
  surveillant: { libelle: 'Surveillant', style: 'bg-amber-100 text-amber-800' },
}

// Lance la vérification et chronomètre sa durée (sans compter le chargement des données)
function verifier({ epreuves, capacites, session }) {
  const regles = { intervalleMinJours: session?.intervalle_min_jours ?? 2 }
  const { resultat, dureeMs } = mesurer(() => detecterConflits(epreuves, capacites, regles))
  return { epreuves, conflits: resultat, dureeMs, heure: new Date().toLocaleTimeString('fr-FR') }
}

export default function Conflits() {
  const [verification, setVerification] = useState(null)
  const [historique, setHistorique] = useState([])
  const [filtre, setFiltre] = useState('tous')
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')

  useEffect(() => {
    chargerPlanning()
      .then((planning) => setVerification(verifier(planning)))
      .catch((err) => setErreur(err.message))
      .finally(() => setChargement(false))
  }, [])

  // On recharge le planning : il a pu être corrigé entre-temps
  async function relancer() {
    setChargement(true)
    setErreur('')
    try {
      const nouvelle = verifier(await chargerPlanning())
      setHistorique([verification, ...historique].slice(0, 5)) // on garde les 5 dernières mesures
      setVerification(nouvelle)
    } catch (err) {
      setErreur(err.message)
    } finally {
      setChargement(false)
    }
  }

  if (!verification) {
    return erreur ? <Alert type="error">{erreur}</Alert> : <p className="text-slate-500">Chargement...</p>
  }

  const { epreuves, conflits, dureeMs, heure } = verification
  const affiches = filtre === 'tous' ? conflits : conflits.filter((c) => c.type === filtre)
  const nombre = (type) => conflits.filter((c) => c.type === type).length

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-univ">
            {conflits.length === 0 ? 'Aucun conflit' : `${conflits.length} conflit(s) à corriger`}
          </h1>
          <p className="text-sm text-slate-500">
            {epreuves.length} épreuves vérifiées à {heure} · durée de la vérification : {dureeMs} ms
          </p>
        </div>
        <Button onClick={relancer} disabled={chargement}>
          {chargement ? 'Vérification...' : 'Relancer la vérification'}
        </Button>
      </div>

      {erreur && <Alert type="error">{erreur}</Alert>}

      {epreuves.length === 0 && <Alert type="info">Aucune épreuve planifiée à vérifier.</Alert>}

      {epreuves.length > 0 && conflits.length === 0 && (
        <Alert type="success">Le planning respecte toutes les règles. Il peut être envoyé en validation.</Alert>
      )}

      {/* Compteurs par type */}
      <div className="grid gap-4 sm:grid-cols-3">
        {Object.entries(TYPES).map(([type, t]) => (
          <div key={type} className="rounded-xl bg-white border border-slate-200 p-5">
            <p className="text-sm text-slate-500">Conflits {t.libelle.toLowerCase()}</p>
            <p className={`mt-1 text-3xl font-bold ${nombre(type) > 0 ? 'text-red-600' : 'text-slate-800'}`}>
              {nombre(type)}
            </p>
          </div>
        ))}
      </div>

      {/* Filtres */}
      <div className="flex flex-wrap gap-2">
        {['tous', ...Object.keys(TYPES)].map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFiltre(f)}
            aria-pressed={filtre === f}
            className={`rounded-full px-4 py-1.5 text-sm border ${
              filtre === f ? 'bg-univ text-white border-univ' : 'bg-white text-slate-600 border-slate-300'
            }`}
          >
            {f === 'tous' ? 'Tous' : TYPES[f].libelle}
          </button>
        ))}
      </div>

      {/* Liste des conflits */}
      <ul className="space-y-3">
        {affiches.map((c, i) => (
          <li key={i} className="rounded-xl bg-white border border-slate-200 border-l-4 border-l-red-500 p-4">
            <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${TYPES[c.type].style}`}>
              {TYPES[c.type].libelle}
            </span>
            <p className="mt-2 text-slate-800">{c.message}</p>
            <p className="mt-1 text-xs text-slate-500">
              Épreuves concernées :{' '}
              {c.epreuves.map((id) => epreuves.find((e) => e.id === id)?.module).join(', ')}
            </p>
          </li>
        ))}
      </ul>

      {/* Suivi du temps de vérification (indicateur demandé par le sujet) */}
      {historique.length > 0 && (
        <div className="rounded-xl bg-white border border-slate-200 p-4">
          <h2 className="font-semibold text-slate-800">Mesures précédentes</h2>
          <ul className="mt-2 text-sm text-slate-600 space-y-1">
            {historique.map((h, i) => (
              <li key={i}>
                {h.heure} : {h.conflits.length} conflit(s) en {h.dureeMs} ms
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
