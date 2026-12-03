const JOURS_COURTS = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam']

// Convertit 'AAAA-MM-JJ' en objet Date UTC à minuit
function parseUtc(iso) {
  const [annee, mois, jour] = iso.split('-').map(Number)
  return new Date(Date.UTC(annee, mois - 1, jour))
}

// Ajoute n jours à une date 'AAAA-MM-JJ' et renvoie 'AAAA-MM-JJ'
export function ajouterJours(iso, n) {
  const d = parseUtc(iso)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

// Renvoie le samedi ('AAAA-MM-JJ') de la semaine contenant la date donnée
export function debutSemaineSamedi(iso) {
  const d = parseUtc(iso)
  const decalage = (d.getUTCDay() + 1) % 7 // Sam=0, Dim=1, ..., Ven=6
  d.setUTCDate(d.getUTCDate() - decalage)
  return d.toISOString().slice(0, 10)
}

// Formate '2027-01-09' -> '09/01/2027'
export function dateFr(iso) {
  return iso ? iso.split('-').reverse().join('/') : ''
}

// Renvoie les jours d'une semaine à partir d'un samedi (6 jours par défaut : Sam -> Jeu)
export function joursDeLaSemaine(samediIso, nbJours = 6) {
  return Array.from({ length: nbJours }, (_, i) => {
    const date = ajouterJours(samediIso, i)
    const d = parseUtc(date)
    const jourCourt = JOURS_COURTS[d.getUTCDay()]
    return {
      date,
      jourCourt,
      libelle: `${jourCourt} ${date.slice(8, 10)}/${date.slice(5, 7)}`,
    }
  })
}

// Regroupe et trie les créneaux horaires ('08:30-10:00', ...) de la session et des épreuves
export function creneauxUniques(epreuves = [], sessionCreneaux = '') {
  const ensemble = new Set(
    String(sessionCreneaux || '')
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean)
  )
  for (const ep of epreuves) {
    if (ep.debut && ep.fin) ensemble.add(`${ep.debut}-${ep.fin}`)
  }
  return [...ensemble].sort()
}

// Liste triée des samedis de début de semaine qui contiennent au moins une épreuve
export function semainesAvecEpreuves(epreuves = []) {
  return [...new Set(epreuves.map((ep) => debutSemaineSamedi(ep.date)))].sort()
}

// Filtre les épreuves selon la promo, la salle et/ou le surveillant
export function filtrerEpreuves(epreuves = [], { promo = 'toutes', salle = 'toutes', surveillant = 'tous' } = {}) {
  return epreuves.filter((ep) => {
    if (promo !== 'toutes' && ep.promo !== promo) return false
    if (salle !== 'toutes' && !ep.salles.some((s) => s.salle === salle)) return false
    if (surveillant !== 'tous' && !ep.salles.some((s) => s.surveillants.includes(surveillant))) return false
    return true
  })
}
