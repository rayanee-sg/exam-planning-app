import { describe, it, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import Button from './Button'
import Alert from './Alert'
import Table from './Table'
import Modal from './Modal'

// renderToStaticMarkup transforme un composant en HTML (pas besoin de navigateur)
describe('Composants UI', () => {
  it('Button danger a la couleur rouge', () => {
    const html = renderToStaticMarkup(<Button variant="danger">Supprimer</Button>)
    expect(html).toContain('bg-red-600')
    expect(html).toContain('Supprimer')
  })

  it('Alert de type error est annoncée comme une alerte', () => {
    const html = renderToStaticMarkup(<Alert type="error">Salle trop petite</Alert>)
    expect(html).toContain('role="alert"')
  })

  it('Table affiche "Aucune donnée" quand la liste est vide', () => {
    const html = renderToStaticMarkup(<Table columns={[{ key: 'nom', label: 'Nom' }]} rows={[]} />)
    expect(html).toContain('Aucune donnée')
  })

  it('Table affiche les lignes et les boutons d\'action', () => {
    const html = renderToStaticMarkup(
      <Table
        columns={[{ key: 'nom', label: 'Nom' }]}
        rows={[{ id: 1, nom: 'Amphi A' }]}
        onEdit={() => {}}
        onDelete={() => {}}
      />
    )
    expect(html).toContain('Amphi A')
    expect(html).toContain('Modifier')
    expect(html).toContain('Supprimer')
  })

  it('Modal fermée n\'affiche rien', () => {
    const html = renderToStaticMarkup(
      <Modal open={false} onClose={() => {}} title="Ajouter">contenu</Modal>
    )
    expect(html).toBe('')
  })
})