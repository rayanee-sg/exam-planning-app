// Bouton réutilisable : un seul style pour tout le site
const VARIANTES = {
  primary: 'bg-univ text-white hover:bg-univ-dark',
  secondary: 'bg-white text-univ border border-univ hover:bg-univ-light',
  danger: 'bg-red-600 text-white hover:bg-red-700',
}

export default function Button({
  variant = 'primary',
  type = 'button',
  onClick,
  disabled = false,
  children,
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-lg px-4 py-2 text-sm font-medium transition disabled:opacity-60 disabled:cursor-not-allowed ${
        VARIANTES[variant] || VARIANTES.primary
      }`}
    >
      {children}
    </button>
  )
}