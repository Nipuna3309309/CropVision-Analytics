import { useState, useEffect } from 'react'
import Sidebar from './components/Sidebar'
import DashboardPage from './pages/DashboardPage'
import YieldAnalyticsPage from './pages/YieldAnalyticsPage'
import ComparisonPage from './pages/ComparisonPage'
import DataTablePage from './pages/DataTablePage'
import ChatbotPage from './pages/ChatbotPage'

const API = 'http://localhost:8001/api'

function App() {
  const [activePage, setActivePage] = useState('dashboard')
  const [filters, setFilters] = useState({
    region: '', crop: '', soil_type: '', weather: '',
    fertilizer: '', irrigation: '',
  })
  const [filterOptions, setFilterOptions] = useState(null)

  // Load filter options from summary endpoint on mount
  useEffect(() => {
    fetch(`${API}/summary`)
      .then(r => r.json())
      .then(data => {
        setFilterOptions({
          regions: data.unique_regions || [],
          crops: data.unique_crops || [],
          soils: data.unique_soils || [],
          weather: data.unique_weather || [],
        })
      })
      .catch(err => console.error('Failed to load filter options:', err))
  }, [])

  return (
    <div className="app-layout">
      <Sidebar activePage={activePage} onPageChange={setActivePage} />
      <main className="main-content">
        {activePage === 'dashboard' && (
          <DashboardPage filters={filters} onFilterChange={setFilters} filterOptions={filterOptions} />
        )}
        {activePage === 'yield-analytics' && (
          <YieldAnalyticsPage filters={filters} onFilterChange={setFilters} filterOptions={filterOptions} />
        )}
        {activePage === 'comparison' && (
          <ComparisonPage filterOptions={filterOptions} />
        )}
        {activePage === 'data-table' && (
          <DataTablePage filters={filters} onFilterChange={setFilters} filterOptions={filterOptions} />
        )}
        {activePage === 'chatbot' && (
          <ChatbotPage onNavigate={setActivePage} />
        )}
      </main>
    </div>
  )
}

export default App
