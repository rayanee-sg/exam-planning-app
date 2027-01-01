import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Modal from '../../components/ui/Modal'
import Table from '../../components/ui/Table'
import Alert from '../../components/ui/Alert'
import {
  ECRITURE_COMPLETE,
  chargerPlanning,
  creerEpreuve,
  modifierEpreuve,
  supprimerEpreuve,
} from '../../services/epreuveService'
import { detecterConflits } from '../../utils/conflits'
import { validerEpreuve } from '../../utils/ValidationEpreuve'

const COLONNES = [
  { key: 'module', label: 'Module' },
  { key: 'promo', label: 'Promo' },
  { key: 'dateFr', label: 'Date' },
  { key: 'creneau', label: 'Créneau' },
  { key: 'sallesResume', label: 'Salles & groupes' },
  { key: 'surveillantsResume', label: 'Surveillants' },
  { key: 'etat', label: 'État' },
]

const SALLE_VIDE = () => ({ salle: '', groupes: '', effectif: '', surveillants: '' })

const FORMULAIRE_VIDE = {
  module: '',
  promo: '',
  date: '',
  debut: '08:30',
  fin: '10:00',
  salles: [SALLE_VIDE()],
}

// '2027-01-09' -> '09/01/2027'
function dateFr(iso) {
  return iso ? iso.split('-').reverse().join('/') : ''
}

// 'G1, G2' -> ['G1', 'G2']
function decouperListe(texte) {
  return String(texte || '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)
}

export default function Epreuves() {
  const [epreuves, setEpreuves] = useState([])
  const [session, setSession] = useState(null)
  const [capacites, setCapacites] = useState({})
  const [chargement, setChargement] = useState(true)
  const [message, setMessage] = useState(null)

  const [recherche, setRecherche] = useState('')
  const [filtrePromo, setFiltrePromo] = useState('toutes')

  const [modalOuverte, setModalOuverte] = useState(false)
  const [epreuveEnCours, setEpreuveEnCours] = useState(null)
  const [form, setForm] = useState(FORMULAIRE_VIDE)
  const [erreurs, setErreurs] = useState({})
  const [enregistrement, setEnregistrement] = useState(false)
  const [epreuveASupprimer, setEpreuveASupprimer] = useState(null)

  useEffect(() => {
    chargerPlanning()
      .then((planning) => {
        setEpreuves(planning.epreuves)
        setSession(planning.session)
        setCapacites(planning.capacites)
      })
      .catch((err) => setMessage({ type: 'error', texte: err.message }))
      .finally(() => setChargement(false))
  }, [])

  function ouvrirAjout() {
    setEpreuveEnCours(null)
    setForm({ ...FORMULAIRE_VIDE, salles: [SALLE_VIDE()] })
    setErreurs({})
    setModalOuverte(true)
  }

  function ouvrirModification(ligne) {
    const ep = epreuves.find((x) => x.id === ligne.id)
    if (!ep) return
    setEpreuveEnCours(ep)
    setForm({
      module: ep.module,
      promo: ep.promo,
      date: ep.date,
      debut: ep.debut,
      fin: ep.fin,
      salles: ep.salles.map((s) => ({
        salle: s.salle,
        groupes: s.groupes.join(', '),
        effectif: String(s.effectif),
        surveillants: s.surveillants.join(', '),
      })),
    })
    setErreurs({})
    setModalOuverte(true)
  }

  function changerChamp(champ) {
    return (e) => setForm({ ...form, [champ]: e.target.value })
  }

  function changerSalle(index, champ, valeur) {
    const suivantes = form.salles.map((s, i) => (i === index ? { ...s, [champ]: valeur } : s))
    setForm({ ...form, salles: suivantes })
  }

  function ajouterSalle() {
    setForm({ ...form, salles: [...form.salles, SALLE_VIDE()] })
  }

  function retirerSalle(index) {
    if (form.salles.length <= 1) return
    setForm({ ...form, salles: form.salles.filter((_, i) => i !== index) })
  }

  async function enregistrer(e) {
    e.preventDefault()
    const erreursTrouvees = validerEpreuve(form)
    // Sans écriture complète, seuls la date et l'horaire sont modifiables : on ne vérifie qu'eux
    if (!ECRITURE_COMPLETE) {
      for (const champ of ['module', 'promo', 'salles']) delete erreursTrouvees[champ]
    }
    setErreurs(erreursTrouvees)
    if (Object.keys(erreursTrouvees).length > 0) return

    const donnees = {
      module: form.module.trim(),
      promo: form.promo.trim(),
      date: form.date,
      debut: form.debut,
      fin: form.fin,
      salles: form.salles.map((s) => ({
        salle: s.salle.trim(),
        groupes: decouperListe(s.groupes),
        effectif: Number(s.effectif),
        surveillants: decouperListe(s.surveillants),
      })),
    }

    setEnregistrement(true)
    try {
      if (epreuveEnCours) {
        const modifiee = await modifierEpreuve(epreuveEnCours, donnees)
        setEpreuves(epreuves.map((ep) => (ep.id === modifiee.id ? modifiee : ep)))
        setMessage({ type: 'success', texte: `L'épreuve « ${modifiee.module} » a été modifiée.` })
      } else {
        const nouvelle = await creerEpreuve(donnees)
        setEpreuves([...epreuves, nouvelle])
        setMessage({ type: 'success', texte: `L'épreuve « ${nouvelle.module} » a été créée.` })
      }
      setModalOuverte(false)
    } catch (err) {
      setErreurs({ envoi: err.message })
    } finally {
      setEnregistrement(false)
    }
  }

  async function confirmerSuppression() {
    try {
      await supprimerEpreuve(epreuveASupprimer.id)
      setEpreuves(epreuves.filter((ep) => ep.id !== epreuveASupprimer.id))
      setMessage({ type: 'success', texte: `L'épreuve « ${epreuveASupprimer.module} » a été supprimée.` })
    } catch (err) {
      setMessage({ type: 'error', texte: err.message })
    } finally {
      setEpreuveASupprimer(null)
    }
  }

  // Détection en direct des conflits sur la liste courante
  const regles = { intervalleMinJours: session?.intervalle_min_jours ?? 2 }
  const conflits = detecterConflits(epreuves, capacites, regles)
  const idsEnConflit = new Set(conflits.flatMap((c) => c.epreuves))

  const promos = [...new Set(epreuves.map((ep) => ep.promo))].sort()
  const terme = recherche.trim().toLowerCase()

  const epreuvesFiltrees = epreuves.filter((ep) => {
    if (filtrePromo !== 'toutes' && ep.promo !== filtrePromo) return false
    if (!terme) return true
    const texte = [
      ep.module,
      ep.promo,
      ...ep.salles.map((s) => s.salle),
      ...ep.salles.flatMap((s) => s.surveillants),
    ]
      .join(' ')
      .toLowerCase()
    return texte.includes(terme)
  })

  const lignes = epreuvesFiltrees.map((ep) => {
    const enConflit = idsEnConflit.has(ep.id)
    return {
      id: ep.id,
      module: ep.module,
      promo: ep.promo,
      dateFr: dateFr(ep.date),
      creneau: `${ep.debut} - ${ep.fin}`,
      sallesResume: ep.salles
        .map((s) => `${s.salle} (${s.groupes.join(', ')} · ${s.effectif})`)
        .join(' ; '),
      surveillantsResume: [...new Set(ep.salles.flatMap((s) => s.surveillants))].join(', '),
      etat: (
        <span
          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            enConflit ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
          }`}
        >
          {enConflit ? 'Conflit' : 'Conforme'}
        </span>
      ),
    }
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-univ">Épreuves &amp; affectations</h1>
          <p className="text-sm text-slate-500">
            Planification des modules, répartition multi-salles et surveillants
          </p>
        </div>
        {ECRITURE_COMPLETE && <Button onClick={ouvrirAjout}>+ Nouvelle épreuve</Button>}
      </div>

      {!ECRITURE_COMPLETE && (
        <Alert type="info">
          Vous pouvez changer la date et l&apos;horaire d&apos;une épreuve. L&apos;ajout, la suppression et le
          changement de salles, de groupes ou de surveillants ne sont pas encore reliés au serveur.
        </Alert>
      )}

      {!chargement && conflits.length > 0 && (
        <Alert type="error">
          {conflits.length} conflit(s) détecté(s) sur le planning actuel.{' '}
          <Link to="/conflits" className="underline font-semibold">
            Voir le détail des conflits
          </Link>
        </Alert>
      )}

      {!chargement && epreuves.length > 0 && conflits.length === 0 && (
        <Alert type="success">Aucun conflit détecté sur les épreuves planifiées.</Alert>
      )}

      {message && <Alert type={message.type}>{message.texte}</Alert>}

      {/* Barre de recherche et filtre par promotion */}
      <div className="flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-[220px]">
          <Input
            label="Rechercher (module, salle, surveillant)"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="filtre-promo" className="block text-sm font-medium text-slate-700 mb-1">
            Promotion
          </label>
          <select
            id="filtre-promo"
            value={filtrePromo}
            onChange={(e) => setFiltrePromo(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-univ"
          >
            <option value="toutes">Toutes les promos</option>
            {promos.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
      </div>

      {chargement ? (
        <p className="text-slate-500">Chargement...</p>
      ) : (
        <Table
          columns={COLONNES}
          rows={lignes}
          onEdit={ouvrirModification}
          onDelete={
            ECRITURE_COMPLETE
              ? (ligne) => setEpreuveASupprimer(epreuves.find((ep) => ep.id === ligne.id))
              : undefined
          }
        />
      )}

      {/* Modal ajout / modification */}
      <Modal
        open={modalOuverte}
        onClose={() => setModalOuverte(false)}
        title={epreuveEnCours ? "Modifier l'épreuve" : 'Nouvelle épreuve'}
      >
        <form onSubmit={enregistrer} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1" noValidate>
          <fieldset disabled={!ECRITURE_COMPLETE} className="grid grid-cols-1 sm:grid-cols-2 gap-3 disabled:opacity-60">
            <Input label="Module" value={form.module} onChange={changerChamp('module')} error={erreurs.module} />
            <Input label="Promotion (ex : ING 2)" value={form.promo} onChange={changerChamp('promo')} error={erreurs.promo} />
          </fieldset>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input label="Date" type="date" value={form.date} onChange={changerChamp('date')} error={erreurs.date} />
            <Input label="Début" type="time" value={form.debut} onChange={changerChamp('debut')} />
            <Input label="Fin" type="time" value={form.fin} onChange={changerChamp('fin')} />
          </div>
          {erreurs.horaire && <p className="-mt-2 text-sm text-red-600">{erreurs.horaire}</p>}

          <fieldset disabled={!ECRITURE_COMPLETE} className="space-y-3 pt-1 disabled:opacity-60">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">Salles, groupes &amp; surveillants</span>
              <Button variant="secondary" onClick={ajouterSalle}>
                + Ajouter une salle
              </Button>
            </div>

            <datalist id="salles-connues">
              {Object.entries(capacites).map(([nom, cap]) => (
                <option key={nom} value={nom}>
                  {cap} places
                </option>
              ))}
            </datalist>

            {form.salles.map((s, index) => {
              const cap = capacites[s.salle.trim()]
              const depassement = cap !== undefined && Number(s.effectif) > cap
              return (
                <div key={index} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase text-slate-500">
                      Salle {index + 1} {cap !== undefined && `(capacité : ${cap})`}
                    </span>
                    {form.salles.length > 1 && (
                      <button
                        type="button"
                        onClick={() => retirerSalle(index)}
                        className="text-xs text-red-600 hover:underline"
                      >
                        Retirer
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">Nom de la salle</label>
                      <input
                        type="text"
                        list="salles-connues"
                        placeholder="ex : A26"
                        value={s.salle}
                        onChange={(e) => changerSalle(index, 'salle', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-univ"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">Effectif</label>
                      <input
                        type="number"
                        min="1"
                        placeholder="ex : 68"
                        value={s.effectif}
                        onChange={(e) => changerSalle(index, 'effectif', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-univ"
                      />
                    </div>
                  </div>

                  {depassement && (
                    <p className="text-xs text-red-600">
                      Attention : effectif ({s.effectif}) supérieur à la capacité ({cap}).
                    </p>
                  )}

                  <div>
                    <label className="block text-xs text-slate-600 mb-1">Groupes (séparés par des virgules)</label>
                    <input
                      type="text"
                      placeholder="ex : G1, G2"
                      value={s.groupes}
                      onChange={(e) => changerSalle(index, 'groupes', e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-univ"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-slate-600 mb-1">Surveillants (séparés par des virgules)</label>
                    <input
                      type="text"
                      placeholder="ex : Mme Amrani, M. Belkacem"
                      value={s.surveillants}
                      onChange={(e) => changerSalle(index, 'surveillants', e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-univ"
                    />
                  </div>
                </div>
              )
            })}

            {erreurs.salles && <p className="text-sm text-red-600">{erreurs.salles}</p>}
          </fieldset>

          {erreurs.envoi && <Alert type="error">{erreurs.envoi}</Alert>}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOuverte(false)}>
              Annuler
            </Button>
            <Button type="submit" disabled={enregistrement}>
              {enregistrement ? 'Enregistrement...' : 'Enregistrer'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Confirmation de suppression */}
      <Modal
        open={Boolean(epreuveASupprimer)}
        onClose={() => setEpreuveASupprimer(null)}
        title="Supprimer l'épreuve"
      >
        <p className="text-slate-700">
          Voulez-vous vraiment supprimer l&apos;épreuve « {epreuveASupprimer?.module} » ?
        </p>
        <div className="flex justify-end gap-2 pt-4">
          <Button variant="secondary" onClick={() => setEpreuveASupprimer(null)}>
            Annuler
          </Button>
          <Button variant="danger" onClick={confirmerSuppression}>
            Supprimer
          </Button>
        </div>
      </Modal>
    </div>
  )
}
