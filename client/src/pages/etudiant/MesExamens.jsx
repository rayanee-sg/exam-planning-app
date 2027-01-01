import { useEffect, useState } from 'react'
import Button from '../../components/ui/Button'
import Alert from '../../components/ui/Alert'
import logo from '../../assets/logo-univ.png'
import { useAuth } from '../../context/AuthContext'
import { chargerMesExamens } from '../../services/mesExamensService'
import { convocationsGroupe, dateFr, telechargerCsv } from '../../utils/documents'

export default function MesExamens() {
  const { user } = useAuth()
  const [epreuves, setEpreuves] = useState([])
  const [session, setSession] = useState(null)
  const [personnel, setPersonnel] = useState(false)
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')

  const [promo, setPromo] = useState(user?.promo || 'ING 2')
  const [groupe, setGroupe] = useState(user?.groupe || 'G1')

  useEffect(() => {
    chargerMesExamens()
      .then((donnees) => {
        setEpreuves(donnees.epreuves)
        setSession(donnees.session)
        setPersonnel(donnees.personnel)
        if (donnees.personnel) {
          setPromo(donnees.promo)
          setGroupe(donnees.groupe)
        }
      })
      .catch((err) => setErreur(err.message))
      .finally(() => setChargement(false))
  }, [])

  const promos = [...new Set(epreuves.map((ep) => ep.promo))].sort()
  const groupesDispo = [
    ...new Set(
      epreuves
        .filter((ep) => ep.promo === promo)
        .flatMap((ep) => ep.salles.flatMap((s) => s.groupes))
    ),
  ].sort()

  const mesExamens = convocationsGroupe(epreuves, promo, groupe)
  const prochain = mesExamens[0]

  function changerPromo(nouvellePromo) {
    setPromo(nouvellePromo)
    const suivants = [
      ...new Set(
        epreuves
          .filter((ep) => ep.promo === nouvellePromo)
          .flatMap((ep) => ep.salles.flatMap((s) => s.groupes))
      ),
    ].sort()
    setGroupe(suivants[0] || '')
  }

  function exporterCsv() {
    telechargerCsv(
      `mes-examens-${promo}-${groupe}.csv`,
      ['Date', 'Début', 'Fin', 'Module', 'Salle', 'Promotion', 'Groupe'],
      mesExamens.map((ex) => [dateFr(ex.date), ex.debut, ex.fin, ex.module, ex.salle, ex.promo, groupe])
    )
  }

  if (erreur) return <Alert type="error">{erreur}</Alert>

  return (
    <div className="space-y-6">
      {/* En-tête + boutons export */}
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-univ">Mes examens</h1>
          <p className="text-sm text-slate-500">
            Convocation et planning personnel · {user?.nom || 'Étudiant'}
            {promo && ` (${promo} - ${groupe})`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={exporterCsv} disabled={chargement || mesExamens.length === 0}>
            Exporter Excel (.csv)
          </Button>
          <Button onClick={() => window.print()} disabled={chargement || mesExamens.length === 0}>
            Télécharger PDF / Imprimer
          </Button>
        </div>
      </div>

      {/* Sélecteur promo/groupe si l'étudiant n'est pas rattaché côté mock */}
      {!chargement && !personnel && !user?.groupe && (
        <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-wrap gap-4 items-end print:hidden">
          <div>
            <label htmlFor="etu-promo" className="block text-xs font-medium text-slate-600 mb-1">
              Promotion
            </label>
            <select
              id="etu-promo"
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
            <label htmlFor="etu-groupe" className="block text-xs font-medium text-slate-600 mb-1">
              Groupe
            </label>
            <select
              id="etu-groupe"
              value={groupe}
              onChange={(e) => setGroupe(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-univ"
            >
              {groupesDispo.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Cartes récapitulatives */}
      {!chargement && (
        <div className="grid gap-4 sm:grid-cols-3 print:hidden">
          <div className="rounded-xl bg-white border border-slate-200 p-5">
            <p className="text-sm text-slate-500">Épreuves programmées</p>
            <p className="mt-1 text-3xl font-bold text-univ">{mesExamens.length}</p>
          </div>
          <div className="rounded-xl bg-white border border-slate-200 p-5">
            <p className="text-sm text-slate-500">Prochaine épreuve</p>
            <p className="mt-1 text-lg font-bold text-slate-800">
              {prochain ? prochain.module : 'Aucune'}
            </p>
            {prochain && (
              <p className="text-xs text-slate-500">
                {dateFr(prochain.date)} à {prochain.debut} · Salle {prochain.salle}
              </p>
            )}
          </div>
          <div className="rounded-xl bg-white border border-slate-200 p-5">
            <p className="text-sm text-slate-500">Session active</p>
            <p className="mt-1 text-lg font-bold text-slate-800">{session?.nom || '—'}</p>
            <p className="text-xs text-slate-500">
              {promo} · Groupe {groupe}
            </p>
          </div>
        </div>
      )}

      {chargement ? (
        <p className="text-slate-500">Chargement...</p>
      ) : mesExamens.length === 0 ? (
        <Alert type="info">Aucun examen programmé pour {promo} - {groupe}.</Alert>
      ) : (
        /* Convocation imprimable */
        <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-5 shadow-sm print:border-0 print:shadow-none print:p-0">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div className="flex items-center gap-3">
              <img src={logo} alt="Université de Béjaïa" className="h-12 w-12 object-contain" />
              <div>
                <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
                  Université de Béjaïa · Convocation aux examens
                </p>
                <h2 className="text-xl font-bold text-univ">{user?.nom || 'Étudiant'}</h2>
                <p className="text-xs text-slate-600">
                  Promotion : <strong>{promo}</strong> · Groupe : <strong>{groupe}</strong>
                </p>
              </div>
            </div>
            <div className="text-right text-xs text-slate-600">
              <p className="font-semibold text-slate-800">{session?.nom}</p>
              <p>Éditée le {new Date().toLocaleDateString('fr-FR')}</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm border border-slate-200">
              <thead className="bg-univ-light text-left text-univ">
                <tr>
                  <th className="px-4 py-2.5 border-b">Date</th>
                  <th className="px-4 py-2.5 border-b">Horaire</th>
                  <th className="px-4 py-2.5 border-b">Module</th>
                  <th className="px-4 py-2.5 border-b">Salle</th>
                </tr>
              </thead>
              <tbody>
                {mesExamens.map((ex, idx) => (
                  <tr key={`${ex.epreuveId}-${idx}`} className="border-b last:border-b-0">
                    <td className="px-4 py-2.5">{dateFr(ex.date)}</td>
                    <td className="px-4 py-2.5">{ex.debut} – {ex.fin}</td>
                    <td className="px-4 py-2.5 font-semibold text-slate-800">{ex.module}</td>
                    <td className="px-4 py-2.5 font-bold text-univ">{ex.salle}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-slate-500">
            Consigne : veuillez vous présenter devant votre salle 15 minutes avant le début de l&apos;épreuve, muni de votre carte d&apos;étudiant.
          </p>
        </div>
      )}
    </div>
  )
}
