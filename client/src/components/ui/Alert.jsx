// Message d'erreur, de succès ou d'information
const STYLES = {
  error: 'bg-red-50 border-red-200 text-red-700',
  success: 'bg-green-50 border-green-200 text-green-700',
  info: 'bg-univ-light border-blue-200 text-univ',
}

export default function Alert({ type = 'info', children }) {
  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      className={`rounded-lg border px-3 py-2 text-sm ${STYLES[type] || STYLES.info}`}
    >
      {children}
    </div>
  )
}