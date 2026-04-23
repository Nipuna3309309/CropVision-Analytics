import { useState, useEffect } from 'react'
import FilterPanel from '../components/FilterPanel'
import './DataTablePage.css'

const API = 'http://localhost:8001/api'

const COLUMNS = [
  { key: 'Region', label: 'Region' },
  { key: 'Soil_Type', label: 'Soil Type' },
  { key: 'Crop', label: 'Crop' },
  { key: 'Rainfall_mm', label: 'Rainfall (mm)', numeric: true },
  { key: 'Temperature_Celsius', label: 'Temp (°C)', numeric: true },
  { key: 'Fertilizer_Used', label: 'Fertilizer', boolean: true },
  { key: 'Irrigation_Used', label: 'Irrigation', boolean: true },
  { key: 'Weather_Condition', label: 'Weather' },
  { key: 'Days_to_Harvest', label: 'Days to Harvest', numeric: true },
  { key: 'Yield_tons_per_hectare', label: 'Yield (t/ha)', numeric: true },
]

function buildQuery(filters) {
  const params = new URLSearchParams()
  Object.entries(filters).forEach(([k, v]) => { if (v) params.set(k, v) })
  const qs = params.toString()
  return qs ? `&${qs}` : ''
}

export default function DataTablePage({ filters, onFilterChange, filterOptions }) {
  const [data, setData] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [sortBy, setSortBy] = useState(null)
  const [sortOrder, setSortOrder] = useState('asc')
  const [loading, setLoading] = useState(true)
  const perPage = 50

  useEffect(() => {
    setLoading(true)
    const filterQs = buildQuery(filters)
    const sortQs = sortBy ? `&sort_by=${sortBy}&sort_order=${sortOrder}` : ''
    fetch(`${API}/data?page=${page}&per_page=${perPage}${sortQs}${filterQs}`)
      .then(r => r.json())
      .then(d => {
        setData(d.data || [])
        setTotal(d.total || 0)
        setTotalPages(d.total_pages || 1)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [page, sortBy, sortOrder, filters])

  // Reset page when filters change
  useEffect(() => { setPage(1) }, [filters])

  const handleSort = (col) => {
    if (sortBy === col) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(col)
      setSortOrder('asc')
    }
  }

  const exportCSV = () => {
    const header = COLUMNS.map(c => c.label).join(',')
    const rows = data.map(row => COLUMNS.map(c => row[c.key]).join(','))
    const csv = [header, ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'crop_yield_data.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="data-table-page" id="data-table-page">
      <div className="page-header">
        <h1>📋 Data Table</h1>
        <p>Browse, sort, and filter the raw crop yield dataset</p>
      </div>

      <FilterPanel filters={filters} onFilterChange={onFilterChange} options={filterOptions} />

      {/* Table Controls */}
      <div className="dt-controls glass-card">
        <div className="dt-info">
          <span className="dt-count">
            Showing <strong>{((page - 1) * perPage) + 1}–{Math.min(page * perPage, total)}</strong> of <strong>{total.toLocaleString()}</strong> records
          </span>
        </div>
        <button className="dt-export-btn" onClick={exportCSV} id="export-csv-btn">
          📥 Export CSV
        </button>
      </div>

      {/* Table */}
      <div className="dt-table-wrap glass-card">
        <table className="dt-table">
          <thead>
            <tr>
              {COLUMNS.map(col => (
                <th key={col.key} onClick={() => handleSort(col.key)} className="dt-th-sortable">
                  {col.label}
                  {sortBy === col.key && (
                    <span className="dt-sort-arrow">{sortOrder === 'asc' ? ' ▲' : ' ▼'}</span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 10 }).map((_, i) => (
                <tr key={i}>
                  {COLUMNS.map(col => (
                    <td key={col.key}><div className="skeleton" style={{ height: 16, width: '80%' }} /></td>
                  ))}
                </tr>
              ))
            ) : (
              data.map((row, i) => (
                <tr key={i} className="dt-row">
                  {COLUMNS.map(col => (
                    <td key={col.key}>
                      {col.boolean ? (
                        <span className={`dt-badge ${row[col.key] ? 'dt-badge-yes' : 'dt-badge-no'}`}>
                          {row[col.key] ? '✓ Yes' : '✕ No'}
                        </span>
                      ) : col.numeric ? (
                        <span className="dt-num">{row[col.key]}</span>
                      ) : (
                        row[col.key]
                      )}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="dt-pagination">
        <button disabled={page <= 1} onClick={() => setPage(1)} className="dt-page-btn">⟨⟨</button>
        <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="dt-page-btn">⟨ Prev</button>
        <span className="dt-page-info">Page {page} of {totalPages}</span>
        <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} className="dt-page-btn">Next ⟩</button>
        <button disabled={page >= totalPages} onClick={() => setPage(totalPages)} className="dt-page-btn">⟩⟩</button>
      </div>
    </div>
  )
}
