import { useEffect, useState } from 'react'
import Button from '../../components/ui/Button'
import Alert from '../../components/ui/Alert'
import logo from '../../assets/logo-univ.png'
import { creerService } from '../../services/crudService'
import { capacites, epreuves as epreuvesTest, sessions as sessionsTest } from '../../services/mockData'
import {
  convocationsGroupe,
  convocationsSurveillant,
  dateFr,
  genererPlaces,
  telechargerCsv,
} from '../../utils/documents'

const epreuveService = creerService('/epreuves', epreuvesTest)

const ONGLETS = [
  { id: 'etudiant', libelle: 'Convocations étudiants' },
  { id: 'surveillant', libelle: 'Convocations surveillants' },
  { id: 'emargement', libelle: "Listes d'émargement" },
  { id: 'placement', libelle: 'Plans de placement' },
]

const COULEURS_GROUPES = [
  'bg-blue-100 border-blue-400 text-blue-900',
  'bg-emerald-100 border-emerald-400 text-emerald-900',
  'bg-amber-100 border-amber-400 text-amber-900',
  'bg-purple-100 border-purple-400 text-purple-900',
]

export default function Documents() {
  const [epreuves, setEpreuves] = useState([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')

  const [onglet, setOnglet] = useState('etudiant')
  const [promo, setPromo] = useState('')
  const [groupe, setGroupe] = useState('')
  const [surveillant, setSurveillant] = useState('')
  const [epreuveId, setEpreuveId] = useState('')
  const [nomSalle, setNomSalle] = useState('')

  useEffect(() => {
    epreuveService
      .lister()
      .then((liste) => {
        setEpreuves(liste)
        if (liste.length > 0) {
          const premiere = liste[0]
          setPromo(premiere.promo)
          setGroupe(premiere.salles[0]?.groupes[0] || '')
          setSurveillant(premiere.salles[0]?.surveillants[0] || '')
          setEpreuveId(String(premiere.id))
          setNomSalle(premiere.salles[0]?.salle || '')
        }
      })
      .catch((err) => setErreur(err.message))
      .finally(() => setChargement(false))
  }, [])

  const session = sessionsTest[0]
  const promos = [...new Set(epreuves.map((ep) => ep.promo))].sort()
  const groupesDispo = [
    ...new Set(
      epreuves
        .filter((ep) => ep.promo === promo)
        .flatMap((ep) => ep.salles.flatMap((s) => s.groupes))
    ),
  ].sort()
  const surveillantsDispo = [
    ...new Set(epreuves.flatMap((ep) => ep.salles.flatMap((s) => s.surveillants))),
  ].sort()

  const epreuveActive = epreuves.find((ep) => String(ep.id) === epreuveId) || epreuves[0]
  const salleActive =
    epreuveActive?.salles.find((s) => s.salle === nomSalle) || epreuveActive?.salles[0]

  function changerPromo(nouvellePromo) {
    setPromo(nouvellePromo)
    const premiersGroupes = [
      ...new Set(
        epreuves
          .filter((ep) => ep.promo === nouvellePromo)
          .flatMap((ep) => ep.salles.flatMap((s) => s.groupes))
      ),
    ].sort()
    setGroupe(premiersGroupes[0] || '')
  }

  function changerEpreuve(id) {
    setEpreuveId(id)
    const ep = epreuves.find((x) => String(x.id) === id)
    setNomSalle(ep?.salles[0]?.salle || '')
  }

  const listeEtudiant = convocationsGroupe(epreuves, promo, groupe)
  const listeSurveillant = convocationsSurveillant(epreuves, surveillant)
  const placesSalle = genererPlaces(salleActive, capacites[salleActive?.salle])
  const placesOccupees = placesSalle.filter((p) => p.occupee)

  function exporterExcel() {
    if (onglet === 'etudiant') {
      telechargerCsv(
        `convocation-${promo}-${groupe}.csv`,
        ['Date', 'Début', 'Fin', 'Module', 'Promotion', 'Groupe', 'Salle'],
        listeEtudiant.map((l) => [dateFr(l.date), l.debut, l.fin, l.module, l.promo, groupe, l.salle])
      )
    } else if (onglet === 'surveillant') {
      telechargerCsv(
        `surveillances-${surveillant}.csv`,
        ['Surveillant', 'Date', 'Début', 'Fin', 'Module', 'Promotion', 'Salle', 'Effectif'],
        listeSurveillant.map((l) => [
          surveillant,
          dateFr(l.date),
          l.debut,
          l.fin,
          l.module,
          l.promo,
          l.salle,
          l.effectif,
        ])
      )
    } else if (onglet === 'emargement' && epreuveActive && salleActive) {
      telechargerCsv(
        `emargement-${epreuveActive.module}-${salleActive.salle}.csv`,
        ['N°', 'Place', 'Groupe', 'Nom et Prénom', 'Émargement', 'Observation'],
        placesOccupees.map((p) => [p.numero, p.code, `${epreuveActive.promo} - ${p.groupe}`, '', '', ''])
      )
    } else if (onglet === 'placement' && epreuveActive && salleActive) {
      telechargerCsv(
        `placement-${epreuveActive.module}-${salleActive.salle}.csv`,
        ['Place', 'Statut', 'Groupe'],
        placesSalle.map((p) => [
          p.code,
          p.occupee ? 'Occupée' : 'Libre',
          p.groupe ? `${epreuveActive.promo} - ${p.groupe}` : '—',
        ])
      )
    }
  }

  if (erreur) return <Alert type="error">{erreur}</Alert>

  return (
    <div className="space-y-6">
      {/* Barre d'actions (masquée lors de l'export PDF / impression) */}
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-univ">Documents &amp; exports</h1>
          <p className="text-sm text-slate-500">
            Convocations, listes d&apos;émargement et plans de placement (PDF / Excel)
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={exporterExcel} disabled={chargement}>
            Exporter Excel (.csv)
          </Button>
          <Button onClick={() => window.print()} disabled={chargement}>
            Exporter PDF / Imprimer
          </Button>
        </div>
      </div>

      {/* Onglets */}
      <div className="flex flex-wrap gap-2 print:hidden">
        {ONGLETS.map((o) => (
          <button
            key={o.id}
            type="button"
            onClick={() => setOnglet(o.id)}
            aria-pressed={onglet === o.id}
            className={`rounded-full px-4 py-1.5 text-sm font-medium border ${
              onglet === o.id
                ? 'bg-univ text-white border-univ'
                : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
            }`}
          >
            {o.libelle}
          </button>
        ))}
      </div>

      {/* Sélecteurs selon l'onglet */}
      {!chargement && (
        <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-wrap gap-4 print:hidden">
          {onglet === 'etudiant' && (
            <>
              <div>
                <label htmlFor="doc-promo" className="block text-xs font-medium text-slate-600 mb-1">
                  Promotion
                </label>
                <select
                  id="doc-promo"
                  value={promo}
                  onChange={(e) => changerPromo(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-univ"
                >
                  {promos.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="doc-groupe" className="block text-xs font-medium text-slate-600 mb-1">
                  Groupe
                </label>
                <select
                  id="doc-groupe"
                  value={groupe}
                  onChange={(e) => setGroupe(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-univ"
                >
                  {groupesDispo.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>
            </>
          )}

          {onglet === 'surveillant' && (
            <div>
              <label htmlFor="doc-surv" className="block text-xs font-medium text-slate-600 mb-1">
                Surveillant
              </label>
              <select
                id="doc-surv"
                value={surveillant}
                onChange={(e) => setSurveillant(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-univ"
              >
                {surveillantsDispo.map((sv) => (
                  <option key={sv} value={sv}>{sv}</option>
                ))}
              </select>
            </div>
          )}

          {(onglet === 'emargement' || onglet === 'placement') && (
            <>
              <div>
                <label htmlFor="doc-epreuve" className="block text-xs font-medium text-slate-600 mb-1">
                  Épreuve
                </label>
                <select
                  id="doc-epreuve"
                  value={epreuveId}
                  onChange={(e) => changerEpreuve(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-univ"
                >
                  {epreuves.map((ep) => (
                    <option key={ep.id} value={String(ep.id)}>
                      {ep.module} ({ep.promo} · {dateFr(ep.date)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="doc-salle" className="block text-xs font-medium text-slate-600 mb-1">
                  Salle
                </label>
                <select
                  id="doc-salle"
                  value={salleActive?.salle || ''}
                  onChange={(e) => setNomSalle(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-univ"
                >
                  {(epreuveActive?.salles || []).map((s) => (
                    <option key={s.salle} value={s.salle}>
                      {s.salle} ({s.groupes.join(', ')})
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}
        </div>
      )}

      {chargement ? (
        <p className="text-slate-500">Chargement...</p>
      ) : (
        /* Zone imprimable officielle */
        <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-6 shadow-sm print:border-0 print:shadow-none print:p-0">
          {/* En-tête officiel du document */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div className="flex items-center gap-3">
              <img src={logo} alt="Université de Béjaïa" className="h-12 w-12 object-contain" />
              <div>
                <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
                  Université de Béjaïa · Service des Examens
                </p>
                <h2 className="text-xl font-bold text-univ">
                  {ONGLETS.find((o) => o.id === onglet)?.libelle}
                </h2>
              </div>
            </div>
            <div className="text-right text-xs text-slate-600">
              <p className="font-semibold text-slate-800">{session?.nom}</p>
              <p>Édité le {new Date().toLocaleDateString('fr-FR')}</p>
            </div>
          </div>

          {/* 1. Convocation étudiant / groupe */}
          {onglet === 'etudiant' && (
            <div className="space-y-4">
              <div className="rounded-lg bg-univ-light px-4 py-3 text-sm text-univ">
                <strong>Convocation individuelle</strong> · Promotion : <strong>{promo}</strong> · Groupe :{' '}
                <strong>{groupe}</strong>
              </div>
              <table className="w-full text-sm border border-slate-200">
                <thead className="bg-slate-100 text-left text-slate-700">
                  <tr>
                    <th className="px-3 py-2 border-b">Date</th>
                    <th className="px-3 py-2 border-b">Horaire</th>
                    <th className="px-3 py-2 border-b">Module</th>
                    <th className="px-3 py-2 border-b">Salle</th>
                  </tr>
                </thead>
                <tbody>
                  {listeEtudiant.map((l, i) => (
                    <tr key={i} className="border-b last:border-b-0">
                      <td className="px-3 py-2">{dateFr(l.date)}</td>
                      <td className="px-3 py-2">{l.debut} – {l.fin}</td>
                      <td className="px-3 py-2 font-medium text-slate-800">{l.module}</td>
                      <td className="px-3 py-2 font-semibold text-univ">{l.salle}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="text-xs text-slate-500">
                Consignes : se présenter 15 minutes avant le début de l&apos;épreuve muni de la carte d&apos;étudiant.
              </p>
            </div>
          )}

          {/* 2. Convocation surveillant */}
          {onglet === 'surveillant' && (
            <div className="space-y-4">
              <div className="rounded-lg bg-univ-light px-4 py-3 text-sm text-univ flex flex-wrap justify-between gap-2">
                <span>
                  <strong>Surveillant :</strong> {surveillant}
                </span>
                <span>
                  <strong>Total :</strong> {listeSurveillant.length} séance(s)
                </span>
              </div>
              <table className="w-full text-sm border border-slate-200">
                <thead className="bg-slate-100 text-left text-slate-700">
                  <tr>
                    <th className="px-3 py-2 border-b">Date</th>
                    <th className="px-3 py-2 border-b">Horaire</th>
                    <th className="px-3 py-2 border-b">Module</th>
                    <th className="px-3 py-2 border-b">Promotion</th>
                    <th className="px-3 py-2 border-b">Salle</th>
                    <th className="px-3 py-2 border-b">Effectif</th>
                  </tr>
                </thead>
                <tbody>
                  {listeSurveillant.map((l, i) => (
                    <tr key={i} className="border-b last:border-b-0">
                      <td className="px-3 py-2">{dateFr(l.date)}</td>
                      <td className="px-3 py-2">{l.debut} – {l.fin}</td>
                      <td className="px-3 py-2 font-medium text-slate-800">{l.module}</td>
                      <td className="px-3 py-2">{l.promo}</td>
                      <td className="px-3 py-2 font-semibold text-univ">{l.salle}</td>
                      <td className="px-3 py-2">{l.effectif}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 3. Liste d'émargement */}
          {onglet === 'emargement' && epreuveActive && salleActive && (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-2 rounded-lg bg-univ-light p-4 text-sm text-univ">
                <p><strong>Module :</strong> {epreuveActive.module} ({epreuveActive.promo})</p>
                <p><strong>Date &amp; heure :</strong> {dateFr(epreuveActive.date)} · {epreuveActive.debut} – {epreuveActive.fin}</p>
                <p><strong>Salle :</strong> {salleActive.salle} ({salleActive.effectif} étudiants)</p>
                <p><strong>Groupes :</strong> {salleActive.groupes.join(', ')}</p>
              </div>

              <table className="w-full text-sm border border-slate-300">
                <thead className="bg-slate-100 text-left text-slate-700">
                  <tr>
                    <th className="px-3 py-2 border border-slate-300 w-12">N°</th>
                    <th className="px-3 py-2 border border-slate-300 w-20">Place</th>
                    <th className="px-3 py-2 border border-slate-300 w-28">Groupe</th>
                    <th className="px-3 py-2 border border-slate-300">Nom et Prénom</th>
                    <th className="px-3 py-2 border border-slate-300 w-40">Signature</th>
                  </tr>
                </thead>
                <tbody>
                  {placesOccupees.map((p) => (
                    <tr key={p.numero}>
                      <td className="px-3 py-2 border border-slate-200">{p.numero}</td>
                      <td className="px-3 py-2 border border-slate-200 font-semibold">{p.code}</td>
                      <td className="px-3 py-2 border border-slate-200">{epreuveActive.promo} - {p.groupe}</td>
                      <td className="px-3 py-2 border border-slate-200 text-slate-400">
                        Étudiant {p.numero} ({p.groupe})
                      </td>
                      <td className="px-3 py-2 border border-slate-200" />
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="rounded-lg border border-slate-200 p-4 text-xs text-slate-600">
                <p className="font-semibold text-slate-800 mb-2">
                  Surveillants affectés (signatures en fin d&apos;épreuve) :
                </p>
                <div className="flex flex-wrap gap-8">
                  {salleActive.surveillants.map((sv) => (
                    <div key={sv}>
                      <p className="font-medium text-slate-700">{sv}</p>
                      <p className="mt-4 border-t border-slate-300 w-36 pt-1 text-[11px] text-slate-400">
                        Signature
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 4. Plan de placement */}
          {onglet === 'placement' && epreuveActive && salleActive && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-univ-light p-4 text-sm text-univ">
                <span>
                  <strong>{epreuveActive.module}</strong> · Salle <strong>{salleActive.salle}</strong> ·{' '}
                  {dateFr(epreuveActive.date)} ({epreuveActive.debut} – {epreuveActive.fin})
                </span>
                <span>
                  <strong>Occupation :</strong> {salleActive.effectif} /{' '}
                  {capacites[salleActive.salle] ?? salleActive.effectif} places
                </span>
              </div>

              {/* Légende groupes */}
              <div className="flex flex-wrap gap-3 text-xs">
                {salleActive.groupes.map((g, idx) => (
                  <span
                    key={g}
                    className={`rounded-md border px-2.5 py-1 font-semibold ${
                      COULEURS_GROUPES[idx % COULEURS_GROUPES.length]
                    }`}
                  >
                    {epreuveActive.promo} - {g}
                  </span>
                ))}
                <span className="rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1 text-slate-500">
                  Place libre
                </span>
              </div>

              {/* Bureau / Tableau */}
              <div className="rounded-lg bg-slate-800 text-white text-center text-xs font-semibold py-2 tracking-wider uppercase">
                Tableau / Bureau des surveillants ({salleActive.surveillants.join(', ')})
              </div>

              {/* Grille des places */}
              <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-2">
                {placesSalle.map((p) => {
                  const idxGroupe = salleActive.groupes.indexOf(p.groupe)
                  const stylePlace = p.occupee
                    ? COULEURS_GROUPES[idxGroupe % COULEURS_GROUPES.length]
                    : 'bg-slate-50 border-slate-200 text-slate-400'
                  return (
                    <div
                      key={p.numero}
                      className={`rounded-lg border p-2 text-center text-xs ${stylePlace}`}
                    >
                      <p className="font-bold">{p.code}</p>
                      <p className="text-[10px]">{p.groupe || 'Libre'}</p>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
