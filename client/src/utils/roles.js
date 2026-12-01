export const ROLE_PRIORITE = [
  'admin_systeme',
  'administration',
  'resp_dept',
  'enseignant',
  'etudiant',
]

const ACCUEIL = {
  admin_systeme: '/utilisateurs',
  administration: '/dashboard',
  resp_dept: '/departement',
  enseignant: '/mes-surveillances',
  etudiant: '/mes-examens',
}

export function accueilPour(roles = []) {
  const role = ROLE_PRIORITE.find((r) => roles.includes(r))
  return ACCUEIL[role] || '/login'
}