const BASE = import.meta.env.VITE_API_URL || '/api'

export async function api(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token')

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body ? JSON.stringify(body) : undefined,
  })

  // 204 No Content : pas de corps à lire
  const data = res.status === 204 ? {} : await res.json().catch(() => ({}))

  if (res.status === 401 && path !== '/auth/login') {
    localStorage.clear()
    window.location.href = '/login'
  }
  if (!res.ok) {
    const message =
      (typeof data.error === 'string' && data.error) ||
      (typeof data.message === 'string' && data.message) ||
      'Une erreur est survenue'
    throw new Error(message)
  }
  return data
}