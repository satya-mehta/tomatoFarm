import { useState } from 'react'
import Dashboard from './components/Dashboard'
import Sidebar from './components/Sidebar'
import TopBar from './components/TopBar'
import { useSensorData } from './hooks/useSensorData'
import './App.css'

function App() {
  const { readings, connection, lastUpdated, errorMessage } = useSensorData()
  const [activePage, setActivePage] = useState('Dashboard')
  const [menuOpen, setMenuOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const isMobileLayout = window.matchMedia('(max-width: 760px)').matches
  const navigationExpanded = isMobileLayout ? menuOpen : !sidebarCollapsed

  const navigate = (page: string) => {
    setActivePage(page)
    setMenuOpen(false)
  }

  const toggleNavigation = () => {
    if (window.matchMedia('(max-width: 760px)').matches) {
      setMenuOpen((open) => !open)
      return
    }

    setSidebarCollapsed((collapsed) => !collapsed)
  }

  return (
    <div className="app-shell">
      <Sidebar
        activePage={activePage}
        isCollapsed={sidebarCollapsed}
        isOpen={menuOpen}
        onNavigate={navigate}
      />
      {menuOpen && (
        <button
          aria-label="Close navigation"
          className="sidebar-backdrop"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <div className="workspace">
        <TopBar
          connection={connection}
          isNavigationExpanded={navigationExpanded}
          lastUpdated={lastUpdated}
          onMenuClick={toggleNavigation}
        />
        <main className="main-content">
          <Dashboard
            connection={connection}
            errorMessage={errorMessage}
            lastUpdated={lastUpdated}
            readings={readings}
          />
        </main>
      </div>
    </div>
  )
}

export default App
