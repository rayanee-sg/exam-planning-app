import { useEffect, useState } from 'react'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Modal from '../../components/ui/Modal'
import Table from '../../components/ui/Table'
import Alert from '../../components/ui/Alert'
import {
  ajouterIndisponibilite,
  listerIndisponibilites,
  supprimerIndisponibilite,
} from '../../services/indisponibiliteService'
import { dateFr } from '../../utils/calendrier'
import { validerIndisponibilite } from '../../utils/ValidationIndisponibilite'

const COLONNES = [
  { key: 'dateFr', label: 'Date' },
  { key: 'debut', label: 'Début' },
  { key: 'fin', label: 'Fin' },
  { key: 'motif', label: 'Motif' },
  { key: 'etat', label: 'État' },
]

const STATUTS = {
  en_attente: { libelle: 'En attente', style: 'bg-amber-100 text-amber-800' },
  acceptee: { libelle: 'Acceptée', style: 'bg-green-100 text-green-700' },
  refusee: { libelle: 'Refusée', style: 'bg-red-100 text-red-700' },
}

const FORMULAIRE_VIDE = { date: '', debut: '08:30', fin: '10:00', motif: '' }

const resume = (i) => `${dateFr(i.date)} de ${i.debut} à ${i.fin}`

export default function MesIndisponibilites() {
  const [indispos, setIndispos] = useState([])
  const [chargement, setChargement] = useState(true)
  const [message, setMessage] = useState(null) // { type, texte }

  const [modalOuverte, setModalOuverte] = useState(false)
  const [form, setForm] = useState(FORMULAIRE_VIDE)
  const [erreurs, setErreurs] = useState({})
  const [enregistrement, setEnregistrement] = useState(false)
  const [aSupprimer, setASupprimer] = useState(null)

  useEffect(() => {
    listerIndisponibilites()
      .then(setIndispos)
      .catch((err) => setMessage({ type: 'error', texte: err.message }))
      .finally(() => setChargement(false))
  }, [])

  function ouvrirAjout() {
    setForm(FORMULAIRE_VIDE)
    setErreurs({})
    setModalOuverte(true)
  }

  function changerChamp(champ) {
    return (e) => setForm({ ...form, [champ]: e.target.value })
  }

  async function enregistrer(e) {
    e.preventDefault()
    const erreursTrouvees = validerIndisponibilite(form)
    setErreurs(erreursTrouvees)
    if (Object.keys(erreursTrouvees).length > 0) return

    setEnregistrement(true)
    try {
      const nouvelle = await ajouterIndisponibilite(form)
      setIndispos([...indispos, nouvelle])
      setMessage({ type: 'success', texte: `Indisponibilité du ${resume(nouvelle)} enregistrée.` })
      setModalOuverte(false)
    } catch (err) {
      setErreurs({ envoi: err.message })
    } finally {
      setEnregistrement(false)
    }
  }

  async function confirmerSuppression() {
    try {
      await supprimerIndisponibilite(aSupprimer.id)
      setIndispos(indispos.filter((i) => i.id !== aSupprimer.id))
      setMessage({ type: 'success', texte: `Indisponibilité du ${resume(aSupprimer)} supprimée.` })
    } catch (err) {
      setMessage({ type: 'error', texte: err.message })
    } finally {
      setASupprimer(null)
    }
  }

  const lignes = [...indispos]
    .sort((a, b) => `${a.date} ${a.debut}`.localeCompare(`${b.date} ${b.debut}`))
    .map((i) => ({
      ...i,
      dateFr: dateFr(i.date),
      etat: (
        <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUTS[i.statut]?.style}`}>
          {STATUTS[i.statut]?.libelle}
        </span>
      ),
    }))

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-univ">Mes indisponibilités</h1>
          <p className="text-sm text-slate-500">Créneaux où vous ne pouvez pas surveiller d&apos;épreuve</p>
        </div>
        <Button onClick={ouvrirAjout}>+ Ajouter une indisponibilité</Button>
      </div>

      {message && <Alert type={message.type}>{message.texte}</Alert>}

      {chargement ? (
        <p className="text-slate-500">Chargement...</p>
      ) : (
        <Table columns={COLONNES} rows={lignes} onDelete={setASupprimer} />
      )}

      {/* Fenêtre d'ajout */}
      <Modal open={modalOuverte} onClose={() => setModalOuverte(false)} title="Ajouter une indisponibilité">
        <form onSubmit={enregistrer} className="space-y-4" noValidate>
          <Input label="Date" type="date" value={form.date} onChange={changerChamp('date')} error={erreurs.date} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Heure de début" type="time" value={form.debut} onChange={changerChamp('debut')} error={erreurs.debut} />
            <Input label="Heure de fin" type="time" value={form.fin} onChange={changerChamp('fin')} error={erreurs.fin} />
          </div>
          <Input label="Motif" value={form.motif} onChange={changerChamp('motif')} error={erreurs.motif} />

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
      <Modal open={Boolean(aSupprimer)} onClose={() => setASupprimer(null)} title="Supprimer l'indisponibilité">
        <p className="text-slate-700">
          Voulez-vous vraiment supprimer l&apos;indisponibilité du {aSupprimer && resume(aSupprimer)} ?
        </p>
        <div className="flex justify-end gap-2 pt-4">
          <Button variant="secondary" onClick={() => setASupprimer(null)}>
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
