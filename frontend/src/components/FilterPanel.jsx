import './FilterPanel.css'

export default function FilterPanel({ filters, onFilterChange, options }) {
  const handleChange = (key, value) => {
    onFilterChange({ ...filters, [key]: value })
  }

  const resetAll = () => {
    onFilterChange({
      region: '', crop: '', soil_type: '', weather: '',
      fertilizer: '', irrigation: '',
    })
  }

  const hasActiveFilters = Object.values(filters).some(v => v !== '' && v !== null && v !== undefined)

  return (
    <div className="filter-panel glass-card" id="filter-panel">
      <div className="filter-header">
        <div className="filter-title-row">
          <span className="filter-icon">🔍</span>
          <h3>Filters</h3>
          {hasActiveFilters && (
            <span className="filter-active-badge">
              {Object.values(filters).filter(v => v !== '' && v !== null && v !== undefined).length} active
            </span>
          )}
        </div>
        {hasActiveFilters && (
          <button className="filter-reset-btn" onClick={resetAll} id="filter-reset">
            ✕ Reset All
          </button>
        )}
      </div>

      <div className="filter-controls">
        <div className="filter-group">
          <label>Region</label>
          <select
            value={filters.region || ''}
            onChange={e => handleChange('region', e.target.value)}
            id="filter-region"
          >
            <option value="">All Regions</option>
            {(options?.regions || []).map(r => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>Crop</label>
          <select
            value={filters.crop || ''}
            onChange={e => handleChange('crop', e.target.value)}
            id="filter-crop"
          >
            <option value="">All Crops</option>
            {(options?.crops || []).map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>Soil Type</label>
          <select
            value={filters.soil_type || ''}
            onChange={e => handleChange('soil_type', e.target.value)}
            id="filter-soil"
          >
            <option value="">All Soils</option>
            {(options?.soils || []).map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>Weather</label>
          <select
            value={filters.weather || ''}
            onChange={e => handleChange('weather', e.target.value)}
            id="filter-weather"
          >
            <option value="">All Weather</option>
            {(options?.weather || []).map(w => (
              <option key={w} value={w}>{w}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>Fertilizer</label>
          <select
            value={filters.fertilizer || ''}
            onChange={e => handleChange('fertilizer', e.target.value)}
            id="filter-fertilizer"
          >
            <option value="">Any</option>
            <option value="true">Used</option>
            <option value="false">Not Used</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Irrigation</label>
          <select
            value={filters.irrigation || ''}
            onChange={e => handleChange('irrigation', e.target.value)}
            id="filter-irrigation"
          >
            <option value="">Any</option>
            <option value="true">Used</option>
            <option value="false">Not Used</option>
          </select>
        </div>
      </div>
    </div>
  )
}
