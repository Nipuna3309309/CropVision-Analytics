import './ChartCard.css'

export default function ChartCard({ title, subtitle, children, loading, className = '' }) {
  return (
    <div className={`chart-card glass-card animate-in ${className}`}>
      <div className="chart-card-header">
        <h3 className="chart-card-title">{title}</h3>
        {subtitle && <p className="chart-card-subtitle">{subtitle}</p>}
      </div>
      <div className="chart-card-body">
        {loading ? (
          <div className="chart-loading">
            <div className="skeleton" style={{ width: '100%', height: '200px' }} />
          </div>
        ) : children}
      </div>
    </div>
  )
}
