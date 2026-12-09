import { useState } from 'react'

import Sidebar from './components/Sidebar'
import Topbar from './components/Topbar'
import Dashboard from './pages/Dashboard'

function App() {
  const [activePage, setActivePage] = useState('Overview')

  return (
    <div className="flex min-h-screen bg-[#F5F7FA]">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
      />

      <main className="min-w-0 flex-1">
        <Topbar title={activePage} />

        {activePage === 'Overview' ? (
          <Dashboard />
        ) : (
          <div className="p-8">
            <div className="rounded-xl border border-slate-200 bg-white p-8">
              <h2 className="text-xl font-semibold text-slate-800">
                {activePage}
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                This section will be developed in a future iteration.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

export default App