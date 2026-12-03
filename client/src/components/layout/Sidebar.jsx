import { NavLink, Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { groupesPour, actionsPour } from '../../utils/menus'
import logo from '../../assets/logo-univ.png'

export default function Sidebar({ ouvert, onFermer }) {
  const { user } = useAuth()
  const groupes = groupesPour(user?.roles)
  const actions = actionsPour(user?.roles)

  return (
    <>
      {ouvert && (
        <div
          className="fixed inset-0 bg-black/40 z-20 md:hidden"
          onClick={onFermer}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-30 w-64 bg-blue-900 text-white flex flex-col transform transition-transform md:static md:translate-x-0 print:hidden ${
          ouvert ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-blue-800">
          <img
            src={logo}
            alt="Université de Béjaïa"
            className="h-10 w-10 rounded-full bg-white p-0.5 object-contain"
          />
          <div className="leading-tight">
            <span className="block text-xl font-bold">ExamPlan</span>
            <span className="block text-xs text-blue-200">Univ. de Béjaïa</span>
          </div>
        </div>

        {/* Liens groupés */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-5">
          {groupes.map((groupe) => (
            <div key={groupe.nom}>
              <p className="px-3 mb-1 text-xs font-semibold uppercase tracking-wider text-blue-300">
                {groupe.nom}
              </p>
              <div className="space-y-1">
                {groupe.liens.map((lien) => (
                  <NavLink
                    key={lien.chemin}
                    to={lien.chemin}
                    onClick={onFermer}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-lg px-3 py-2 transition ${
                        isActive
                          ? 'bg-white text-blue-900 font-medium'
                          : 'text-blue-100 hover:bg-blue-800'
                      }`
                    }
                  >
                    <span aria-hidden="true">{lien.icone}</span>
                    {lien.libelle}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* Actions rapides */}
        {actions.length > 0 && (
          <div className="p-3 border-t border-blue-800">
            <p className="px-3 mb-2 text-xs font-semibold uppercase tracking-wider text-blue-300">
              Actions rapides
            </p>
            <div className="space-y-2">
              {actions.map((action) => (
                <Link
                  key={action.chemin + action.libelle}
                  to={action.chemin}
                  onClick={onFermer}
                  className="flex items-center gap-3 rounded-lg bg-blue-700 hover:bg-blue-600 px-3 py-2 text-sm font-medium transition"
                >
                  <span aria-hidden="true">{action.icone}</span>
                  {action.libelle}
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Pied de page */}
        <div className="px-5 py-3 border-t border-blue-800 text-xs text-blue-300">
          ExamPlan · Planification des examens
        </div>
      </aside>
    </>
  )
}