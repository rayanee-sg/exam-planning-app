import { api } from './api'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'
const attendre = (ms = 300) => new Promise((r) => setTimeout(r, ms))

export function creerService(chemin, donneesTest = []) {
  const items = [...donneesTest]
  let prochainId = Math.max(0, ...items.map((i) => i.id)) + 1

  return {
    async lister() {
      if (USE_MOCK) {
        await attendre()
        return [...items]
      }
      return api(chemin)
    },

    async creer(donnees) {
      if (USE_MOCK) {
        await attendre()
        const nouveau = { ...donnees, id: prochainId++ }
        items.push(nouveau)
        return nouveau
      }
      return api(chemin, { method: 'POST', body: donnees })
    },

    async modifier(id, donnees) {
      if (USE_MOCK) {
        await attendre()
        const i = items.findIndex((x) => x.id === id)
        if (i === -1) throw new Error('Élément introuvable')
        items[i] = { ...items[i], ...donnees }
        return items[i]
      }
      return api(`${chemin}/${id}`, { method: 'PATCH', body: donnees })
    },

    async supprimer(id) {
      if (USE_MOCK) {
        await attendre()
        const i = items.findIndex((x) => x.id === id)
        if (i !== -1) items.splice(i, 1)
        return {}
      }
      return api(`${chemin}/${id}`, { method: 'DELETE' })
    },
  }
}