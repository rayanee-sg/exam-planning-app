// Valide le formulaire d'un utilisateur. Renvoie les erreurs ({} si tout est bon).
// creation    : le mot de passe n'est demandé qu'à la création
// emailsPris  : emails des autres utilisateurs (un email ne sert qu'une fois)
export function validerUtilisateur(
  { prenom, nom, email, motDePasse },
  { creation = false, emailsPris = [] } = {}
) {
  const erreurs = {}

  if (!prenom?.trim()) erreurs.prenom = 'Le prénom est obligatoire.'
  if (!nom?.trim()) erreurs.nom = 'Le nom est obligatoire.'

  const adresse = (email ?? '').trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adresse)) {
    erreurs.email = "L'email n'est pas valide (exemple : nom@univ-bejaia.dz)."
  } else if (emailsPris.some((e) => e.toLowerCase() === adresse)) {
    erreurs.email = 'Un utilisateur a déjà cet email.'
  }

  // Mêmes limites que le backend
  const longueur = (motDePasse ?? '').length
  if (creation && (longueur < 8 || longueur > 128)) {
    erreurs.motDePasse = 'Le mot de passe doit contenir entre 8 et 128 caractères.'
  }

  return erreurs
}
