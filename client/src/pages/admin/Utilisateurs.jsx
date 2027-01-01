import { useEffect, useState } from 'react'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Modal from '../../components/ui/Modal'
import Table from '../../components/ui/Table'
import Alert from '../../components/ui/Alert'
import { idUtilisateur } from '../../services/apiOutils'
import {
  ajouterUtilisateur,
  changerActivation,
  chargerUtilisateurs,
  modifierUtilisateur,
} from '../../services/utilisateurService'
import { LIBELLES_ROLES } from '../../utils/roles'
import { validerUtilisateur } from '../../utils/ValidationUtilisateur'

const COLONNES = [
  { key: 'nomComplet', label: 'Nom' },
  { key: 'email', label: 'Email' },
  { key: 'rolesResume', label: 'Rôles' },
  { key: 'etat', label: 'Actif' },
]

const FORMULAIRE_VIDE = { prenom: '', nom: '', email: '', motDePasse: '', actif: true, roles: [] }

const libelleRole = (role) => LIBELLES_ROLES[role] ?? role
const nomComplet = (u) => `${u.prenom} ${u.nom}`

export default function Utilisateurs() {
  const [utilisateurs, setUtilisateurs] = useState([])
  const [roles, setRoles] = useState([]) // rôles que l'on peut attribuer
  const [chargement, setChargement] = useState(true)
  const [message, setMessage] = useState(null) // { type, texte }

  // Formulaire (ajout ou modification)
  const [modalOuverte, setModalOuverte] = useState(false)
  const [enCours, setEnCours] = useState(null) // null = ajout, sinon = modification
  const [form, setForm] = useState(FORMULAIRE_VIDE)
  const [erreurs, setErreurs] = useState({})
  const [enregistrement, setEnregistrement] = useState(false)
  const [activationEnCours, setActivationEnCours] = useState(null) // id de la ligne concernée

  // Un administrateur ne peut pas se bloquer lui-même
  const monId = idUtilisateur()
  const estMoi = (u) => monId !== null && u?.id === monId

  useEffect(() => {
    chargerUtilisateurs()
      .then((donnees) => {
        setUtilisateurs(donnees.utilisateurs)
        setRoles(donnees.roles)
      })
      .catch((err) => setMessage({ type: 'error', texte: err.message }))
      .finally(() => setChargement(false))
  }, [])

  function ouvrirAjout() {
    setEnCours(null)
    setForm(FORMULAIRE_VIDE)
    setErreurs({})
    setModalOuverte(true)
  }

  function ouvrirModification(ligne) {
    const u = utilisateurs.find((x) => x.id === ligne.id)
    setEnCours(u)
    setForm({ ...FORMULAIRE_VIDE, ...u })
    setErreurs({})
    setModalOuverte(true)
  }

  function changerChamp(champ) {
    return (e) => setForm({ ...form, [champ]: e.target.value })
  }

  function basculerRole(role) {
    const suivants = form.roles.includes(role)
      ? form.roles.filter((r) => r !== role)
      : [...form.roles, role]
    setForm({ ...form, roles: suivants })
  }

  async function enregistrer(e) {
    e.preventDefault()
    const erreursTrouvees = validerUtilisateur(form, {
      creation: !enCours,
      emailsPris: utilisateurs.filter((u) => u.id !== enCours?.id).map((u) => u.email),
    })
    setErreurs(erreursTrouvees)
    if (Object.keys(erreursTrouvees).length > 0) return

    const { prenom, nom, email, motDePasse, actif, roles: rolesChoisis } = form
    const donnees = { prenom, nom, email, actif, roles: rolesChoisis }

    setEnregistrement(true)
    try {
      if (enCours) {
        const modifie = await modifierUtilisateur(enCours.id, donnees)
        setUtilisateurs(utilisateurs.map((u) => (u.id === modifie.id ? modifie : u)))
        setMessage({ type: 'success', texte: `Le compte de ${nomComplet(modifie)} a été modifié.` })
      } else {
        const nouveau = await ajouterUtilisateur({ ...donnees, motDePasse })
        setUtilisateurs([...utilisateurs, nouveau])
        setMessage({ type: 'success', texte: `Le compte de ${nomComplet(nouveau)} a été créé.` })
      }
      setModalOuverte(false)
    } catch (err) {
      setErreurs({ envoi: err.message })
    } finally {
      setEnregistrement(false)
    }
  }

  async function basculerActivation(u) {
    setActivationEnCours(u.id)
    try {
      const modifie = await changerActivation(u, !u.actif)
      setUtilisateurs((liste) => liste.map((x) => (x.id === modifie.id ? modifie : x)))
      setMessage({
        type: 'success',
        texte: `Le compte de ${nomComplet(modifie)} a été ${modifie.actif ? 'activé' : 'désactivé'}.`,
      })
    } catch (err) {
      setMessage({ type: 'error', texte: err.message })
    } finally {
      setActivationEnCours(null)
    }
  }

  const lignes = utilisateurs.map((u) => ({
    id: u.id,
    nomComplet: nomComplet(u),
    email: u.email,
    rolesResume: u.roles.map(libelleRole).join(', ') || 'Aucun rôle',
    etat: (
      <div className="flex items-center gap-3">
        <span
          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            u.actif ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'
          }`}
        >
          {u.actif ? 'Actif' : 'Inactif'}
        </span>
        {!estMoi(u) && (
          <button
            type="button"
            onClick={() => basculerActivation(u)}
            disabled={activationEnCours !== null}
            aria-label={`${u.actif ? 'Désactiver' : 'Activer'} le compte de ${nomComplet(u)}`}
            className="text-univ hover:underline disabled:opacity-60"
          >
            {u.actif ? 'Désactiver' : 'Activer'}
          </button>
        )}
      </div>
    ),
  }))

  const nbActifs = utilisateurs.filter((u) => u.actif).length

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-univ">Utilisateurs</h1>
          <p className="text-sm text-slate-500">
            {utilisateurs.length} compte(s) · {nbActifs} actif(s)
          </p>
        </div>
        <Button onClick={ouvrirAjout} disabled={chargement}>+ Ajouter un utilisateur</Button>
      </div>

      {message && <Alert type={message.type}>{message.texte}</Alert>}

      {chargement ? (
        <p className="text-slate-500">Chargement...</p>
      ) : (
        <Table columns={COLONNES} rows={lignes} onEdit={ouvrirModification} />
      )}

      {/* Fenêtre d'ajout / modification */}
      <Modal
        open={modalOuverte}
        onClose={() => setModalOuverte(false)}
        title={enCours ? "Modifier l'utilisateur" : 'Ajouter un utilisateur'}
      >
        <form onSubmit={enregistrer} className="space-y-4" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Prénom" value={form.prenom} onChange={changerChamp('prenom')} error={erreurs.prenom} />
            <Input label="Nom" value={form.nom} onChange={changerChamp('nom')} error={erreurs.nom} />
          </div>
          <Input label="Email" type="email" value={form.email} onChange={changerChamp('email')} error={erreurs.email} />
          {!enCours && (
            <Input
              label="Mot de passe (8 caractères minimum)"
              type="password"
              value={form.motDePasse}
              onChange={changerChamp('motDePasse')}
              error={erreurs.motDePasse}
            />
          )}

          <fieldset>
            <legend className="block text-sm font-medium text-slate-700 mb-1">Rôles</legend>
            <div className="space-y-1">
              {roles.map((role) => (
                <label key={role} className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.roles.includes(role)}
                    onChange={() => basculerRole(role)}
                    disabled={estMoi(enCours) && role === 'admin_systeme'}
                  />
                  {libelleRole(role)}
                </label>
              ))}
            </div>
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
    </div>
  )
}
