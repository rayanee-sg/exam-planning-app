import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import Navbar from './Navbar'

export default function AppLayout() {
  const [menuOuvert, setMenuOuvert] = useState(false)

  return (
    <div className="min-h-screen flex bg-slate-50 print:bg-white">
      <Sidebar ouvert={menuOuvert} onFermer={() => setMenuOuvert(false)} />

      <div className="flex-1 flex flex-col min-w-0">
        <Navbar onMenu={() => setMenuOuvert(true)} />
        <main className="flex-1 p-6 print:p-0">
          <Outlet />
        </main>
      </div>
    </div>
  )
}