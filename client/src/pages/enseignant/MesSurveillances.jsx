import { useEffect, useState } from 'react'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Modal from '../../components/ui/Modal'
import Alert from '../../components/ui/Alert'
import logo from '../../assets/logo-univ.png'
import { useAuth } from '../../context/AuthContext'
import { creerService } from '../../services/crudService'
import { epreuves as epreuvesTest, sessions as sessionsTest } from '../../services/mockData'
import { enMinutes, seChevauchent } from '../../utils/conflits'
import { convocationsSurveillant, dateFr, telechargerCsv } from '../../utils/documents'

const epreuveService = creerService('/epreuves', epreuvesTest)

const INDISPO_INIT = [
  { id: 1, date: '2027-01-19', creneau: 'Toute la journée', motif: 'Soutenance de mémoire' },
]
const indispoService = creerService('/indisponibilites', INDISPO_INIT)

const CRENEAUX_INDISPO = ['Toute la journée', '08:30-10:00', '12:30-14:00', '14:30-16:00']

function formaterDuree(minutes) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, '0')}`
}

function indispoEnConflit(indispo, surveillances) {
  if (indispo.creneau === 'Toute la journée') {
    return surveillances.some((s) => s.date === indispo.date)
  }
  const [debut, fin] = indispo.creneau.split('-')
  return surveillances.some((s) => seChevauchent({ date: indispo.date, debut, fin }, s))
}

export default function MesSurveillances() {
  const { user } = useAuth()
  const [epreuves, setEpreuves] = useState([])
  const [indispos, setIndispos] = useState([])
  const [chargement, setChargement] = useState(true)
  const [message, setMessage] = useState(null)

  const [surveillant, setSurveillant] = useState('')
  const [modalOuverte, setModalOuverte] = useState(false)
  const [form, setForm] = useState({ date: '', creneau: 'Toute la journée', motif: '' })
  const [erreurs, setErreurs] = useState({})

  useEffect(() => {
    Promise.all([epreuveService.lister(), indispoService.lister()])
      .then(([listeEpreuves, listeIndispos]) => {
        setEpreuves(listeEpreuves)
        setIndispos(listeIndispos)
        const tous = [...new Set(listeEpreuves.flatMap((ep) => ep.salles.flatMap((s) => s.surveillants)))].sort()
        const correspond = tous.find((nom) => nom === user?.nom)
        setSurveillant(correspond || tous[0] || '')
      })
      .catch((err) => setMessage({ type: 'error', texte: err.message }))
      .finally(() => setChargement(false))
  }, [user?.nom])

  const session = sessionsTest[0]
  const surveillantsDispo = [
    ...new Set(epreuves.flatMap((ep) => ep.salles.flatMap((s) => s.surveillants))),
  ].sort()
  const mesSurveillances = convocationsSurveillant(epreuves, surveillant)
  const prochaine = mesSurveillances[0]
  const totalMinutes = mesSurveillances.reduce(
    (somme, s) => somme + Math.max(0, enMinutes(s.fin) - enMinutes(s.debut)),
    0
  )
  const indisposConflit = indispos.filter((ind) => indispoEnConflit(ind, mesSurveillances))

  function ouvrirAjoutIndispo() {
    setForm({ date: session?.date_debut || '', creneau: 'Toute la journée', motif: '' })
    setErreurs({})
    setModalOuverte(true)
  }

  async function ajouterIndispo(e) {
    e.preventDefault()
    const err = {}
    if (!form.date) err.date = 'La date est obligatoire.'
    if (!form.motif.trim()) err.motif = 'Le motif est obligatoire.'
    setErreurs(err)
    if (Object.keys(err).length > 0) return

    try {
      const creee = await indispoService.creer({
        date: form.date,
        creneau: form.creneau,
        motif: form.motif.trim(),
      })
      setIndispos([...indispos, creee])
      setMessage({ type: 'success', texte: 'Indisponibilité enregistrée.' })
      setModalOuverte(false)
    } catch (error) {
      setMessage({ type: 'error', texte: error.message })
    }
  }

  async function supprimerIndispo(id) {
    try {
      await indispoService.supprimer(id)
      setIndispos(indispos.filter((i) => i.id !== id))
      setMessage({ type: 'success', texte: 'Indisponibilité supprimée.' })
    } catch (error) {
      setMessage({ type: 'error', texte: error.message })
    }
  }

  function exporterCsv() {
    telechargerCsv(
      `mes-surveillances-${surveillant}.csv`,
      ['Date', 'Début', 'Fin', 'Module', 'Promotion', 'Salle', 'Effectif'],
      mesSurveillances.map((s) => [
        dateFr(s.date),
        s.debut,
        s.fin,
        s.module,
        s.promo,
        s.salle,
        s.effectif,
      ])
    )
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-univ">Mes surveillances</h1>
          <p className="text-sm text-slate-500">
            Planning de surveillance et déclaration des indisponibilités · {user?.nom}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={exporterCsv} disabled={chargement || mesSurveillances.length === 0}>
            Exporter Excel (.csv)
          </Button>
          <Button variant="secondary" onClick={() => window.print()} disabled={chargement || mesSurveillances.length === 0}>
            Télécharger PDF / Imprimer
          </Button>
          <Button onClick={ouvrirAjoutIndispo}>+ Déclarer une indisponibilité</Button>
        </div>
      </div>

      {message && <Alert type={message.type}>{message.texte}</Alert>}

      {indisposConflit.length > 0 && (
        <Alert type="error">
          {indisposConflit.length} indisponibilité(s) déclarée(s) chevauchent une de vos surveillances planifiées.
        </Alert>
      )}

      {/* Sélecteur surveillant (utile en mode démo si le compte connecté n'apparaît pas dans mockData) */}
      {!chargement && surveillantsDispo.length > 0 && !surveillantsDispo.includes(user?.nom) && (
        <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-wrap items-end gap-4 print:hidden">
          <div>
            <label htmlFor="ens-select" className="block text-xs font-medium text-slate-600 mb-1">
              Aperçu enseignant (mode démo)
            </label>
            <select
              id="ens-select"
              value={surveillant}
              onChange={(e) => setSurveillant(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-univ"
            >
              {surveillantsDispo.map((nom) => (
                <option key={nom} value={nom}>{nom}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Cartes récapitulatives */}
      {!chargement && (
        <div className="grid gap-4 sm:grid-cols-3 print:hidden">
          <div className="rounded-xl bg-white border border-slate-200 p-5">
            <p className="text-sm text-slate-500">Séances affectées</p>
            <p className="mt-1 text-3xl font-bold text-univ">{mesSurveillances.length}</p>
            <p className="text-xs text-slate-500">Volume total : {formaterDuree(totalMinutes)}</p>
          </div>
          <div className="rounded-xl bg-white border border-slate-200 p-5">
            <p className="text-sm text-slate-500">Prochaine surveillance</p>
            <p className="mt-1 text-lg font-bold text-slate-800">
              {prochaine ? prochaine.module : 'Aucune'}
            </p>
            {prochaine && (
              <p className="text-xs text-slate-500">
                {dateFr(prochaine.date)} à {prochaine.debut} · Salle {prochaine.salle}
              </p>
            )}
          </div>
          <div className="rounded-xl bg-white border border-slate-200 p-5">
            <p className="text-sm text-slate-500">Indisponibilités déclarées</p>
            <p className="mt-1 text-3xl font-bold text-slate-800">{indispos.length}</p>
          </div>
        </div>
      )}

      {chargement ? (
        <p className="text-slate-500">Chargement...</p>
      ) : (
        <>
          {/* Convocation imprimable des surveillances */}
          <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-sm print:border-0 print:shadow-none print:p-0">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <div className="flex items-center gap-3">
                <img src={logo} alt="Université de Béjaïa" className="h-12 w-12 object-contain" />
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
                    Université de Béjaïa · Ordre de surveillance
                  </p>
                  <h2 className="text-xl font-bold text-univ">{surveillant}</h2>
                </div>
              </div>
              <div className="text-right text-xs text-slate-600">
                <p className="font-semibold text-slate-800">{session?.nom}</p>
                <p>{mesSurveillances.length} séance(s) · {formaterDuree(totalMinutes)}</p>
              </div>
            </div>

            {mesSurveillances.length === 0 ? (
              <Alert type="info">Aucune surveillance affectée pour le moment.</Alert>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm border border-slate-200">
                  <thead className="bg-univ-light text-left text-univ">
                    <tr>
                      <th className="px-4 py-2.5 border-b">Date</th>
                      <th className="px-4 py-2.5 border-b">Horaire</th>
                      <th className="px-4 py-2.5 border-b">Module</th>
                      <th className="px-4 py-2.5 border-b">Promotion</th>
                      <th className="px-4 py-2.5 border-b">Salle</th>
                      <th className="px-4 py-2.5 border-b">Effectif</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mesSurveillances.map((s, idx) => (
                      <tr key={`${s.epreuveId}-${s.salle}-${idx}`} className="border-b last:border-b-0">
                        <td className="px-4 py-2.5">{dateFr(s.date)}</td>
                        <td className="px-4 py-2.5">{s.debut} – {s.fin}</td>
                        <td className="px-4 py-2.5 font-semibold text-slate-800">{s.module}</td>
                        <td className="px-4 py-2.5">{s.promo}</td>
                        <td className="px-4 py-2.5 font-bold text-univ">{s.salle}</td>
                        <td className="px-4 py-2.5">{s.effectif}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Section Indisponibilités */}
          <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4 print:hidden">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-univ">Mes indisponibilités déclarées</h2>
                <p className="text-xs text-slate-500">
                  Signalez vos contraintes avant la validation du planning.
                </p>
              </div>
              <Button variant="secondary" onClick={ouvrirAjoutIndispo}>
                + Ajouter
              </Button>
            </div>

            {indispos.length === 0 ? (
              <p className="text-sm text-slate-500">Aucune indisponibilité déclarée.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {indispos.map((ind) => {
                  const conflit = indispoEnConflit(ind, mesSurveillances)
                  return (
                    <li key={ind.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-800">{dateFr(ind.date)}</span>
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-700">
                            {ind.creneau}
                          </span>
                          {conflit && (
                            <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                              Conflit avec surveillance
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-1">{ind.motif}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => supprimerIndispo(ind.id)}
                        className="text-sm text-red-600 hover:underline"
                      >
                        Supprimer
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </>
      )}

      {/* Modal déclaration d'indisponibilité */}
      <Modal
        open={modalOuverte}
        onClose={() => setModalOuverte(false)}
        title="Déclarer une indisponibilité"
      >
        <form onSubmit={ajouterIndispo} className="space-y-4" noValidate>
          <Input
            label="Date"
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            error={erreurs.date}
          />

          <div>
            <label htmlFor="indispo-creneau" className="block text-sm font-medium text-slate-700 mb-1">
              Créneau
            </label>
            <select
              id="indispo-creneau"
              value={form.creneau}
              onChange={(e) => setForm({ ...form, creneau: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-univ"
            >
              {CRENEAUX_INDISPO.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <Input
            label="Motif"
            value={form.motif}
            onChange={(e) => setForm({ ...form, motif: e.target.value })}
            error={erreurs.motif}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOuverte(false)}>
              Annuler
            </Button>
            <Button type="submit">Enregistrer</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
