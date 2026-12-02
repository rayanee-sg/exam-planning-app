import { useEffect, useState } from 'react'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import Modal from '../components/ui/Modal'
import Table from '../components/ui/Table'
import Alert from '../components/ui/Alert'
import {
  listerSalles,
  ajouterSalle,
  modifierSalle,
  supprimerSalle,
  validerSalle,
} from '../services/salleService'

const COLONNES = [
  { key: 'nom', label: 'Nom' },
  { key: 'batiment', label: 'Bâtiment' },
  { key: 'capacite', label: 'Capacité' },
]

const FORMULAIRE_VIDE = { nom: '', batiment: '', capacite: '' }

export default function Salles() {
  const [salles, setSalles] = useState([])
  const [chargement, setChargement] = useState(true)
  const [message, setMessage] = useState(null) // { type, texte }

  // Formulaire (ajout ou modification)
  const [modalOuverte, setModalOuverte] = useState(false)
  const [salleEnCours, setSalleEnCours] = useState(null) // null = ajout, sinon = modification
  const [form, setForm] = useState(FORMULAIRE_VIDE)
  const [erreurs, setErreurs] = useState({})
  const [enregistrement, setEnregistrement] = useState(false)

  // Confirmation de suppression
  const [salleASupprimer, setSalleASupprimer] = useState(null)

  // Chargement de la liste au premier affichage
  useEffect(() => {
    listerSalles()
      .then(setSalles)
      .catch((err) => setMessage({ type: 'error', texte: err.message }))
      .finally(() => setChargement(false))
  }, [])

  function ouvrirAjout() {
    setSalleEnCours(null)
    setForm(FORMULAIRE_VIDE)
    setErreurs({})
    setModalOuverte(true)
  }

  function ouvrirModification(salle) {
    setSalleEnCours(salle)
    setForm({ nom: salle.nom, batiment: salle.batiment, capacite: String(salle.capacite) })
    setErreurs({})
    setModalOuverte(true)
  }

  function changerChamp(champ) {
    return (e) => setForm({ ...form, [champ]: e.target.value })
  }

  async function enregistrer(e) {
    e.preventDefault()
    const erreursTrouvees = validerSalle(form)
    setErreurs(erreursTrouvees)
    if (Object.keys(erreursTrouvees).length > 0) return

    setEnregistrement(true)
    try {
      if (salleEnCours) {
        const modifiee = await modifierSalle(salleEnCours.id, form)
        setSalles(salles.map((s) => (s.id === modifiee.id ? modifiee : s)))
        setMessage({ type: 'success', texte: `La salle « ${modifiee.nom} » a été modifiée.` })
      } else {
        const nouvelle = await ajouterSalle(form)
        setSalles([...salles, nouvelle])
        setMessage({ type: 'success', texte: `La salle « ${nouvelle.nom} » a été ajoutée.` })
      }
      setModalOuverte(false)
    } catch (err) {
      setErreurs({ nom: err.message })
    } finally {
      setEnregistrement(false)
    }
  }

  async function confirmerSuppression() {
    try {
      await supprimerSalle(salleASupprimer.id)
      setSalles(salles.filter((s) => s.id !== salleASupprimer.id))
      setMessage({ type: 'success', texte: `La salle « ${salleASupprimer.nom} » a été supprimée.` })
    } catch (err) {
      setMessage({ type: 'error', texte: err.message })
    } finally {
      setSalleASupprimer(null)
    }
  }

  const capaciteTotale = salles.reduce((total, s) => total + s.capacite, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-univ">Salles</h1>
          <p className="text-sm text-slate-500">
            {salles.length} salle(s) · capacité totale : {capaciteTotale} places
          </p>
        </div>
        <Button onClick={ouvrirAjout}>+ Ajouter une salle</Button>
      </div>

      {message && <Alert type={message.type}>{message.texte}</Alert>}

      {chargement ? (
        <p className="text-slate-500">Chargement...</p>
      ) : (
        <Table
          columns={COLONNES}
          rows={salles}
          onEdit={ouvrirModification}
          onDelete={setSalleASupprimer}
        />
      )}

      {/* Fenêtre d'ajout / modification */}
      <Modal
        open={modalOuverte}
        onClose={() => setModalOuverte(false)}
        title={salleEnCours ? 'Modifier la salle' : 'Ajouter une salle'}
      >
        <form onSubmit={enregistrer} className="space-y-4" noValidate>
          <Input label="Nom" value={form.nom} onChange={changerChamp('nom')} error={erreurs.nom} />
          <Input
            label="Bâtiment"
            value={form.batiment}
            onChange={changerChamp('batiment')}
            error={erreurs.batiment}
          />
          <Input
            label="Capacité (places)"
            type="number"
            value={form.capacite}
            onChange={changerChamp('capacite')}
            error={erreurs.capacite}
          />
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

      {/* Fenêtre de confirmation de suppression */}
      <Modal
        open={Boolean(salleASupprimer)}
        onClose={() => setSalleASupprimer(null)}
        title="Supprimer la salle"
      >
        <p className="text-slate-700">
          Voulez-vous vraiment supprimer la salle « {salleASupprimer?.nom} » ?
        </p>
        <div className="flex justify-end gap-2 pt-4">
          <Button variant="secondary" onClick={() => setSalleASupprimer(null)}>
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
