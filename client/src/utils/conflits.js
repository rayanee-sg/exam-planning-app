// Détection des conflits d'un planning d'examens.
// Fonctions "pures" : elles reçoivent des données et renvoient un résultat,
// sans appeler le serveur. Faciles à tester, et réutilisables côté backend.
 
// Format d'une épreuve (même structure que le planning papier) :
// {
//   id: 1, module: 'Algo3', promo: 'ING 2',
//   date: '2027-01-12', debut: '12:30', fin: '14:00',
//   salles: [
//     { salle: 'A26', groupes: ['G1', 'G2'], effectif: 70, surveillants: ['M. Larbi', 'Dr Toumi'] },
//   ],
// }
 
// '08:30' -> 510 (minutes depuis minuit)
export function enMinutes(heure) {
  const [h, m] = heure.split(':').map(Number)
  return h * 60 + m
}
 
// Deux épreuves se chevauchent si elles sont le même jour et que l'une
// commence avant la fin de l'autre. Finir à 10h00 et commencer à 10h00 : pas de conflit.
export function seChevauchent(a, b) {
  return (
    a.date === b.date &&
    enMinutes(a.debut) < enMinutes(b.fin) &&
    enMinutes(b.debut) < enMinutes(a.fin)
  )
}
 
// Nombre de jours entre deux dates 'AAAA-MM-JJ'
export function joursEntre(dateA, dateB) {
  const UN_JOUR = 24 * 60 * 60 * 1000
  return Math.abs(Date.parse(dateB) - Date.parse(dateA)) / UN_JOUR
}
 
// Liste des groupes d'une épreuve, ex : ['ING 2-G1', 'ING 2-G2', ...]
function groupesDe(epreuve) {
  return epreuve.salles.flatMap((s) => s.groupes.map((g) => `${epreuve.promo}-${g}`))
}
 
// Renvoie la liste des conflits trouvés : [{ type, message, epreuves: [id, id] }]
// type = 'etudiant' | 'salle' | 'surveillant'
export function detecterConflits(epreuves, capacites = {}, regles = { intervalleMinJours: 2 }) {
  const conflits = []
 
  // 1. Capacité : une salle ne peut pas recevoir plus d'étudiants que de places
  for (const e of epreuves) {
    for (const s of e.salles) {
      const capacite = capacites[s.salle]
      if (capacite !== undefined && s.effectif > capacite) {
        conflits.push({
          type: 'salle',
          message: `${s.salle} : ${s.effectif} étudiants pour ${capacite} places (${e.module})`,
          epreuves: [e.id],
        })
      }
    }
 
    // 2. Un surveillant ne peut pas être dans deux salles de la même épreuve
    const vus = new Set()
    for (const s of e.salles) {
      for (const nom of s.surveillants) {
        if (vus.has(nom)) {
          conflits.push({
            type: 'surveillant',
            message: `${nom} est affecté à deux salles en même temps (${e.module})`,
            epreuves: [e.id],
          })
        }
        vus.add(nom)
      }
    }
  }
 
  // On compare chaque paire d'épreuves une seule fois
  for (let i = 0; i < epreuves.length; i++) {
    for (let j = i + 1; j < epreuves.length; j++) {
      const a = epreuves[i]
      const b = epreuves[j]
      const groupesCommuns = groupesDe(a).filter((g) => groupesDe(b).includes(g))
 
      // 3. Étudiant : une seule épreuve par jour et par groupe
      if (groupesCommuns.length > 0 && a.date === b.date) {
        conflits.push({
          type: 'etudiant',
          message: `${groupesCommuns[0]} a deux épreuves le ${a.date} (${a.module} et ${b.module})`,
          epreuves: [a.id, b.id],
        })
      } else if (groupesCommuns.length > 0 && joursEntre(a.date, b.date) < regles.intervalleMinJours) {
        // 4. Étudiant : intervalle minimal entre deux épreuves d'un même groupe
        conflits.push({
          type: 'etudiant',
          message: `${groupesCommuns[0]} : ${a.module} et ${b.module} à moins de ${regles.intervalleMinJours} jours d'écart`,
          epreuves: [a.id, b.id],
        })
      }
 
      if (!seChevauchent(a, b)) continue
 
      // 5. Salle : une salle ne peut pas accueillir deux épreuves en même temps
      const sallesA = a.salles.map((s) => s.salle)
      for (const s of b.salles) {
        if (sallesA.includes(s.salle)) {
          conflits.push({
            type: 'salle',
            message: `${s.salle} est réservée deux fois le ${a.date} (${a.module} et ${b.module})`,
            epreuves: [a.id, b.id],
          })
        }
      }
 
      // 6. Surveillant : pas dans deux salles à la fois
      const surveillantsA = a.salles.flatMap((s) => s.surveillants)
      for (const nom of new Set(b.salles.flatMap((s) => s.surveillants))) {
        if (surveillantsA.includes(nom)) {
          conflits.push({
            type: 'surveillant',
            message: `${nom} surveille ${a.module} et ${b.module} en même temps`,
            epreuves: [a.id, b.id],
          })
        }
      }
    }
  }
 
  return conflits
}
 
// Mesure le temps d'exécution d'une fonction (indicateur suivi d'une version à l'autre)
export function mesurer(fonction) {
  const debut = performance.now()
  const resultat = fonction()
  const dureeMs = Math.round((performance.now() - debut) * 100) / 100
  return { resultat, dureeMs }
}
 