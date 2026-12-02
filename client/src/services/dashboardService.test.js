import { describe, it, expect, vi } from 'vitest'

describe('getDashboard', () => {
  it('renvoie les données fictives du tableau de bord', async () => {
    vi.stubEnv('VITE_USE_MOCK', 'true')
    const { getDashboard } = await import('./dashboardService')
    const donnees = await getDashboard()
    expect(donnees.version.statut).toBe('brouillon')
    expect(donnees.conflits).toBe(3)
  })
})