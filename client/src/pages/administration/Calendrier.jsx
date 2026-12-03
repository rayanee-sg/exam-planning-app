import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import Alert from '../../components/ui/Alert'
import { creerService } from '../../services/crudService'
import { capacites, epreuves as epreuvesTest, sessions as sessionsTest } from '../../services/mockData'
import { detecterConflits } from '../../utils/conflits'
import {
  ajouterJours,
  creneauxUniques,
  dateFr,
  debutSemaineSamedi,
  filtrerEpreuves,
  joursDeLaSemaine,
  semainesAvecEpreuves,
} from '../../utils/calendrier'

const epreuveService = creerService('/epreuves', epreuvesTest)

export default function Calendrier() {
  const [epreuves, setEpreuves] = useState([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')

  const [vue, setVue] = useState('grille') // 'grille' | 'liste'
  const [promo, setPromo] = useState('toutes')
  const [salle, setSalle] = useState('toutes')
  const [surveillant, setSurveillant] = useState('tous')
  const [semaineDebut, setSemaineDebut] = useState('')
  const [epreuveSelectionnee, setEpreuveSelectionnee] = useState(null)

  useEffect(() => {
    epreuveService
      .lister()
      .then((liste) => {
        setEpreuves(liste)
        const premieres = semainesAvecEpreuves(liste)
        if (premieres.length > 0) {
          setSemaineDebut(premieres[0])
        } else if (sessionsTest[0]?.date_debut) {
          setSemaineDebut(debutSemaineSamedi(sessionsTest[0].date_debut))
        }
      })
      .catch((err) => setErreur(err.message))
      .finally(() => setChargement(false))
  }, [])

  const session = sessionsTest[0]
  const regles = { intervalleMinJours: session?.intervalle_min_jours ?? 2 }
  const conflits = detecterConflits(epreuves, capacites, regles)
  const conflitsParEpreuve = (id) => conflits.filter((c) => c.epreuves.includes(id))

  // Options des filtres
  const promos = [...new Set(epreuves.map((ep) => ep.promo))].sort()
  const salles = [...new Set(epreuves.flatMap((ep) => ep.salles.map((s) => s.salle)))].sort()
  const surveillants = [...new Set(epreuves.flatMap((ep) => ep.salles.flatMap((s) => s.surveillants)))].sort()

  const epreuvesFiltrees = filtrerEpreuves(epreuves, { promo, salle, surveillant })
  const creneaux = creneauxUniques(epreuvesFiltrees, session?.creneaux)
  const semainesActives = semainesAvecEpreuves(epreuvesFiltrees)

  // Si une épreuve filtrée tombe un vendredi (jour 6 depuis samedi), on affiche 7 jours
  const contientVendredi =
    semaineDebut &&
    epreuvesFiltrees.some((ep) => ep.date === ajouterJours(semaineDebut, 6))
  const jours = semaineDebut ? joursDeLaSemaine(semaineDebut, contientVendredi ? 7 : 6) : []

  // Groupement chronologique pour la vue liste
  const parDate = [...epreuvesFiltrees]
    .sort((a, b) => `${a.date} ${a.debut}`.localeCompare(`${b.date} ${b.debut}`))
    .reduce((acc, ep) => {
      if (!acc[ep.date]) acc[ep.date] = []
      acc[ep.date].push(ep)
      return acc
    }, {})

  function reinitialiserFiltres() {
    setPromo('toutes')
    setSalle('toutes')
    setSurveillant('tous')
  }

  const filtresActifs = promo !== 'toutes' || salle !== 'toutes' || surveillant !== 'tous'

  if (erreur) return <Alert type="error">{erreur}</Alert>

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-univ">Calendrier des examens</h1>
          <p className="text-sm text-slate-500">
            {session ? `${session.nom} · ` : ''}
            {epreuvesFiltrees.length} épreuve(s) affichée(s)
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setVue('grille')}
              aria-pressed={vue === 'grille'}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                vue === 'grille' ? 'bg-univ text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Grille semaine
            </button>
            <button
              type="button"
              onClick={() => setVue('liste')}
              aria-pressed={vue === 'liste'}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                vue === 'liste' ? 'bg-univ text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Liste chronologique
            </button>
          </div>
          <Link to="/epreuves">
            <Button variant="secondary">Gérer les épreuves</Button>
          </Link>
        </div>
      </div>

      {/* Filtres */}
      <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-wrap gap-4 items-end">
        <div>
          <label htmlFor="cal-promo" className="block text-xs font-medium text-slate-600 mb-1">
            Promotion
          </label>
          <select
            id="cal-promo"
            value={promo}
            onChange={(e) => setPromo(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-univ"
          >
            <option value="toutes">Toutes</option>
            {promos.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="cal-salle" className="block text-xs font-medium text-slate-600 mb-1">
            Salle
          </label>
          <select
            id="cal-salle"
            value={salle}
            onChange={(e) => setSalle(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-univ"
          >
            <option value="toutes">Toutes</option>
            {salles.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="cal-surv" className="block text-xs font-medium text-slate-600 mb-1">
            Surveillant
          </label>
          <select
            id="cal-surv"
            value={surveillant}
            onChange={(e) => setSurveillant(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-univ"
          >
            <option value="tous">Tous</option>
            {surveillants.map((sv) => (
              <option key={sv} value={sv}>{sv}</option>
            ))}
          </select>
        </div>

        {filtresActifs && (
          <Button variant="secondary" onClick={reinitialiserFiltres}>
            Réinitialiser
          </Button>
        )}
      </div>

      {chargement ? (
        <p className="text-slate-500">Chargement...</p>
      ) : epreuvesFiltrees.length === 0 ? (
        <Alert type="info">Aucune épreuve ne correspond aux filtres sélectionnés.</Alert>
      ) : vue === 'grille' ? (
        <div className="space-y-4">
          {/* Navigation de semaine + accès rapide aux semaines avec épreuves */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Button variant="secondary" onClick={() => setSemaineDebut(ajouterJours(semaineDebut, -7))}>
                &larr; Semaine préc.
              </Button>
              <span className="text-sm font-semibold text-slate-700 px-2">
                {jours.length > 0 && `${dateFr(jours[0].date)} – ${dateFr(jours[jours.length - 1].date)}`}
              </span>
              <Button variant="secondary" onClick={() => setSemaineDebut(ajouterJours(semaineDebut, 7))}>
                Semaine suiv. &rarr;
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-slate-500 mr-1">Semaines planifiées :</span>
              {semainesActives.map((sem, idx) => (
                <button
                  key={sem}
                  type="button"
                  onClick={() => setSemaineDebut(sem)}
                  className={`rounded-full px-3 py-1 text-xs font-medium border ${
                    semaineDebut === sem
                      ? 'bg-univ text-white border-univ'
                      : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  S{idx + 1} ({sem.slice(8, 10)}/{sem.slice(5, 7)})
                </button>
              ))}
            </div>
          </div>

          {/* Tableau agenda : créneaux en lignes, jours en colonnes */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full min-w-[780px] text-sm border-collapse">
              <thead>
                <tr className="bg-univ-light text-univ">
                  <th className="w-32 px-3 py-3 text-left font-semibold border-b border-r border-slate-200">
                    Créneau
                  </th>
                  {jours.map((j) => (
                    <th
                      key={j.date}
                      className="px-3 py-3 text-left font-semibold border-b border-r last:border-r-0 border-slate-200"
                    >
                      {j.libelle}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {creneaux.map((creneau) => {
                  const [debut, fin] = creneau.split('-')
                  return (
                    <tr key={creneau} className="border-b last:border-b-0 border-slate-200 align-top">
                      <td className="px-3 py-4 font-semibold text-slate-700 bg-slate-50 border-r border-slate-200 whitespace-nowrap">
                        {debut} – {fin}
                      </td>
                      {jours.map((j) => {
                        const cellules = epreuvesFiltrees.filter(
                          (ep) => ep.date === j.date && `${ep.debut}-${ep.fin}` === creneau
                        )
                        return (
                          <td
                            key={j.date}
                            className="p-2 border-r last:border-r-0 border-slate-100 min-w-[130px]"
                          >
                            <div className="space-y-2">
                              {cellules.map((ep) => {
                                const enConflit = conflitsParEpreuve(ep.id).length > 0
                                return (
                                  <button
                                    key={ep.id}
                                    type="button"
                                    onClick={() => setEpreuveSelectionnee(ep)}
                                    className={`w-full text-left rounded-lg border p-2.5 transition hover:shadow-sm ${
                                      enConflit
                                        ? 'border-red-300 bg-red-50'
                                        : 'border-blue-200 bg-univ-light'
                                    }`}
                                  >
                                    <div className="flex items-start justify-between gap-1">
                                      <p className="font-semibold text-slate-800 text-xs leading-tight">
                                        {ep.module}
                                      </p>
                                      {enConflit && (
                                        <span className="shrink-0 rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                          Conflit
                                        </span>
                                      )}
                                    </div>
                                    <p className="mt-1 text-[11px] font-medium text-univ">{ep.promo}</p>
                                    <p className="mt-0.5 text-[11px] text-slate-600">
                                      Salles : {ep.salles.map((s) => s.salle).join(', ')}
                                    </p>
                                  </button>
                                )
                              })}
                            </div>
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Vue liste chronologique par date */
        <div className="space-y-4">
          {Object.entries(parDate).map(([date, liste]) => (
            <div key={date} className="rounded-xl bg-white border border-slate-200 overflow-hidden">
              <div className="bg-univ-light px-4 py-2.5 font-semibold text-univ text-sm">
                {dateFr(date)}
              </div>
              <ul className="divide-y divide-slate-100">
                {liste.map((ep) => {
                  const nbConflits = conflitsParEpreuve(ep.id).length
                  return (
                    <li
                      key={ep.id}
                      className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-slate-500">
                            {ep.debut} – {ep.fin}
                          </span>
                          <span className="font-semibold text-slate-800">{ep.module}</span>
                          <span className="rounded-full bg-univ-light px-2 py-0.5 text-xs font-medium text-univ">
                            {ep.promo}
                          </span>
                          {nbConflits > 0 && (
                            <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
                              {nbConflits} conflit(s)
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-slate-600">
                          {ep.salles
                            .map((s) => `${s.salle} (${s.groupes.join(', ')}) : ${s.surveillants.join(', ')}`)
                            .join(' · ')}
                        </p>
                      </div>
                      <Button variant="secondary" onClick={() => setEpreuveSelectionnee(ep)}>
                        Détails
                      </Button>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>
      )}

      {/* Modal de détail d'une épreuve */}
      <Modal
        open={Boolean(epreuveSelectionnee)}
        onClose={() => setEpreuveSelectionnee(null)}
        title={epreuveSelectionnee ? `${epreuveSelectionnee.module} (${epreuveSelectionnee.promo})` : ''}
      >
        {epreuveSelectionnee && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap gap-4 text-slate-600">
              <span>
                <strong>Date :</strong> {dateFr(epreuveSelectionnee.date)}
              </span>
              <span>
                <strong>Horaire :</strong> {epreuveSelectionnee.debut} – {epreuveSelectionnee.fin}
              </span>
            </div>

            {conflitsParEpreuve(epreuveSelectionnee.id).length > 0 && (
              <Alert type="error">
                <ul className="list-disc pl-4 space-y-1">
                  {conflitsParEpreuve(epreuveSelectionnee.id).map((c, idx) => (
                    <li key={idx}>{c.message}</li>
                  ))}
                </ul>
              </Alert>
            )}

            <div className="space-y-2">
              <h3 className="font-semibold text-slate-800">Affectation des salles</h3>
              {epreuveSelectionnee.salles.map((s, idx) => (
                <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="font-semibold text-univ">
                    Salle {s.salle} · {s.effectif} étudiants
                  </p>
                  <p className="text-xs text-slate-600 mt-1">
                    <strong>Groupes :</strong> {s.groupes.join(', ')}
                  </p>
                  <p className="text-xs text-slate-600">
                    <strong>Surveillants :</strong> {s.surveillants.join(', ')}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Link to="/epreuves">
                <Button variant="secondary">Modifier dans Épreuves</Button>
              </Link>
              <Button onClick={() => setEpreuveSelectionnee(null)}>Fermer</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
