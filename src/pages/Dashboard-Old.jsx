import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { FileText, Ticket, MessageSquare, AlertCircle } from 'lucide-react'
import SearchBar from '../components/SearchBar'
import Card from '../components/Card'
import { getConfluenceConfig } from '../services/confluence'
import { getFreshserviceConfig } from '../services/freshservice'
import './Dashboard.css'

const Dashboard = () => {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedSource, setSelectedSource] = useState('all')
  const [confluenceConfigured, setConfluenceConfigured] = useState(true) // Always true for JSON data
  const [freshserviceConfigured, setFreshserviceConfigured] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    // Confluence uses local JSON - always available
    setConfluenceConfigured(true)
    
    // Check if Freshservice is configured
    const fsConfig = getFreshserviceConfig()
    setFreshserviceConfigured(!!(fsConfig.domain && fsConfig.apiKey))
  }, [])

  const handleSearch = () => {
    if (searchQuery.trim()) {
      navigate('/search', { state: { query: searchQuery, source: selectedSource } })
    }
  }

  const handleSourceClick = (sourceKey) => {
    setSelectedSource(sourceKey)
  }

  const dataSources = [
    {
      key: 'confluence',
      icon: FileText,
      title: 'Confluence',
      description: 'Documentation, runbooks, and knowledge base articles',
      count: confluenceConfigured ? 'Connected ✓' : 'Not configured',
      color: '#3b82f6',
      configured: confluenceConfigured
    },
    {
      key: 'freshservice',
      icon: Ticket,
      title: 'Freshservice',
      description: 'Incident tickets, service requests, and change logs',
      count: freshserviceConfigured ? 'Connected ✓' : 'Not configured',
      color: '#8b5cf6',
      configured: freshserviceConfigured
    },
    {
      key: 'slack',
      icon: MessageSquare,
      title: 'Slack',
      description: 'Team discussions, incident channels, and SRE threads',
      count: 'Not configured',
      color: '#06b6d4',
      configured: false
    },
    {
      key: 'rca',
      icon: AlertCircle,
      title: 'RCA Documents',
      description: 'Root cause analysis and post-mortem reports',
      count: 'Coming soon',
      color: '#f59e0b',
      configured: false
    }
  ]

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>AI Ops Knowledge Companion</h1>
        <p className="subtitle">Search operational knowledge with AI-powered insights</p>
      </div>

      {/* Quick Search Examples */}
      <div className="quick-examples">
        <h3>Try These Searches:</h3>
        <div className="example-buttons">
          {[
            'cloudflare outage',
            'login failure',
            '502 error',
            'consumer lag',
            'db timeout',
            'portal down',
            'latency issue'
          ].map((example, idx) => (
            <button
              key={idx}
              className="example-btn"
              onClick={() => {
                navigate('/search', { state: { query: example, source: 'confluence' } })
              }}
            >
              {example}
            </button>
          ))}
        </div>
      </div>

      <div className="search-section">
        <div className="search-filters">
          <label style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '0.5rem', display: 'block' }}>
            Search in:
          </label>
          <div className="filter-buttons">
            <button 
              className={`filter-btn ${selectedSource === 'all' ? 'active' : ''}`}
              onClick={() => setSelectedSource('all')}
            >
              All Sources
            </button>
            <button 
              className={`filter-btn ${selectedSource === 'confluence' ? 'active' : ''}`}
              onClick={() => setSelectedSource('confluence')}
              disabled={!confluenceConfigured}
            >
              Confluence
            </button>
            <button 
              className={`filter-btn ${selectedSource === 'freshservice' ? 'active' : ''}`}
              onClick={() => setSelectedSource('freshservice')}
              disabled={!freshserviceConfigured}
            >
              Freshservice
            </button>
            <button 
              className={`filter-btn ${selectedSource === 'slack' ? 'active' : ''}`}
              onClick={() => setSelectedSource('slack')}
              disabled={true}
            >
              Slack
            </button>
          </div>
        </div>
        <SearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          onSearch={handleSearch}
          placeholder={`Search ${selectedSource === 'all' ? 'all sources' : selectedSource}...`}
        />
      </div>

      <div className="data-sources">
        <h2>Connected Data Sources</h2>
        <div className="sources-grid">
          {dataSources.map((source, index) => {
            const Icon = source.icon
            const isSelected = selectedSource === source.key
            return (
              <Card 
                key={index} 
                className={`source-card ${isSelected ? 'selected' : ''} ${source.configured ? 'clickable' : ''}`}
                onClick={() => source.configured && handleSourceClick(source.key)}
              >
                <div className="source-icon" style={{ background: `${source.color}20`, color: source.color }}>
                  <Icon size={28} />
                </div>
                <h3>{source.title}</h3>
                <p className="source-description">{source.description}</p>
                <div className="source-count" style={{ color: source.configured ? '#34d399' : '#94a3b8' }}>
                  {source.count}
                </div>
                {isSelected && (
                  <div className="selected-indicator" style={{ 
                    position: 'absolute', 
                    top: '10px', 
                    right: '10px',
                    background: source.color,
                    color: 'white',
                    padding: '0.25rem 0.5rem',
                    borderRadius: '4px',
                    fontSize: '0.75rem',
                    fontWeight: '600'
                  }}>
                    Selected
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      </div>

      <div className="quick-stats">
        <Card className="stat-card">
          <div className="stat-value">98.5%</div>
          <div className="stat-label">Query Accuracy</div>
        </Card>
        <Card className="stat-card">
          <div className="stat-value">1.2s</div>
          <div className="stat-label">Avg Response Time</div>
        </Card>
        <Card className="stat-card">
          <div className="stat-value">2,847</div>
          <div className="stat-label">Queries This Month</div>
        </Card>
      </div>
    </div>
  )
}

export default Dashboard
