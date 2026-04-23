import { useState, useEffect } from 'react'
import {
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell, Legend,
} from 'recharts'
import FilterPanel from '../components/FilterPanel'
import ChartCard from '../components/ChartCard'
import './YieldAnalyticsPage.css'

const API = 'http://localhost:8001/api'
const COLORS = ['#06b6d4', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#3b82f6', '#f97316']
const REGION_COLORS = { North: '#06b6d4', South: '#8b5cf6', East: '#10b981', West: '#f59e0b' }
const SOIL_COLORS = { Clay: '#06b6d4', Sandy: '#f59e0b', Loam: '#10b981', Silt: '#8b5cf6', Peaty: '#ec4899', Chalky: '#f97316' }

function buildQuery(filters) {
  const params = new URLSearchParams()
  Object.entries(filters).forEach(([k, v]) => { if (v) params.set(k, v) })
  const qs = params.toString()
  return qs ? `?${qs}` : ''
}

export default function YieldAnalyticsPage({ filters, onFilterChange, filterOptions }) {
  const [scatterRain, setScatterRain] = useState([])
  const [scatterTemp, setScatterTemp] = useState([])
  const [weatherData, setWeatherData] = useState([])
  const [corrData, setCorrData] = useState(null)
  const [harvestData, setHarvestData] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const qs = buildQuery(filters)
    setLoading(true)
    Promise.all([
      fetch(`${API}/yield-vs-rainfall${qs}`).then(r => r.json()),
      fetch(`${API}/yield-vs-temperature${qs}`).then(r => r.json()),
      fetch(`${API}/weather-impact${qs}`).then(r => r.json()),
      fetch(`${API}/correlation${qs}`).then(r => r.json()),
      fetch(`${API}/harvest-distribution${qs}`).then(r => r.json()),
    ]).then(([rain, temp, weather, corr, harvest]) => {
      setScatterRain(rain)
      setScatterTemp(temp)
      setWeatherData(weather)
      setCorrData(corr)
      setHarvestData(harvest)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [filters])

  // Group scatter data by category for colored dots
  const rainByRegion = {}
  scatterRain.forEach(p => {
    const cat = p.category || 'Unknown'
    if (!rainByRegion[cat]) rainByRegion[cat] = []
    rainByRegion[cat].push(p)
  })

  const tempBySoil = {}
  scatterTemp.forEach(p => {
    const cat = p.category || 'Unknown'
    if (!tempBySoil[cat]) tempBySoil[cat] = []
    tempBySoil[cat].push(p)
  })

  return (
    <div className="yield-analytics-page" id="yield-analytics-page">
      <div className="page-header">
        <h1>📈 Yield Analytics</h1>
        <p>Deep-dive into yield correlations, distributions, and influencing factors</p>
      </div>

      <FilterPanel filters={filters} onFilterChange={onFilterChange} options={filterOptions} />

      {/* Scatter Plots */}
      <div className="chart-grid-2">
        <ChartCard title="Rainfall vs Yield" subtitle="Colored by Region" loading={loading}>
          <ResponsiveContainer width="100%" height={350}>
            <ScatterChart margin={{ left: 10, right: 20, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
              <XAxis dataKey="x" name="Rainfall" unit=" mm" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={{ stroke: '#1e293b' }} label={{ value: 'Rainfall (mm)', position: 'bottom', fill: '#64748b', fontSize: 11 }} />
              <YAxis dataKey="y" name="Yield" unit=" t/ha" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={{ stroke: '#1e293b' }} label={{ value: 'Yield (t/ha)', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 11 }} />
              <Tooltip
                contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, color: '#f1f5f9' }}
                formatter={(v, name) => [name === 'x' ? `${v} mm` : `${v} t/ha`, name === 'x' ? 'Rainfall' : 'Yield']}
              />
              <Legend />
              {Object.entries(rainByRegion).map(([region, data]) => (
                <Scatter key={region} name={region} data={data} fill={REGION_COLORS[region] || '#94a3b8'} opacity={0.6} />
              ))}
            </ScatterChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Temperature vs Yield" subtitle="Colored by Soil Type" loading={loading}>
          <ResponsiveContainer width="100%" height={350}>
            <ScatterChart margin={{ left: 10, right: 20, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
              <XAxis dataKey="x" name="Temperature" unit="°C" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={{ stroke: '#1e293b' }} label={{ value: 'Temperature (°C)', position: 'bottom', fill: '#64748b', fontSize: 11 }} />
              <YAxis dataKey="y" name="Yield" unit=" t/ha" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={{ stroke: '#1e293b' }} label={{ value: 'Yield (t/ha)', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 11 }} />
              <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, color: '#f1f5f9' }} />
              <Legend />
              {Object.entries(tempBySoil).map(([soil, data]) => (
                <Scatter key={soil} name={soil} data={data} fill={SOIL_COLORS[soil] || '#94a3b8'} opacity={0.6} />
              ))}
            </ScatterChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Weather Impact + Harvest Distribution */}
      <div className="chart-grid-2">
        <ChartCard title="Weather Impact on Yield" subtitle="Box-plot style statistics by weather condition" loading={loading}>
          <div className="weather-boxes">
            {weatherData.map((w, i) => (
              <div key={w.weather} className="weather-box-item animate-in" style={{ animationDelay: `${i * 0.05}s` }}>
                <div className="weather-box-label">{w.weather}</div>
                <div className="weather-box-visual">
                  <div className="weather-box-bar" style={{ '--box-color': COLORS[i % COLORS.length] }}>
                    <div className="weather-box-range" style={{
                      bottom: `${((w.q1 - w.min) / (w.max - w.min + 0.01)) * 100}%`,
                      height: `${((w.q3 - w.q1) / (w.max - w.min + 0.01)) * 100}%`,
                    }}>
                      <div className="weather-box-median" style={{
                        bottom: `${((w.median - w.q1) / (w.q3 - w.q1 + 0.01)) * 100}%`,
                      }} />
                    </div>
                  </div>
                </div>
                <div className="weather-box-stats">
                  <span>Mean: <b>{w.mean}</b></span>
                  <span>Median: <b>{w.median}</b></span>
                  <span>n={w.count}</span>
                </div>
              </div>
            ))}
          </div>
        </ChartCard>

        <ChartCard title="Days to Harvest by Crop" subtitle="Average harvest duration per crop type" loading={loading}>
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={harvestData} margin={{ left: 10, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
              <XAxis dataKey="crop" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={{ stroke: '#1e293b' }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={{ stroke: '#1e293b' }} />
              <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, color: '#f1f5f9' }}
                formatter={(v) => [`${v} days`, 'Avg Days']} />
              <Bar dataKey="avg_days" radius={[6, 6, 0, 0]}>
                {harvestData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Correlation Heatmap */}
      <ChartCard title="Correlation Matrix" subtitle="Pearson correlation between numeric variables" loading={loading} className="full-width-chart">
        {corrData && (
          <div className="corr-matrix">
            <div className="corr-grid" style={{ gridTemplateColumns: `80px repeat(${corrData.columns.length}, 1fr)` }}>
              <div className="corr-cell corr-header" />
              {corrData.columns.map(col => (
                <div key={col} className="corr-cell corr-header">
                  {col.replace('_', ' ').replace('tons per hectare', '(t/ha)').substring(0, 12)}
                </div>
              ))}
              {corrData.values.map((row, i) => (
                <>
                  <div key={`label-${i}`} className="corr-cell corr-row-label">
                    {corrData.columns[i].replace('_', ' ').substring(0, 12)}
                  </div>
                  {row.map((val, j) => (
                    <div key={`${i}-${j}`} className="corr-cell corr-value" style={{
                      background: val > 0
                        ? `rgba(16, 185, 129, ${Math.abs(val) * 0.7})`
                        : `rgba(239, 68, 68, ${Math.abs(val) * 0.7})`,
                    }}>
                      {val.toFixed(2)}
                    </div>
                  ))}
                </>
              ))}
            </div>
            <div className="corr-legend">
              <span style={{ color: '#ef4444' }}>◼ Negative</span>
              <span style={{ color: '#64748b' }}>◼ Neutral</span>
              <span style={{ color: '#10b981' }}>◼ Positive</span>
            </div>
          </div>
        )}
      </ChartCard>
    </div>
  )
}
