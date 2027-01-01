import { Routes, Route, Navigate } from 'react-router-dom'
import ProtectedRoute from './routes/ProtectedRoute'
import AppLayout from './components/layout/AppLayout'
import Login from './pages/Login'
import Placeholder from './pages/Placeholder'
import Utilisateurs from './pages/admin/Utilisateurs'
import Dashboard from './pages/administration/Dashboard'
import Salles from './pages/Salles'
import Sessions from './pages/administration/Sessions'
import Conflits from './pages/administration/Conflits'
import Epreuves from './pages/administration/Epreuves'
import Calendrier from './pages/administration/Calendrier'
import Documents from './pages/administration/Documents'
import Versions from './pages/administration/Versions'
import MesExamens from './pages/etudiant/MesExamens'
import MesSurveillances from './pages/enseignant/MesSurveillances'
import MesIndisponibilites from './pages/enseignant/MesIndisponibilites'
import MonDepartement from './pages/departement/MonDepartement'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      {/* Il faut être connecté, puis les pages s'affichent dans le layout */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route element={<ProtectedRoute roles={['admin_systeme']} />}>
            <Route path="/utilisateurs" element={<Utilisateurs />} />
          </Route>

          <Route element={<ProtectedRoute roles={['administration']} />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/salles" element={<Salles />} />
            <Route path="/sessions" element={<Sessions />} />
            <Route path="/epreuves" element={<Epreuves />} />
            <Route path="/calendrier" element={<Calendrier />} />
            <Route path="/documents" element={<Documents />} />
            <Route path="/versions" element={<Versions />} />
            <Route path="/conflits" element={<Conflits />} />
          </Route>

          <Route element={<ProtectedRoute roles={['resp_dept']} />}>
            <Route path="/departement" element={<MonDepartement />} />
          </Route>

          <Route element={<ProtectedRoute roles={['enseignant']} />}>
            <Route path="/mes-surveillances" element={<MesSurveillances />} />
            <Route path="/mes-indisponibilites" element={<MesIndisponibilites />} />
          </Route>

          <Route element={<ProtectedRoute roles={['etudiant']} />}>
            <Route path="/mes-examens" element={<MesExamens />} />
          </Route>

          <Route path="/acces-refuse" element={<Placeholder titre="Accès refusé" />} />
        </Route>
      </Route>

      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="*" element={<Placeholder titre="Page introuvable" />} />
    </Routes>
  )
}