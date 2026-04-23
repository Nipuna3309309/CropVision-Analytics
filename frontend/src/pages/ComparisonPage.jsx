import { useState, useEffect } from 'react'
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Legend,
} from 'recharts'
import ChartCard from '../components/ChartCard'
import './ComparisonPage.css'

const API = 'http://localhost:8001/api'

const DIMENSION_MAP = {
  'Region': 'Region',
  'Crop': 'Crop',
  'Soil Type': 'Soil_Type',
  'Weather': 'Weather_Condition',
}

export default function ComparisonPage({ filterOptions }) {
  const [dimension, setDimension] = useState('Region')
  const [valueA, setValueA] = useState('')
  const [valueB, setValueB] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  // Get available values for the selected dimension
  const getValues = () => {
    if (!filterOptions) return []
    switch (dimension) {
      case 'Region': return filterOptions.regions || []
      case 'Crop': return filterOptions.crops || []
      case 'Soil Type': return filterOptions.soils || []
      case 'Weather': return filterOptions.weather || []
      default: return []
    }
  }

  const values = getValues()

  // Auto-select first two values when dimension changes
  useEffect(() => {
    const vals = getValues()
    if (vals.length >= 2) {
      setValueA(vals[0])
      setValueB(vals[1])
    }
  }, [dimension, filterOptions])

  // Fetch comparison data
  useEffect(() => {
    if (!valueA || !valueB || valueA === valueB) return
    setLoading(true)
    const dim = DIMENSION_MAP[dimension]
    fetch(`${API}/comparison?dimension=${dim}&value_a=${valueA}&value_b=${valueB}`)
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false) })
      .catch(() => setLoading(false))
  }, [valueA, valueB, dimension])

  // Build radar data
  const radarData = data ? [
    { metric: 'Yield (t/ha)', A: data.group_a.avg_yield, B: data.group_b.avg_yield },
    { metric: 'Rainfall (mm)', A: data.group_a.avg_rainfall / 10, B: data.group_b.avg_rainfall / 10 },
    { metric: 'Temp (°C)', A: data.group_a.avg_temperature, B: data.group_b.avg_temperature },
    { metric: 'Harvest (days)', A: data.group_a.avg_days_harvest / 10, B: data.group_b.avg_days_harvest / 10 },
    { metric: 'Fertilizer %', A: data.group_a.fertilizer_pct / 10, B: data.group_b.fertilizer_pct / 10 },
    { metric: 'Irrigation %', A: data.group_a.irrigation_pct / 10, B: data.group_b.irrigation_pct / 10 },
  ] : []

  // Build bar comparison data
  const barData = data ? [
    { metric: 'Avg Yield (t/ha)', A: data.group_a.avg_yield, B: data.group_b.avg_yield },
    { metric: 'Avg Rainfall (mm)', A: data.group_a.avg_rainfall, B: data.group_b.avg_rainfall },
    { metric: 'Avg Temp (°C)', A: data.group_a.avg_temperature, B: data.group_b.avg_temperature },
    { metric: 'Avg Harvest (days)', A: data.group_a.avg_days_harvest, B: data.group_b.avg_days_harvest },
  ] : []

  return (
    <div className="comparison-page" id="comparison-page">
      <div className="page-header">
        <h1>⚖️ Comparison View</h1>
        <p>Compare two groups side-by-side across all metrics</p>
      </div>

      {/* Selector Panel */}
      <div className="comp-selector glass-card animate-in">
        <div className="comp-selector-row">
          <div className="comp-select-group">
            <label>Compare By</label>
            <select value={dimension} onChange={e => setDimension(e.target.value)} id="comp-dimension">
              {Object.keys(DIMENSION_MAP).map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div className="comp-select-group comp-vs-group">
            <label>{dimension} A</label>
            <select value={valueA} onChange={e => setValueA(e.target.value)} id="comp-value-a"
              style={{ borderColor: '#06b6d4' }}>
              {values.map(v => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>
          <div className="comp-vs-label">VS</div>
          <div className="comp-select-group comp-vs-group">
            <label>{dimension} B</label>
            <select value={valueB} onChange={e => setValueB(e.target.value)} id="comp-value-b"
              style={{ borderColor: '#8b5cf6' }}>
              {values.map(v => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>
        </div>
      </div>

      {data && !loading && (
        <>
          {/* Summary Cards */}
          <div className="comp-summary-row">
            <div className="comp-summary-card glass-card animate-in" style={{ '--comp-color': '#06b6d4' }}>
              <h3>{data.group_a.name}</h3>
              <div className="comp-big-number">{data.group_a.avg_yield} <small>t/ha</small></div>
              <div className="comp-meta">{data.group_a.count} records</div>
            </div>
            <div className="comp-vs-badge animate-in">VS</div>
            <div className="comp-summary-card glass-card animate-in" style={{ '--comp-color': '#8b5cf6' }}>
              <h3>{data.group_b.name}</h3>
              <div className="comp-big-number">{data.group_b.avg_yield} <small>t/ha</small></div>
              <div className="comp-meta">{data.group_b.count} records</div>
            </div>
          </div>

          {/* Charts */}
          <div className="chart-grid-2">
            <ChartCard title="Radar Comparison" subtitle="Normalized multi-metric comparison">
              <ResponsiveContainer width="100%" height={350}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="rgba(148,163,184,0.15)" />
                  <PolarAngleAxis dataKey="metric" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <PolarRadiusAxis tick={{ fill: '#64748b', fontSize: 10 }} />
                  <Radar name={data.group_a.name} dataKey="A" stroke="#06b6d4" fill="#06b6d4" fillOpacity={0.2} strokeWidth={2} />
                  <Radar name={data.group_b.name} dataKey="B" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.2} strokeWidth={2} />
                  <Legend />
                  <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, color: '#f1f5f9' }} />
                </RadarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Side-by-Side Metrics" subtitle="Direct comparison across key attributes">
              <ResponsiveContainer width="100%" height={350}>
                <BarChart data={barData} margin={{ left: 10, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                  <XAxis dataKey="metric" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={{ stroke: '#1e293b' }} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={{ stroke: '#1e293b' }} />
                  <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, color: '#f1f5f9' }} />
                  <Legend />
                  <Bar name={data.group_a.name} dataKey="A" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                  <Bar name={data.group_b.name} dataKey="B" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          {/* Stats Table */}
          <ChartCard title="Statistical Summary" subtitle="Detailed comparison metrics" className="full-width-chart">
            <div className="comp-table-wrap">
              <table className="comp-table">
                <thead>
                  <tr>
                    <th>Metric</th>
                    <th style={{ color: '#06b6d4' }}>{data.group_a.name}</th>
                    <th style={{ color: '#8b5cf6' }}>{data.group_b.name}</th>
                    <th>Difference</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ['Avg Yield (t/ha)', data.group_a.avg_yield, data.group_b.avg_yield],
                    ['Median Yield (t/ha)', data.group_a.median_yield, data.group_b.median_yield],
                    ['Std Dev', data.group_a.std_yield, data.group_b.std_yield],
                    ['Min Yield (t/ha)', data.group_a.min_yield, data.group_b.min_yield],
                    ['Max Yield (t/ha)', data.group_a.max_yield, data.group_b.max_yield],
                    ['Avg Rainfall (mm)', data.group_a.avg_rainfall, data.group_b.avg_rainfall],
                    ['Avg Temp (°C)', data.group_a.avg_temperature, data.group_b.avg_temperature],
                    ['Avg Harvest (days)', data.group_a.avg_days_harvest, data.group_b.avg_days_harvest],
                    ['Fertilizer Usage (%)', data.group_a.fertilizer_pct, data.group_b.fertilizer_pct],
                    ['Irrigation Usage (%)', data.group_a.irrigation_pct, data.group_b.irrigation_pct],
                    ['Record Count', data.group_a.count, data.group_b.count],
                  ].map(([label, a, b]) => (
                    <tr key={label}>
                      <td>{label}</td>
                      <td>{a}</td>
                      <td>{b}</td>
                      <td className={a > b ? 'comp-positive' : a < b ? 'comp-negative' : ''}>
                        {typeof a === 'number' && typeof b === 'number' ? (a - b).toFixed(2) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </ChartCard>
        </>
      )}

      {loading && (
        <div className="comp-loading">
          <div className="skeleton" style={{ width: '100%', height: 300 }} />
        </div>
      )}
    </div>
  )
}
