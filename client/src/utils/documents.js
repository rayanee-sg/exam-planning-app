// Fonctions pures pour préparer les convocations, plans de placement,
// listes d'émargement et exports CSV/Excel.

export function dateFr(iso) {
  return iso ? iso.split('-').reverse().join('/') : ''
}

// Trie les épreuves chronologiquement
function trierChrono(a, b) {
  return `${a.date} ${a.debut}`.localeCompare(`${b.date} ${b.debut}`)
}

// Convocations pour un surveillant donné (une ligne par séance et salle)
export function convocationsSurveillant(epreuves = [], surveillant) {
  const lignes = []
  for (const ep of [...epreuves].sort(trierChrono)) {
    for (const s of ep.salles) {
      if (!surveillant || s.surveillants.includes(surveillant)) {
        lignes.push({
          epreuveId: ep.id,
          date: ep.date,
          debut: ep.debut,
          fin: ep.fin,
          module: ep.module,
          promo: ep.promo,
          salle: s.salle,
          groupes: s.groupes,
          effectif: s.effectif,
        })
      }
    }
  }
  return lignes
}

// Convocations pour une promo et un groupe donné (ex : promo='ING 2', groupe='G1')
export function convocationsGroupe(epreuves = [], promo, groupe) {
  const lignes = []
  for (const ep of [...epreuves].sort(trierChrono)) {
    if (promo && ep.promo !== promo) continue
    for (const s of ep.salles) {
      if (!groupe || s.groupes.includes(groupe)) {
        lignes.push({
          epreuveId: ep.id,
          date: ep.date,
          debut: ep.debut,
          fin: ep.fin,
          module: ep.module,
          promo: ep.promo,
          salle: s.salle,
          groupes: s.groupes,
          effectif: s.effectif,
        })
      }
    }
  }
  return lignes
}

// Génère les places numérotées d'une salle pour le plan de placement et l'émargement.
// Répartit équitablement l'effectif sur les groupes de la salle.
export function genererPlaces(salleObj, capaciteSalle) {
  if (!salleObj) return []
  const effectif = Math.max(0, Number(salleObj.effectif) || 0)
  const groupes = salleObj.groupes?.length ? salleObj.groupes : ['G1']
  const totalPlaces = Math.max(effectif, Number(capaciteSalle) || 0)

  return Array.from({ length: totalPlaces }, (_, index) => {
    const numero = index + 1
    if (index >= effectif) {
      return { numero, code: `P${String(numero).padStart(2, '0')}`, groupe: null, occupee: false }
    }
    const tailleParGroupe = Math.ceil(effectif / groupes.length)
    const idxGroupe = Math.min(Math.floor(index / tailleParGroupe), groupes.length - 1)
    return {
      numero,
      code: `P${String(numero).padStart(2, '0')}`,
      groupe: groupes[idxGroupe],
      occupee: true,
    }
  })
}

function echapperCelluleCsv(valeur) {
  const texte = String(valeur ?? '')
  if (/[;"\r\n]/.test(texte)) {
    return `"${texte.replace(/"/g, '""')}"`
  }
  return texte
}

// Génère un CSV compatible Excel (BOM UTF-8 + séparateur ';')
export function genererCsv(entetes = [], lignes = []) {
  const enteteLigne = entetes.map(echapperCelluleCsv).join(';')
  const corps = lignes.map((ligne) => ligne.map(echapperCelluleCsv).join(';'))
  return `\uFEFF${[enteteLigne, ...corps].join('\r\n')}`
}

export function telechargerCsv(nomFichier, entetes, lignes) {
  const contenu = genererCsv(entetes, lignes)
  const blob = new Blob([contenu], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const lien = document.createElement('a')
  lien.href = url
  lien.download = nomFichier
  lien.click()
  URL.revokeObjectURL(url)
}
