// Date du jour 'AAAA-MM-JJ', à l'heure de l'ordinateur
export function aujourdHui(maintenant = new Date()) {
  const deux = (n) => String(n).padStart(2, '0')
  return `${maintenant.getFullYear()}-${deux(maintenant.getMonth() + 1)}-${deux(maintenant.getDate())}`
}

// Valide une indisponibilité. Renvoie les erreurs ({} si tout est bon).
export function validerIndisponibilite({ date, debut, fin, motif }, jour = aujourdHui()) {
  const erreurs = {}

  if (!date) erreurs.date = 'La date est obligatoire.'
  else if (date < jour) erreurs.date = 'La date ne peut pas être dans le passé.'

  if (!debut) erreurs.debut = "L'heure de début est obligatoire."
  if (!fin) erreurs.fin = "L'heure de fin est obligatoire."
  else if (debut && fin <= debut) erreurs.fin = "L'heure de fin doit être après l'heure de début."

  if (!motif?.trim()) erreurs.motif = 'Le motif est obligatoire.'
  else if (motif.trim().length > 255) erreurs.motif = 'Le motif ne doit pas dépasser 255 caractères.'

  return erreurs
}
