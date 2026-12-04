import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from './api'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('api error responses', () => {
  it('uses the server error field for readable API errors', async () => {
    vi.stubGlobal('localStorage', { getItem: () => null })
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 403,
        json: async () => ({ error: 'Permission denied' }),
      }),
    )

    await expect(api('/groups')).rejects.toThrow('Permission denied')
  })

  it('falls back to the generic message for non-JSON server errors', async () => {
    vi.stubGlobal('localStorage', { getItem: () => null })
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => {
          throw new Error('not JSON')
        },
      }),
    )

    await expect(api('/groups')).rejects.toThrow('Une erreur est survenue')
  })
})
