// Deux épreuves se chevauchent si l'une commence avant la fin de l'autre
// et finit après le début de l'autre. Les heures sont en minutes (ex : 8h = 480).
export function overlaps(startA, endA, startB, endB) {
  return startA < endB && startB < endA;
}