import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { accueilPour } from '../utils/roles'
import logo from '../assets/logo-univ.png'

export default function Login() {
  const { user, login } = useAuth()
  const navigate = useNavigate()

  const [identifiant, setIdentifiant] = useState('')
  const [motDePasse, setMotDePasse] = useState('')
  const [afficher, setAfficher] = useState(false)
  const [erreur, setErreur] = useState('')
  const [chargement, setChargement] = useState(false)

  // Déjà connecté : on renvoie vers son espace
  if (user) return <Navigate to={accueilPour(user.roles)} replace />

  async function handleSubmit(e) {
    e.preventDefault()
    setErreur('')

    if (!identifiant.trim() || !motDePasse) {
      setErreur('Veuillez remplir tous les champs.')
      return
    }

    setChargement(true)
    try {
      const utilisateur = await login(identifiant.trim(), motDePasse)
      navigate(accueilPour(utilisateur.roles), { replace: true })
    } catch (err) {
      setErreur(err.message)
    } finally {
      setChargement(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-univ-light px-4 py-8">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border-t-4 border-univ p-8">
        <div className="text-center mb-8">
          <img
            src={logo}
            alt="Université de Béjaïa"
            className="h-24 w-auto mx-auto mb-4"
          />
          <h1 className="text-3xl font-bold text-univ">ExamPlan</h1>
          <p className="text-slate-500 mt-1">Gestion des plannings d'examens</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div>
            <label htmlFor="identifiant" className="block text-sm font-medium text-slate-700 mb-1">
              Identifiant
            </label>
            <input
              id="identifiant"
              type="text"
              autoComplete="username"
              value={identifiant}
              onChange={(e) => setIdentifiant(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-univ focus:border-univ"
            />
          </div>

          <div>
            <label htmlFor="motDePasse" className="block text-sm font-medium text-slate-700 mb-1">
              Mot de passe
            </label>
            <div className="relative">
              <input
                id="motDePasse"
                type={afficher ? 'text' : 'password'}
                autoComplete="current-password"
                value={motDePasse}
                onChange={(e) => setMotDePasse(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 pr-20 focus:outline-none focus:ring-2 focus:ring-univ focus:border-univ"
              />
              <button
                type="button"
                onClick={() => setAfficher(!afficher)}
                className="absolute inset-y-0 right-0 px-3 text-sm text-univ hover:underline"
              >
                {afficher ? 'Masquer' : 'Afficher'}
              </button>
            </div>
          </div>

          {erreur && (
            <div role="alert" className="rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2">
              {erreur}
            </div>
          )}

          <button
            type="submit"
            disabled={chargement}
            className="w-full rounded-lg bg-univ text-white font-medium py-2.5 hover:bg-univ-dark disabled:opacity-60 disabled:cursor-not-allowed transition"
          >
            {chargement ? 'Connexion...' : 'Se connecter'}
          </button>
        </form>
      </div>

      <p className="text-xs text-slate-500 mt-6">
        © 2026 ExamPlan · Université de Béjaïa
      </p>
    </div>
  )
}