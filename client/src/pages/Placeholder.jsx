import { useAuth } from '../context/AuthContext'

export default function Placeholder({ titre }) {
  const { user, logout } = useAuth()

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-slate-50">
      <h1 className="text-2xl font-bold text-slate-800">{titre}</h1>
      {user && (
        <p className="text-slate-600">
          Connecté : {user.nom} ({user.roles.join(', ')})
        </p>
      )}
      <button
        onClick={logout}
        className="rounded-lg bg-slate-800 text-white px-4 py-2 hover:bg-slate-900"
      >
        Se déconnecter
      </button>
    </div>
  )
}