// Statuts d'une version du planning : libellé et couleur affichés
export const STATUTS_VERSION = {
  brouillon: { libelle: 'Brouillon', style: 'bg-slate-200 text-slate-700' },
  en_validation: { libelle: 'En validation', style: 'bg-amber-100 text-amber-800' },
  valide: { libelle: 'Validé', style: 'bg-blue-100 text-blue-800' },
  refuse: { libelle: 'Refusé', style: 'bg-red-100 text-red-800' },
  publie: { libelle: 'Publié', style: 'bg-green-100 text-green-800' },
  archive: { libelle: 'Archivé', style: 'bg-slate-200 text-slate-700' },
}

const STATUTS_API = {
  DRAFT: 'brouillon',
  SUBMITTED: 'en_validation',
  APPROVED: 'valide',
  REJECTED: 'refuse',
  PUBLISHED: 'publie',
  ARCHIVED: 'archive',
}

// Statut du backend ('DRAFT') -> statut de l'interface ('brouillon')
export function statutDepuisApi(statut) {
  return STATUTS_API[statut]
}
