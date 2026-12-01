import { NavLink } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { menuPour } from '../../utils/menus'

export default function Sidebar({ ouvert, onFermer }) {
  const { user } = useAuth()
  const liens = menuPour(user?.roles)

  return (
    <>
      {ouvert && (
        <div
          className="fixed inset-0 bg-black/40 z-20 md:hidden"
          onClick={onFermer}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-30 w-64 bg-blue-900 text-white transform transition-transform md:static md:translate-x-0 ${
          ouvert ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-6 py-5 text-2xl font-bold border-b border-blue-800">
          ExamPlan
        </div>

        <nav className="p-3 space-y-1">
          {liens.map((lien) => (
            <NavLink
              key={lien.chemin}
              to={lien.chemin}
              onClick={onFermer}
              className={({ isActive }) =>
                `block rounded-lg px-4 py-2 transition ${
                  isActive
                    ? 'bg-white text-blue-900 font-medium'
                    : 'text-blue-100 hover:bg-blue-800'
                }`
              }
            >
              {lien.libelle}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  )
}