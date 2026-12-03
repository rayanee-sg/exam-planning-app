import { useEffect, useState } from 'react'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import Alert from '../../components/ui/Alert'
import Table from '../../components/ui/Table'
import { useAuth } from '../../context/AuthContext'
import { creerService } from '../../services/crudService'
import {
  capacites,
  departements,
  epreuves as epreuvesTest,
  sessions as sessionsTest,
} from '../../services/mockData'
import { detecterConflits } from '../../utils/conflits'
import { dateFr } from '../../utils/documents'

const epreuveService = creerService('/epreuves', epreuvesTest)

const STATUTS = {
  en_validation: { libelle: 'En attente de validation', style: 'bg-amber-100 text-amber-800' },
  valide: { libelle: 'Validé par le département', style: 'bg-green-100 text-green-800' },
  refuse: { libelle: 'Modifications demandées', style: 'bg-red-100 text-red-700' },
}

const COLONNES = [
  { key: 'dateFr', label: 'Date' },
  { key: 'creneau', label: 'Créneau' },
  { key: 'module', label: 'Module' },
  { key: 'promo', label: 'Promotion' },
  { key: 'salles', label: 'Salles' },
  { key: 'surveillants', label: 'Surveillants' },
]

export default function MonDepartement() {
  const { user } = useAuth()
  // Erreur volontaire pour tester l'échec du job ESLint dans la Pull Request (à supprimer ensuite)
  const demoErreurCi = true

  const [epreuves, setEpreuves] = useState([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')

  const [deptId, setDeptId] = useState(String(departements[0]?.id || 1))
  const [statut, setStatut] = useState('en_validation')
  const [message, setMessage] = useState(null)
  const [modalRefus, setModalRefus] = useState(false)
  const [motif, setMotif] = useState('')
  const [erreurMotif, setErreurMotif] = useState('')
  const [historique, setHistorique] = useState([
    { id: 1, action: 'Planning transmis pour validation', auteur: 'Service Planification', date: 'Aujourd’hui, 09:30' },
  ])

  useEffect(() => {
    epreuveService
      .lister()
      .then(setEpreuves)
      .catch((err) => setErreur(err.message))
      .finally(() => setChargement(false))
  }, [])

  const session = sessionsTest[0]
  const regles = { intervalleMinJours: session?.intervalle_min_jours ?? 2 }
  const conflits = detecterConflits(epreuves, capacites, regles)
  const deptCourant = departements.find((d) => String(d.id) === deptId)
  const infoStatut = STATUTS[statut]

  function validerPlanning() {
    setStatut('valide')
    setMessage({
      type: 'success',
      texte: `Le planning du département ${deptCourant?.nom || ''} a été validé.`,
    })
    setHistorique([
      {
        id: Date.now(),
        action: `Planning validé (${deptCourant?.nom || 'Département'})`,
        auteur: user?.nom || 'Responsable de département',
        date: new Date().toLocaleTimeString('fr-FR'),
      },
      ...historique,
    ])
  }

  function envoyerDemandeModification(e) {
    e.preventDefault()
    if (!motif.trim()) {
      setErreurMotif('Indiquez la modification attendue.')
      return
    }
    setStatut('refuse')
    setMessage({
      type: 'info',
      texte: 'Demande de modification envoyée au service planification.',
    })
    setHistorique([
      {
        id: Date.now(),
        action: `Modifications demandées : « ${motif.trim()} »`,
        auteur: user?.nom || 'Responsable de département',
        date: new Date().toLocaleTimeString('fr-FR'),
      },
      ...historique,
    ])
    setMotif('')
    setErreurMotif('')
    setModalRefus(false)
  }

  const lignes = epreuves.map((ep) => ({
    id: ep.id,
    dateFr: dateFr(ep.date),
    creneau: `${ep.debut} – ${ep.fin}`,
    module: ep.module,
    promo: ep.promo,
    salles: ep.salles.map((s) => `${s.salle} (${s.groupes.join(', ')})`).join(' ; '),
    surveillants: [...new Set(ep.salles.flatMap((s) => s.surveillants))].join(', '),
  }))

  if (erreur) return <Alert type="error">{erreur}</Alert>

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-univ">Validation département</h1>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${infoStatut.style}`}>
              {infoStatut.libelle}
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            {session?.nom} · Département {deptCourant?.nom}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              setErreurMotif('')
              setModalRefus(true)
            }}
          >
            Demander une modification
          </Button>
          <Button onClick={validerPlanning} disabled={chargement || conflits.length > 0}>
            Valider le planning
          </Button>
        </div>
      </div>

      {/* Sélecteur de département */}
      <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-wrap items-end gap-4">
        <div>
          <label htmlFor="dept-select" className="block text-xs font-medium text-slate-600 mb-1">
            Département
          </label>
          <select
            id="dept-select"
            value={deptId}
            onChange={(e) => setDeptId(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-univ"
          >
            {departements.map((d) => (
              <option key={d.id} value={String(d.id)}>{d.nom}</option>
            ))}
          </select>
        </div>
      </div>

      {message && <Alert type={message.type}>{message.texte}</Alert>}

      {!chargement && conflits.length > 0 && (
        <Alert type="error">
          {conflits.length} conflit(s) détecté(s) : le planning ne peut pas être validé tant qu&apos;ils ne sont pas corrigés.
        </Alert>
      )}

      {!chargement && conflits.length === 0 && (
        <Alert type="success">Aucun conflit détecté : le planning est prêt pour validation.</Alert>
      )}

      {/* Cartes récapitulatives */}
      {!chargement && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-white border border-slate-200 p-5">
            <p className="text-sm text-slate-500">Épreuves planifiées</p>
            <p className="mt-1 text-3xl font-bold text-univ">{epreuves.length}</p>
          </div>
          <div className="rounded-xl bg-white border border-slate-200 p-5">
            <p className="text-sm text-slate-500">Conflits bloquants</p>
            <p className={`mt-1 text-3xl font-bold ${conflits.length > 0 ? 'text-red-600' : 'text-green-600'}`}>
              {conflits.length}
            </p>
          </div>
          <div className="rounded-xl bg-white border border-slate-200 p-5">
            <p className="text-sm text-slate-500">Responsable</p>
            <p className="mt-1 text-lg font-bold text-slate-800">{user?.nom}</p>
          </div>
        </div>
      )}

      {chargement ? (
        <p className="text-slate-500">Chargement...</p>
      ) : (
        <Table columns={COLONNES} rows={lignes} />
      )}

      {/* Historique des décisions */}
      <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-3">
        <h2 className="text-sm font-semibold text-univ uppercase tracking-wider">
          Suivi de validation
        </h2>
        <ul className="divide-y divide-slate-100 text-sm">
          {historique.map((h) => (
            <li key={h.id} className="py-2 flex flex-wrap justify-between gap-2">
              <span className="text-slate-700">
                {h.action} <span className="text-slate-400">· {h.auteur}</span>
              </span>
              <span className="text-xs text-slate-400">{h.date}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Modal demande de modification */}
      <Modal
        open={modalRefus}
        onClose={() => setModalRefus(false)}
        title="Demander une modification"
      >
        <form onSubmit={envoyerDemandeModification} className="space-y-4" noValidate>
          <div>
            <label htmlFor="motif-refus" className="block text-sm font-medium text-slate-700 mb-1">
              Remarque pour le service planification
            </label>
            <textarea
              id="motif-refus"
              rows={3}
              value={motif}
              onChange={(e) => setMotif(e.target.value)}
              placeholder="Ex : Décaler l'épreuve de Bases de données pour libérer la salle A26..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-univ"
            />
            {erreurMotif && <p className="mt-1 text-sm text-red-600">{erreurMotif}</p>}
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalRefus(false)}>
              Annuler
            </Button>
            <Button type="submit">Envoyer la remarque</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
