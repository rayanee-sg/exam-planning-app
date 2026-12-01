import { useId } from 'react'

// Champ de formulaire avec son étiquette et son message d'erreur
export default function Input({ label, value, onChange, type = 'text', error }) {
  const id = useId() // identifiant unique pour relier le label au champ

  return (
    <div>
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-slate-700 mb-1">
          {label}
        </label>
      )}
      <input
        id={id}
        type={type}
        value={value}
        onChange={onChange}
        aria-invalid={Boolean(error)}
        className={`w-full rounded-lg border px-3 py-2 focus:outline-none focus:ring-2 ${
          error
            ? 'border-red-400 focus:ring-red-400'
            : 'border-slate-300 focus:ring-univ focus:border-univ'
        }`}
      />
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  )
}
