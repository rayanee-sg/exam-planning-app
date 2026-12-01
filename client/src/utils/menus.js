import { ROLE_PRIORITE } from './roles'

const MENUS = {
  admin_systeme: [{ chemin: '/utilisateurs', libelle: 'Utilisateurs' }],
  administration: [{ chemin: '/dashboard', libelle: 'Tableau de bord' }],
  resp_dept: [{ chemin: '/departement', libelle: 'Mon département' }],
  enseignant: [{ chemin: '/mes-surveillances', libelle: 'Mes surveillances' }],
  etudiant: [{ chemin: '/mes-examens', libelle: 'Mes examens' }],
}

// Menu d'une personne : les liens de tous ses rôles, sans doublon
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