import { useEffect, useState } from 'react'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Modal from '../../components/ui/Modal'
import Table from '../../components/ui/Table'
import Alert from '../../components/ui/Alert'
import {
  creerSession,
  listerSessions,
  modifierSession,
  supprimerSession,
} from '../../services/sessionService'
import { validerSession } from '../../utils/ValidationSession'

const JOURS = [
  { code: 'sam', libelle: 'Sam' },
  { code: 'dim', libelle: 'Dim' },
  { code: 'lun', libelle: 'Lun' },
  { code: 'mar', libelle: 'Mar' },
  { code: 'mer', libelle: 'Mer' },
  { code: 'jeu', libelle: 'Jeu' },
]

const COLONNES = [
  { key: 'nom', label: 'Session' },
  { key: 'type', label: 'Type' },
  { key: 'periode', label: 'Période' },
  { key: 'jours', label: 'Jours ouvrés' },
  { key: 'creneaux', label: 'Créneaux' },
  { key: 'intervalle', label: 'Intervalle min.' },
]

const FORMULAIRE_VIDE = {
  nom: '',
  type: 'S1',
  date_debut: '',
  date_fin: '',
  jours_ouvres: ['sam', 'dim', 'lun', 'mar', 'mer'],
  creneaux: '08:30-10:00, 12:30-14:00',
  intervalle_min_jours: '2',
}

// '2027-01-09' -> '09/01/2027'
function dateFr(iso) {
  return iso ? iso.split('-').reverse().join('/') : ''
}

export default function Sessions() {
  const [sessions, setSessions] = useState([])
  const [chargement, setChargement] = useState(true)
  const [message, setMessage] = useState(null)

  const [modalOuverte, setModalOuverte] = useState(false)
  const [sessionEnCours, setSessionEnCours] = useState(null) // null = ajout
  const [form, setForm] = useState(FORMULAIRE_VIDE)
  const [erreurs, setErreurs] = useState({})
  const [enregistrement, setEnregistrement] = useState(false)
  const [sessionASupprimer, setSessionASupprimer] = useState(null)

  useEffect(() => {
    listerSessions()
      .then(setSessions)
      .catch((err) => setMessage({ type: 'error', texte: err.message }))
      .finally(() => setChargement(false))
  }, [])

  function ouvrirAjout() {
    setSessionEnCours(null)
    setForm(FORMULAIRE_VIDE)
    setErreurs({})
    setModalOuverte(true)
  }

  function ouvrirModification(ligne) {
    const s = sessions.find((x) => x.id === ligne.id)
    setSessionEnCours(s)
    setForm({
      ...s,
      jours_ouvres: s.jours_ouvres.split(',').filter(Boolean),
      intervalle_min_jours: String(s.intervalle_min_jours ?? 2),
      creneaux: s.creneaux || '',
    })
    setErreurs({})
    setModalOuverte(true)
  }

  function changerChamp(champ) {
    return (e) => setForm({ ...form, [champ]: e.target.value })
  }

  function basculerJour(code) {
    const jours = form.jours_ouvres.includes(code)
      ? form.jours_ouvres.filter((j) => j !== code)
      : [...form.jours_ouvres, code]
    setForm({ ...form, jours_ouvres: jours })
  }

  async function enregistrer(e) {
    e.preventDefault()
    const erreursTrouvees = validerSession(form)
    setErreurs(erreursTrouvees)
    if (Object.keys(erreursTrouvees).length > 0) return

    // On garde les jours dans l'ordre de la semaine, sous forme de texte 'sam,dim,...'
    const donnees = {
      ...form,
      nom: form.nom.trim(),
      jours_ouvres: JOURS.map((j) => j.code).filter((c) => form.jours_ouvres.includes(c)).join(','),
      intervalle_min_jours: Number(form.intervalle_min_jours),
    }

    setEnregistrement(true)
    try {
      if (sessionEnCours) {
        const modifiee = await modifierSession(sessionEnCours.id, donnees)
        setSessions(sessions.map((s) => (s.id === modifiee.id ? modifiee : s)))
        setMessage({ type: 'success', texte: `La session « ${modifiee.nom} » a été modifiée.` })
      } else {
        const nouvelle = await creerSession(donnees)
        setSessions([...sessions, nouvelle])
        setMessage({ type: 'success', texte: `La session « ${nouvelle.nom} » a été créée.` })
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
      await supprimerSession(sessionASupprimer.id)
      setSessions(sessions.filter((s) => s.id !== sessionASupprimer.id))
      setMessage({ type: 'success', texte: `La session « ${sessionASupprimer.nom} » a été supprimée.` })
    } catch (err) {
      setMessage({ type: 'error', texte: err.message })
    } finally {
      setSessionASupprimer(null)
    }
  }

  // Mise en forme des lignes pour le tableau
  const lignes = sessions.map((s) => ({
    id: s.id,
    nom: s.nom,
    type: s.type,
    periode: `${dateFr(s.date_debut)} → ${dateFr(s.date_fin)}`,
    jours: s.jours_ouvres.split(',').join(', ') || '—',
    creneaux: s.creneaux || '—',
    intervalle: `${s.intervalle_min_jours ?? 2} jour(s)`,
  }))

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-univ">Sessions d'examens</h1>
          <p className="text-sm text-slate-500">Période, jours ouvrés, créneaux et règles de planification</p>
        </div>
        <Button onClick={ouvrirAjout}>+ Nouvelle session</Button>
      </div>

      {message && <Alert type={message.type}>{message.texte}</Alert>}

      {chargement ? (
        <p className="text-slate-500">Chargement...</p>
      ) : (
        <Table
          columns={COLONNES}
          rows={lignes}
          onEdit={ouvrirModification}
          onDelete={(ligne) => setSessionASupprimer(sessions.find((s) => s.id === ligne.id))}
        />
      )}

      <Modal
        open={modalOuverte}
        onClose={() => setModalOuverte(false)}
        title={sessionEnCours ? 'Modifier la session' : 'Nouvelle session'}
      >
        <form onSubmit={enregistrer} className="space-y-4" noValidate>
          <Input label="Nom" value={form.nom} onChange={changerChamp('nom')} error={erreurs.nom} />

          <div>
            <label htmlFor="type" className="block text-sm font-medium text-slate-700 mb-1">Type</label>
            <select
              id="type"
              value={form.type}
              onChange={changerChamp('type')}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-univ"
            >
              <option value="S1">S1</option>
              <option value="S2">S2</option>
              <option value="Rattrapage">Rattrapage</option>
              {form.type === 'Autre' && <option value="Autre">Autre</option>}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input label="Début" type="date" value={form.date_debut} onChange={changerChamp('date_debut')} />
            <Input label="Fin" type="date" value={form.date_fin} onChange={changerChamp('date_fin')} />
          </div>
          {erreurs.dates && <p className="-mt-2 text-sm text-red-600">{erreurs.dates}</p>}

          <fieldset>
            <legend className="block text-sm font-medium text-slate-700 mb-1">Jours ouvrés</legend>
            <div className="flex flex-wrap gap-2">
              {JOURS.map((j) => {
                const actif = form.jours_ouvres.includes(j.code)
                return (
                  <button
                    key={j.code}
                    type="button"
                    onClick={() => basculerJour(j.code)}
                    aria-pressed={actif}
                    className={`rounded-lg px-3 py-1.5 text-sm border ${
                      actif ? 'bg-univ text-white border-univ' : 'bg-white text-slate-600 border-slate-300'
                    }`}
                  >
                    {j.libelle}
                  </button>
                )
              })}
            </div>
            {erreurs.jours_ouvres && <p className="mt-1 text-sm text-red-600">{erreurs.jours_ouvres}</p>}
          </fieldset>

          <Input
            label="Créneaux horaires"
            value={form.creneaux}
            onChange={changerChamp('creneaux')}
            error={erreurs.creneaux}
          />
          <Input
            label="Intervalle minimal entre deux épreuves d'un groupe (jours)"
            type="number"
            value={form.intervalle_min_jours}
            onChange={changerChamp('intervalle_min_jours')}
            error={erreurs.intervalle_min_jours}
          />
          <p className="text-xs text-slate-500">Règle toujours appliquée : une seule épreuve par jour et par groupe.</p>

          {erreurs.envoi && <Alert type="error">{erreurs.envoi}</Alert>}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOuverte(false)}>Annuler</Button>
            <Button type="submit" disabled={enregistrement}>
              {enregistrement ? 'Enregistrement...' : 'Enregistrer'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(sessionASupprimer)} onClose={() => setSessionASupprimer(null)} title="Supprimer la session">
        <p className="text-slate-700">Voulez-vous vraiment supprimer « {sessionASupprimer?.nom} » ?</p>
        <div className="flex justify-end gap-2 pt-4">
          <Button variant="secondary" onClick={() => setSessionASupprimer(null)}>Annuler</Button>
          <Button variant="danger" onClick={confirmerSuppression}>Supprimer</Button>
        </div>
      </Modal>
    </div>
  )
}