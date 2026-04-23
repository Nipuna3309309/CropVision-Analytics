import { useState } from 'react'
import './Sidebar.css'

const NAV_ITEMS = [
  { id: 'dashboard', icon: '📊', label: 'Dashboard', desc: 'Overview & KPIs' },
  { id: 'yield-analytics', icon: '📈', label: 'Yield Analytics', desc: 'Deep-dive analysis' },
  { id: 'comparison', icon: '⚖️', label: 'Comparison', desc: 'Side-by-side view' },
  { id: 'data-table', icon: '📋', label: 'Data Table', desc: 'Browse raw data' },
  { id: 'chatbot', icon: '🤖', label: 'AI Assistant', desc: 'Ask questions' },
]

export default function Sidebar({ activePage, onPageChange }) {
  return (
    <nav className="cv-sidebar" id="sidebar-nav">
      <div className="cv-sidebar-header">
        <span className="cv-sidebar-logo">🌾</span>
        <div>
          <h2>CropVision</h2>
          <p className="cv-sidebar-subtitle">Analytics Dashboard</p>
        </div>
      </div>

      <div className="cv-sidebar-nav">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            id={`nav-${item.id}`}
            className={`cv-nav-item ${activePage === item.id ? 'active' : ''}`}
            onClick={() => onPageChange(item.id)}
          >
            <span className="cv-nav-icon">{item.icon}</span>
            <div className="cv-nav-text">
              <span className="cv-nav-label">{item.label}</span>
              <span className="cv-nav-desc">{item.desc}</span>
            </div>
            {activePage === item.id && <span className="cv-nav-indicator" />}
          </button>
        ))}
      </div>

      <div className="cv-sidebar-footer">
        <div className="cv-sidebar-badge">
          <span className="cv-badge-dot" />
          <span>VAUD Assignment 02</span>
        </div>
        <p className="cv-sidebar-team">Project 25-26J-133 • SLIIT</p>
      </div>
    </nav>
  )
}
