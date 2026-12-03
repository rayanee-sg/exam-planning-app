// Valide les champs d'une épreuve avant enregistrement.
// Renvoie un objet d'erreurs ({} si tout est valide).
export function validerEpreuve({ module, promo, date, debut, fin, salles }) {
  const erreurs = {}

  if (!module || !module.trim()) {
    erreurs.module = 'Le module est obligatoire.'
  }

  if (!promo || !promo.trim()) {
    erreurs.promo = 'La promotion est obligatoire.'
  }

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    erreurs.date = 'La date est obligatoire.'
  }

  const formatHeure = /^\d{2}:\d{2}$/
  if (!debut || !fin || !formatHeure.test(debut) || !formatHeure.test(fin)) {
    erreurs.horaire = 'Les heures de début et de fin sont obligatoires.'
  } else if (debut >= fin) {
    erreurs.horaire = "L'heure de fin doit être après l'heure de début."
  }

  if (!Array.isArray(salles) || salles.length === 0) {
    erreurs.salles = 'Ajoutez au moins une salle.'
    return erreurs
  }

  const nomsVus = new Set()
  for (let i = 0; i < salles.length; i++) {
    const s = salles[i]
    const nomSalle = (s.salle || '').trim()
    const groupes = Array.isArray(s.groupes)
      ? s.groupes.filter(Boolean)
      : String(s.groupes || '')
          .split(',')
          .map((g) => g.trim())
          .filter(Boolean)
    const surveillants = Array.isArray(s.surveillants)
      ? s.surveillants.filter(Boolean)
      : String(s.surveillants || '')
          .split(',')
          .map((sv) => sv.trim())
          .filter(Boolean)
    const effectif = Number(s.effectif)

    if (!nomSalle) {
      erreurs.salles = `Salle ${i + 1} : le nom de la salle est obligatoire.`
      break
    }
    const cleSalle = nomSalle.toLowerCase()
    if (nomsVus.has(cleSalle)) {
      erreurs.salles = `La salle « ${nomSalle} » est sélectionnée deux fois.`
      break
    }
    nomsVus.add(cleSalle)

    if (groupes.length === 0) {
      erreurs.salles = `Salle ${nomSalle} : indiquez au moins un groupe.`
      break
    }
    if (!Number.isInteger(effectif) || effectif <= 0) {
      erreurs.salles = `Salle ${nomSalle} : l'effectif doit être un entier positif.`
      break
    }
    if (surveillants.length === 0) {
      erreurs.salles = `Salle ${nomSalle} : indiquez au moins un surveillant.`
      break
    }
  }

  return erreurs
}
