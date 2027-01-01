
export function validerSession({
  nom,
  type,
  date_debut,
  date_fin,
  jours_ouvres,
  creneaux,
  intervalle_min_jours
}) {
  const erreurs = {}

  if (!nom || !nom.trim()) {
    erreurs.nom = 'Le nom est obligatoire.'
  }

  // 'Autre' n'est pas proposé à la création, mais peut déjà exister dans la base
  if (!['S1', 'S2', 'Rattrapage', 'Autre'].includes(type)) {
    erreurs.type = 'Choisissez S1, S2 ou Rattrapage.'
  }

  if (!date_debut || !date_fin) {
    erreurs.dates = 'Les deux dates sont obligatoires.'
  } else if (date_fin < date_debut) {
    erreurs.dates = 'La date de fin doit être après la date de début.'
  }

  if (!jours_ouvres || jours_ouvres.length === 0) {
    erreurs.jours_ouvres = 'Cochez au moins un jour.'
  }

  // Créneaux au format 08:30-10:00, séparés par des virgules
  const liste = (creneaux || '')
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean)

  const formatOk = liste.every(
    (c) =>
      /^\d{2}:\d{2}-\d{2}:\d{2}$/.test(c) &&
      c.slice(0, 5) < c.slice(6)
  )

  if (liste.length === 0 || !formatOk) {
    erreurs.creneaux =
      'Format attendu : 08:30-10:00, 12:30-14:00'
  }

  const intervalle = Number(intervalle_min_jours)

  if (!Number.isInteger(intervalle) || intervalle < 0) {
    erreurs.intervalle_min_jours =
      "L'intervalle doit être un nombre entier positif ou nul."
  }

  return erreurs
}
