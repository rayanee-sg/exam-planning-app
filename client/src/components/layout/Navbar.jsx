import { useAuth } from '../../context/AuthContext'

export default function Navbar({ onMenu }) {
  const { user, logout } = useAuth()

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 print:hidden">
      <button
        onClick={onMenu}
        aria-label="Ouvrir le menu"
        className="md:hidden rounded-lg px-3 py-2 text-xl text-slate-700 hover:bg-slate-100"
      >
        ☰
      </button>

      <div className="hidden md:block" />

      <div className="flex items-center gap-4">
        <div className="text-right">
          <p className="text-sm font-medium text-slate-800">{user?.nom}</p>
          <p className="text-xs text-slate-500">{user?.roles.join(', ')}</p>
        </div>
        <button
          onClick={logout}
          className="rounded-lg bg-slate-800 text-white text-sm px-3 py-2 hover:bg-slate-900"
        >
          Se déconnecter
        </button>
      </div>
    </header>
  )
}