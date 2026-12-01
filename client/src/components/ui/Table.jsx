// Tableau de données avec boutons Modifier et Supprimer
// columns : [{ key: 'nom', label: 'Nom' }, ...]
// rows    : [{ id: 1, nom: 'Salle A' }, ...]  (chaque ligne doit avoir un id)
export default function Table({ columns, rows, onEdit, onDelete }) {
  const avecActions = Boolean(onEdit || onDelete)

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full text-sm">
        <thead className="bg-univ-light text-left text-univ">
          <tr>
            {columns.map((col) => (
              <th key={col.key} className="px-4 py-3 font-semibold">
                {col.label}
              </th>
            ))}
            {avecActions && <th className="px-4 py-3 text-right font-semibold">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length + (avecActions ? 1 : 0)}
                className="px-4 py-6 text-center text-slate-500"
              >
                Aucune donnée
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={row.id} className="border-t border-slate-100 hover:bg-slate-50">
                {columns.map((col) => (
                  <td key={col.key} className="px-4 py-3 text-slate-700">
                    {row[col.key]}
                  </td>
                ))}
                {avecActions && (
                  <td className="px-4 py-3 text-right space-x-3">
                    {onEdit && (
                      <button
                        type="button"
                        onClick={() => onEdit(row)}
                        className="text-univ hover:underline"
                      >
                        Modifier
                      </button>
                    )}
                    {onDelete && (
                      <button
                        type="button"
                        onClick={() => onDelete(row)}
                        className="text-red-600 hover:underline"
                      >
                        Supprimer
                      </button>
                    )}
                  </td>
                )}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}