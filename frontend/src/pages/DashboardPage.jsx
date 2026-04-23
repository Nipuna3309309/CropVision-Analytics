import { useState, useEffect } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts'
import FilterPanel from '../components/FilterPanel'
import ChartCard from '../components/ChartCard'
import './DashboardPage.css'

const API = 'http://localhost:8001/api'
const COLORS = ['#06b6d4', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#3b82f6', '#f97316']

function buildQuery(filters) {
  const params = new URLSearchParams()
  Object.entries(filters).forEach(([k, v]) => { if (v) params.set(k, v) })
  const qs = params.toString()
  return qs ? `?${qs}` : ''
}

export default function DashboardPage({ filters, onFilterChange, filterOptions }) {
  const [summary, setSummary] = useState(null)
  const [byRegion, setByRegion] = useState([])
  const [byCrop, setByCrop] = useState([])
  const [fertIrri, setFertIrri] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const qs = buildQuery(filters)
    setLoading(true)
    Promise.all([
      fetch(`${API}/summary${qs}`).then(r => r.json()),
      fetch(`${API}/yield-by-region${qs}`).then(r => r.json()),
      fetch(`${API}/yield-by-crop${qs}`).then(r => r.json()),
      fetch(`${API}/fertilizer-irrigation${qs}`).then(r => r.json()),
    ]).then(([sum, region, crop, fi]) => {
      setSummary(sum)
      setByRegion(region)
      setByCrop(crop)
      setFertIrri(fi)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [filters])

  const kpis = summary ? [
    { label: 'Total Records', value: summary.total_records?.toLocaleString(), icon: '📊', color: '#06b6d4' },
    { label: 'Avg Yield', value: `${summary.avg_yield} t/ha`, icon: '🌾', color: '#10b981' },
    { label: 'Avg Rainfall', value: `${summary.avg_rainfall} mm`, icon: '🌧️', color: '#3b82f6' },
    { label: 'Avg Temperature', value: `${summary.avg_temperature}°C`, icon: '🌡️', color: '#f59e0b' },
  ] : []

  // Pie data for crop distribution
  const cropPieData = byCrop.map((c, i) => ({ name: c.name, value: c.count, fill: COLORS[i % COLORS.length] }))

  return (
    <div className="dashboard-page" id="dashboard-page">
      <div className="page-header">
        <h1>📊 Dashboard Overview</h1>
        <p>High-level insights across all crop yield data</p>
      </div>

      <FilterPanel filters={filters} onFilterChange={onFilterChange} options={filterOptions} />

      {/* KPI Cards */}
      <div className="kpi-grid">
        {kpis.map((kpi, i) => (
          <div key={i} className="kpi-card glass-card animate-in" style={{ '--kpi-color': kpi.color }}>
            <div className="kpi-icon-wrap"><span className="kpi-icon">{kpi.icon}</span></div>
            <div className="kpi-info">
              <span className="kpi-value">{loading ? '—' : kpi.value}</span>
              <span className="kpi-label">{kpi.label}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row 1 */}
      <div className="chart-grid-2">
        <ChartCard title="Average Yield by Region" subtitle="Comparison across geographical areas" loading={loading}>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={byRegion} layout="vertical" margin={{ left: 10, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
              <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={{ stroke: '#1e293b' }} />
              <YAxis dataKey="name" type="category" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={{ stroke: '#1e293b' }} width={60} />
              <Tooltip
                contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, color: '#f1f5f9' }}
                formatter={(v) => [`${v} t/ha`, 'Avg Yield']}
              />
              <Bar dataKey="avg_yield" radius={[0, 6, 6, 0]}>
                {byRegion.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Crop Distribution" subtitle="Number of records per crop type" loading={loading}>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={cropPieData}
                cx="50%" cy="50%"
                innerRadius={60} outerRadius={100}
                paddingAngle={3}
                dataKey="value"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
              >
                {cropPieData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
              </Pie>
              <Tooltip
                contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, color: '#f1f5f9' }}
              />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Charts Row 2 */}
      <div className="chart-grid-2">
        <ChartCard title="Fertilizer & Irrigation Impact" subtitle="Average yield by treatment combination" loading={loading}>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={fertIrri} margin={{ left: 10, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
              <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={{ stroke: '#1e293b' }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={{ stroke: '#1e293b' }} />
              <Tooltip
                contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, color: '#f1f5f9' }}
                formatter={(v) => [`${v} t/ha`, 'Avg Yield']}
              />
              <Bar dataKey="avg_yield" radius={[6, 6, 0, 0]}>
                {fertIrri.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Yield by Crop Type" subtitle="Average production per crop" loading={loading}>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={byCrop} margin={{ left: 10, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
              <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={{ stroke: '#1e293b' }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={{ stroke: '#1e293b' }} />
              <Tooltip
                contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, color: '#f1f5f9' }}
                formatter={(v) => [`${v} t/ha`, 'Avg Yield']}
              />
              <Bar dataKey="avg_yield" radius={[6, 6, 0, 0]}>
                {byCrop.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  )
}
