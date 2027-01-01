import { ROLE_PRIORITE } from './roles'

const MENUS = {
  admin_systeme: [
    { chemin: '/utilisateurs', libelle: 'Utilisateurs', icone: '👥', groupe: 'Administration' },
  ],
  administration: [
    { chemin: '/dashboard', libelle: 'Tableau de bord', icone: '🏠', groupe: 'Principal' },
    { chemin: '/sessions', libelle: 'Sessions', icone: '📅', groupe: 'Planification' },
    { chemin: '/epreuves', libelle: 'Épreuves', icone: '📝', groupe: 'Planification' },
    { chemin: '/calendrier', libelle: 'Calendrier', icone: '🗓️', groupe: 'Planification' },
    { chemin: '/conflits', libelle: 'Conflits', icone: '⚠️', groupe: 'Planification' },
    { chemin: '/documents', libelle: 'Documents', icone: '📄', groupe: 'Suivi' },
    { chemin: '/versions', libelle: 'Versions', icone: '🕘', groupe: 'Suivi' },
    { chemin: '/salles', libelle: 'Salles', icone: '🏫', groupe: 'Référentiel' },
  ],
  resp_dept: [
    { chemin: '/departement', libelle: 'Mon département', icone: '🏛️', groupe: 'Département' },
  ],
  enseignant: [
    { chemin: '/mes-surveillances', libelle: 'Mes surveillances', icone: '👁️', groupe: 'Mes espaces' },
    { chemin: '/mes-indisponibilites', libelle: 'Mes indisponibilités', icone: '🚫', groupe: 'Mes espaces' },
  ],
  etudiant: [
    { chemin: '/mes-examens', libelle: 'Mes examens', icone: '🎓', groupe: 'Mes espaces' },
  ],
}

const ACTIONS_RAPIDES = {
  administration: [
    { chemin: '/epreuves', libelle: 'Nouvelle épreuve', icone: '➕' },
    { chemin: '/conflits', libelle: 'Voir les conflits', icone: '⚠️' },
    { chemin: '/documents', libelle: 'Exporter le planning', icone: '⬇️' },
  ],
  admin_systeme: [
    { chemin: '/utilisateurs', libelle: 'Gérer les comptes', icone: '👥' },
  ],
}

// Liens d'une personne : ceux de tous ses rôles, sans doublon
export function menuPour(roles = []) {
  const liens = []
  for (const role of ROLE_PRIORITE) {
    if (!roles.includes(role)) continue
    for (const lien of MENUS[role] || []) {
      if (!liens.some((l) => l.chemin === lien.chemin)) liens.push(lien)
    }
  }
  return liens
}

// Mêmes liens, regroupés par thème : [{ nom, liens }]
export function groupesPour(roles = []) {
  const groupes = []
  for (const lien of menuPour(roles)) {
    let groupe = groupes.find((g) => g.nom === lien.groupe)
    if (!groupe) {
      groupe = { nom: lien.groupe, liens: [] }
      groupes.push(groupe)
    }
    groupe.liens.push(lien)
  }
  return groupes
}

// Boutons d'accès rapide d'une personne, sans doublon
export function actionsPour(roles = []) {
  const actions = []
  for (const role of ROLE_PRIORITE) {
    if (!roles.includes(role)) continue
    for (const action of ACTIONS_RAPIDES[role] || []) {
      if (!actions.some((a) => a.chemin === action.chemin)) actions.push(action)
    }
  }
  return actions
}