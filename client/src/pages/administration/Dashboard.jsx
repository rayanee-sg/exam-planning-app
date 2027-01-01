import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getDashboard } from '../../services/dashboardService'
import { useAuth } from '../../context/AuthContext'
import { LIBELLES_NIVEAUX } from '../../utils/niveaux'
import Button from '../../components/ui/Button'
import Alert from '../../components/ui/Alert'
import logo from '../../assets/logo-univ.png'

const STATUTS = {
  brouillon: { libelle: 'Brouillon', style: 'bg-slate-200 text-slate-700' },
  en_validation: { libelle: 'En validation', style: 'bg-amber-100 text-amber-800' },
  valide: { libelle: 'Validé', style: 'bg-blue-100 text-blue-800' },
  refuse: { libelle: 'Refusé', style: 'bg-red-100 text-red-800' },
  publie: { libelle: 'Publié', style: 'bg-green-100 text-green-800' },
  archive: { libelle: 'Archivé', style: 'bg-slate-200 text-slate-700' },
}

const RACCOURCIS = [
  { chemin: '/sessions', titre: 'Sessions', texte: 'Périodes, créneaux et règles' },
  { chemin: '/epreuves', titre: 'Épreuves', texte: 'Créer et placer les épreuves' },
  { chemin: '/calendrier', titre: 'Calendrier', texte: 'Vue agenda du planning' },
  { chemin: '/conflits', titre: 'Conflits', texte: 'Alertes à corriger' },
  { chemin: '/documents', titre: 'Documents', texte: 'Convocations et exports' },
  { chemin: '/versions', titre: 'Versions', texte: 'Historique des modifications' },
]

function Carte({ icone, titre, valeur, alerte = false }) {
  return (
    <div className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{titre}</p>
        <span className="text-xl" aria-hidden="true">{icone}</span>
      </div>
      <p className={`mt-2 text-3xl font-bold ${alerte ? 'text-red-600' : 'text-slate-800'}`}>
        {valeur}
      </p>
    </div>
  )
}

function Barre({ placees, total }) {
  const pct = total === 0 ? 0 : Math.round((placees / total) * 100)
  return (
    <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
      <div
        className={`h-full rounded-full ${pct === 100 ? 'bg-green-600' : 'bg-blue-700'}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const [donnees, setDonnees] = useState(null)
  const [erreur, setErreur] = useState('')

  useEffect(() => {
    getDashboard()
      .then(setDonnees)
      .catch((err) => setErreur(err.message))
  }, [])

  if (erreur) return <Alert type="error">{erreur}</Alert>
  if (!donnees) return <p className="text-slate-500">Chargement...</p>

  const statut = STATUTS[donnees.version?.statut]
  const total = donnees.epreuvesPlacees + donnees.epreuvesNonPlacees
  const pourcentage = total === 0 ? 0 : Math.round((donnees.epreuvesPlacees / total) * 100)
  const dateDuJour = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <div className="space-y-6">
      {/* Bannière */}
      <div className="rounded-2xl bg-blue-900 text-white p-6 flex flex-wrap items-center gap-5">
        <img
          src={logo}
          alt="Université de Béjaïa"
          className="h-16 w-16 rounded-full bg-white p-1 object-contain"
        />
        <div className="flex-1 min-w-[220px]">
          <p className="text-sm text-blue-200">Université de Béjaïa – Abderrahmane Mira</p>
          <h1 className="text-2xl font-bold">Bonjour, {user?.nom}</h1>
          <p className="text-sm text-blue-200 capitalize">{dateDuJour}</p>
        </div>
        <div className="text-right">
          <p className="font-medium">{donnees.session?.nom ?? 'Aucune session'}</p>
          {statut ? (
            <span className={`inline-block mt-1 rounded-full px-3 py-1 text-sm font-medium ${statut.style}`}>
              Version {donnees.version.numero} · {statut.libelle}
            </span>
          ) : (
            <span className="text-sm text-blue-200">Aucune version du planning</span>
          )}
        </div>
      </div>

      {/* Alerte conflits */}
      {donnees.conflits > 0 && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 text-red-800 px-4 py-3 flex flex-wrap items-center justify-between gap-2"
        >
          <span>
            <strong>{donnees.conflits} conflits</strong> doivent être corrigés avant la soumission à la validation.
          </span>
          <Link to="/conflits" className="font-medium underline hover:no-underline">
            Voir les conflits
          </Link>
        </div>
      )}

      {/* Cartes */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Carte icone="✅" titre="Épreuves placées" valeur={donnees.epreuvesPlacees} />
        <Carte
          icone="⏳"
          titre="Épreuves non placées"
          valeur={donnees.epreuvesNonPlacees}
          alerte={donnees.epreuvesNonPlacees > 0}
        />
        <Carte
          icone="⚠️"
          titre="Conflits ouverts"
          valeur={donnees.conflits}
          alerte={donnees.conflits > 0}
        />
        <Carte
          icone="⏱️"
          titre="Dernière génération"
          valeur={donnees.dureeGenerationSecondes === null ? '—' : `${donnees.dureeGenerationSecondes} s`}
        />
      </div>

      {/* Avancement global et par niveau */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-slate-700">Avancement du planning</span>
            <span className="text-slate-500">
              {donnees.epreuvesPlacees} / {total} épreuves ({pourcentage} %)
            </span>
          </div>
          <div className="mt-3">
            <Barre placees={donnees.epreuvesPlacees} total={total} />
          </div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm">
          <p className="font-medium text-slate-700 mb-3">
            Avancement par niveau
            {donnees.niveauxFictifs && (
              <span className="ml-2 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs text-amber-800">
                Données de test
              </span>
            )}
          </p>
          <ul className="space-y-3">
            {donnees.parNiveau.map((n) => (
              <li key={n.niveau}>
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="text-slate-700">
                    {n.niveau} <span className="text-slate-400">· {LIBELLES_NIVEAUX[n.niveau]}</span>
                  </span>
                  <span className="text-slate-500">
                    {n.placees} / {n.total}
                  </span>
                </div>
                <Barre placees={n.placees} total={n.total} />
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Actions */}
      <div>
        <div className="flex flex-wrap gap-3">
          <Button disabled>Générer le planning</Button>
          <Button variant="secondary" disabled>
            Soumettre à validation
          </Button>
        </div>
        <p className="mt-2 text-sm text-slate-500">
          Ces actions seront activées quand le moteur de planification sera relié.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Raccourcis */}
        <div className="lg:col-span-2">
          <h2 className="text-lg font-semibold text-slate-800 mb-3">Accès rapide</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {RACCOURCIS.map((r) => (
              <Link
                key={r.chemin}
                to={r.chemin}
                className="rounded-xl bg-white border border-slate-200 p-4 shadow-sm hover:border-blue-400 hover:shadow transition"
              >
                <p className="font-medium text-blue-800">{r.titre}</p>
                <p className="text-sm text-slate-500">{r.texte}</p>
              </Link>
            ))}
          </div>
        </div>

        {/* Activité récente */}
        <div>
          <h2 className="text-lg font-semibold text-slate-800 mb-3">Activité récente</h2>
          <ul className="rounded-xl bg-white border border-slate-200 divide-y divide-slate-100 shadow-sm">
            {donnees.activite.length === 0 && (
              <li className="px-4 py-3 text-sm text-slate-500">Aucune activité enregistrée.</li>
            )}
            {donnees.activite.map((a) => (
              <li key={a.id} className="px-4 py-3">
                <p className="text-sm text-slate-700">{a.texte}</p>
                <p className="text-xs text-slate-400">{a.date}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}