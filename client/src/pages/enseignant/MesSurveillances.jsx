import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../components/ui/Button'
import Alert from '../../components/ui/Alert'
import logo from '../../assets/logo-univ.png'
import { useAuth } from '../../context/AuthContext'
import { chargerMesSurveillances } from '../../services/surveillanceService'
import { enMinutes, seChevauchent } from '../../utils/conflits'
import { convocationsSurveillant, dateFr, telechargerCsv } from '../../utils/documents'

function formaterDuree(minutes) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, '0')}`
}

export default function MesSurveillances() {
  const { user } = useAuth()
  const [epreuves, setEpreuves] = useState([])
  const [session, setSession] = useState(null)
  const [indispos, setIndispos] = useState([])
  const [chargement, setChargement] = useState(true)
  const [message, setMessage] = useState(null)

  const [surveillant, setSurveillant] = useState('')
  useEffect(() => {
    chargerMesSurveillances(user?.nom)
      .then((donnees) => {
        setEpreuves(donnees.epreuves)
        setIndispos(donnees.indispos)
        setSession(donnees.session)
        if (donnees.personnel) {
          setSurveillant(user?.nom || '')
          return
        }
        const tous = [...new Set(donnees.epreuves.flatMap((ep) => ep.salles.flatMap((s) => s.surveillants)))].sort()
        const correspond = tous.find((nom) => nom === user?.nom)
        setSurveillant(correspond || tous[0] || '')
      })
      .catch((err) => setMessage({ type: 'error', texte: err.message }))
      .finally(() => setChargement(false))
  }, [user?.nom])

  const surveillantsDispo = [
    ...new Set(epreuves.flatMap((ep) => ep.salles.flatMap((s) => s.surveillants))),
  ].sort()
  const mesSurveillances = convocationsSurveillant(epreuves, surveillant)
  const prochaine = mesSurveillances[0]
  const totalMinutes = mesSurveillances.reduce(
    (somme, s) => somme + Math.max(0, enMinutes(s.fin) - enMinutes(s.debut)),
    0
  )
  const indisposConflit = indispos.filter((ind) => mesSurveillances.some((s) => seChevauchent(ind, s)))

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
            Planning de surveillance · {user?.nom}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={exporterCsv} disabled={chargement || mesSurveillances.length === 0}>
            Exporter Excel (.csv)
          </Button>
          <Button variant="secondary" onClick={() => window.print()} disabled={chargement || mesSurveillances.length === 0}>
            Télécharger PDF / Imprimer
          </Button>
          <Link
            to="/mes-indisponibilites"
            className="rounded-lg bg-univ px-4 py-2 text-sm font-medium text-white transition hover:bg-univ-dark"
          >
            Gérer mes indisponibilités
          </Link>
        </div>
      </div>

      {message && <Alert type={message.type}>{message.texte}</Alert>}

      {indisposConflit.length > 0 && (
        <Alert type="error">
          {indisposConflit.length} indisponibilité(s) déclarée(s) chevauchent une de vos surveillances planifiées :{' '}
          {indisposConflit.map((ind) => `${dateFr(ind.date)} (${ind.debut} – ${ind.fin})`).join(', ')}.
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
        </>
      )}
    </div>
  )
}
