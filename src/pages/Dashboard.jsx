import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { 
  FileText, 
  Ticket, 
  MessageSquare, 
  AlertCircle, 
  TrendingUp,
  Clock,
  Users,
  Activity,
  Search as SearchIcon
} from 'lucide-react'
import SearchBar from '../components/SearchBar'
import Card from '../components/Card'
import { getConfluenceConfig, searchConfluence } from '../services/confluence'
import { getFreshserviceConfig, searchTickets } from '../services/freshservice'
import { getSlackConfig, searchMessages } from '../services/slack'
import './Dashboard.css'

const Dashboard = () => {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedSource, setSelectedSource] = useState('all')
  const [stats, setStats] = useState({
    confluence: { configured: false, count: 0, loading: true },
    freshservice: { configured: false, count: 0, loading: true },
    slack: { configured: false, count: 0, loading: true }
  })
  const [recentActivity, setRecentActivity] = useState([])
  const [todaySummary, setTodaySummary] = useState({
    slackMentions: 0,
    openTickets: 0,
    updatedDocs: 0
  })
  const [recentSlackDiscussions, setRecentSlackDiscussions] = useState([])
  const [recentSOPs, setRecentSOPs] = useState([])
  const navigate = useNavigate()

  const quickSearches = [
    { label: 'Cloudflare Outage', query: 'cloudflare outage', icon: '☁️' },
    { label: 'Login Failure', query: 'login failure', icon: '🔐' },
    { label: 'API 5xx Spike', query: 'api 5xx spike', icon: '⚠️' },
    { label: 'Consumer Lag', query: 'consumer lag', icon: '📊' },
    { label: 'DB Timeout', query: 'db timeout', icon: '🔌' }
  ]

  useEffect(() => {
    checkConfigurations()
    loadDashboardData()
  }, [])

  const checkConfigurations = () => {
    // Check Confluence
    const confluenceConfig = getConfluenceConfig()
    const confluenceConfigured = true // Always available with JSON data
    
    // Check Freshservice
    const fsConfig = getFreshserviceConfig()
    const freshserviceConfigured = !!(fsConfig.domain && fsConfig.apiKey)
    
    // Check Slack
    const slackConfig = getSlackConfig()
    const slackConfigured = !!slackConfig.botToken
    
    setStats(prev => ({
      confluence: { ...prev.confluence, configured: confluenceConfigured },
      freshservice: { ...prev.freshservice, configured: freshserviceConfigured },
      slack: { ...prev.slack, configured: slackConfigured }
    }))
  }

  const loadDashboardData = async () => {
    // Load Confluence stats
    try {
      const confluenceResults = await searchConfluence('', 100)
      setStats(prev => ({
        ...prev,
        confluence: { ...prev.confluence, count: confluenceResults.length, loading: false }
      }))
    } catch (err) {
      setStats(prev => ({
        ...prev,
        confluence: { ...prev.confluence, loading: false }
      }))
    }

    // Load Freshservice stats
    try {
      const fsConfig = getFreshserviceConfig()
      if (fsConfig.domain && fsConfig.apiKey) {
        const ticketResults = await searchTickets('', { per_page: '100' })
        setStats(prev => ({
          ...prev,
          freshservice: { 
            ...prev.freshservice, 
            count: ticketResults.tickets?.length || 0, 
            loading: false 
          }
        }))
      } else {
        setStats(prev => ({
          ...prev,
          freshservice: { ...prev.freshservice, loading: false }
        }))
      }
    } catch (err) {
      setStats(prev => ({
        ...prev,
        freshservice: { ...prev.freshservice, loading: false }
      }))
    }

    // Load Slack stats and discussions
    try {
      const slackConfig = getSlackConfig()
      if (slackConfig.botToken) {
        const slackResults = await searchMessages('', { limit: 50 })
        const alertResults = await searchMessages('alert incident down failed', { limit: 10 })
        
        setStats(prev => ({
          ...prev,
          slack: { 
            ...prev.slack, 
            count: slackResults.messages?.length || 0, 
            loading: false 
          }
        }))
        
        // Set recent activity from Slack
        if (slackResults.messages && slackResults.messages.length > 0) {
          setRecentActivity(slackResults.messages.slice(0, 5).map(msg => ({
            type: 'slack',
            title: msg.text.substring(0, 60) + '...',
            channel: msg.channel,
            time: msg.formattedTime,
            user: msg.user
          })))
        }
        
        // Set recent discussions (alert/incident/down/failed)
        if (alertResults.messages && alertResults.messages.length > 0) {
          setRecentSlackDiscussions(alertResults.messages.slice(0, 5))
        }
        
        // Today's summary - Slack mentions
        setTodaySummary(prev => ({
          ...prev,
          slackMentions: slackResults.messages?.length || 0
        }))
      } else {
        setStats(prev => ({
          ...prev,
          slack: { ...prev.slack, loading: false }
        }))
      }
    } catch (err) {
      setStats(prev => ({
        ...prev,
        slack: { ...prev.slack, loading: false }
      }))
    }
    
    // Load today's summary - Open tickets
    try {
      const fsConfig = getFreshserviceConfig()
      if (fsConfig.domain && fsConfig.apiKey) {
        const openTickets = await searchTickets('', { 
          per_page: '100',
          filters: { status: '2' } // Open status
        })
        setTodaySummary(prev => ({
          ...prev,
          openTickets: openTickets.tickets?.length || 0
        }))
      }
    } catch (err) {
      console.error('Error loading open tickets:', err)
    }
    
    // Load recently updated SOPs
    try {
      const confluenceResults = await searchConfluence('', 10)
      setRecentSOPs(confluenceResults.slice(0, 5))
      setTodaySummary(prev => ({
        ...prev,
        updatedDocs: confluenceResults.length
      }))
    } catch (err) {
      console.error('Error loading SOPs:', err)
    }
  }

  const handleQuickSearch = (query) => {
    navigate(`/search?query=${encodeURIComponent(query)}&source=all`)
  }

  const handleSearch = () => {
    if (searchQuery.trim()) {
      navigate(`/search?query=${encodeURIComponent(searchQuery)}&source=${selectedSource}`)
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
      description: 'Documentation, runbooks, and knowledge base',
      count: stats.confluence.count,
      color: '#3b82f6',
      configured: stats.confluence.configured,
      loading: stats.confluence.loading,
      path: '/search?source=confluence'
    },
    {
      key: 'freshservice',
      icon: Ticket,
      title: 'Freshservice',
      description: 'Incident tickets and service requests',
      count: stats.freshservice.count,
      color: '#10b981',
      configured: stats.freshservice.configured,
      loading: stats.freshservice.loading,
      path: '/tickets'
    },
    {
      key: 'slack',
      icon: MessageSquare,
      title: 'Slack',
      description: 'Team conversations and threads',
      count: stats.slack.count,
      color: '#611f69',
      configured: stats.slack.configured,
      loading: stats.slack.loading,
      path: '/slack-threads'
    }
  ]

  return (
    <div className="dashboard-page">
      {/* Hero Section */}
      <div className="dashboard-hero">
        <div className="hero-content">
          <h1>AI Ops Knowledge Companion</h1>
          <p>Search across Confluence, Freshservice, and Slack with AI-powered insights</p>
          
          <div className="hero-search">
            <SearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              onSearch={handleSearch}
              placeholder="Search across all sources..."
            />
            
            <div className="source-selector">
              <button
                className={`source-btn ${selectedSource === 'all' ? 'active' : ''}`}
                onClick={() => handleSourceClick('all')}
              >
                All Sources
              </button>
              <button
                className={`source-btn ${selectedSource === 'confluence' ? 'active' : ''}`}
                onClick={() => handleSourceClick('confluence')}
              >
                Confluence
              </button>
              <button
                className={`source-btn ${selectedSource === 'freshservice' ? 'active' : ''}`}
                onClick={() => handleSourceClick('freshservice')}
              >
                Freshservice
              </button>
              <button
                className={`source-btn ${selectedSource === 'slack' ? 'active' : ''}`}
                onClick={() => handleSourceClick('slack')}
              >
                Slack
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Today's Summary */}
      <div className="todays-summary-section">
        <h2>Today's Summary</h2>
        <div className="summary-cards">
          <Card className="summary-card">
            <MessageSquare size={20} className="summary-icon" style={{ color: '#611f69' }} />
            <div className="summary-content">
              <div className="summary-value">{todaySummary.slackMentions}</div>
              <div className="summary-label">Slack Mentions</div>
            </div>
          </Card>

          <Card className="summary-card">
            <Ticket size={20} className="summary-icon" style={{ color: '#10b981' }} />
            <div className="summary-content">
              <div className="summary-value">{todaySummary.openTickets}</div>
              <div className="summary-label">Open Tickets</div>
            </div>
          </Card>

          <Card className="summary-card">
            <FileText size={20} className="summary-icon" style={{ color: '#3b82f6' }} />
            <div className="summary-content">
              <div className="summary-value">{todaySummary.updatedDocs}</div>
              <div className="summary-label">Updated Docs</div>
            </div>
          </Card>
        </div>
      </div>

      {/* Quick Searches */}
      <div className="quick-searches-section">
        <h2>Quick Searches</h2>
        <div className="quick-search-chips">
          {quickSearches.map((search, idx) => (
            <button
              key={idx}
              className="quick-search-chip"
              onClick={() => handleQuickSearch(search.query)}
            >
              <span className="chip-icon">{search.icon}</span>
              {search.label}
            </button>
          ))}
        </div>
      </div>

      {/* Active On-Call */}
      <div className="oncall-section">
        <h2>Active On-Call</h2>
        <Card className="oncall-card">
          <div className="oncall-info">
            <Users size={24} className="oncall-icon" />
            <div className="oncall-details">
              <div className="oncall-name">Platform Team</div>
              <div className="oncall-shift">
                <Clock size={14} />
                <span>Current Shift: 9:00 AM - 5:00 PM PST</span>
              </div>
              <div className="oncall-team">Team: SRE Platform</div>
            </div>
          </div>
          <button 
            className="view-schedule-btn"
            onClick={() => navigate('/tickets')}
          >
            View Full Schedule
          </button>
        </Card>
      </div>

      {/* Recent Slack Discussions */}
      {recentSlackDiscussions.length > 0 && (
        <div className="recent-discussions-section">
          <h2>Recent Slack Discussions</h2>
          <div className="discussions-grid">
            {recentSlackDiscussions.map((msg, idx) => (
              <Card 
                key={idx} 
                className="discussion-card"
                onClick={() => navigate('/slack-threads', { state: { query: msg.text.substring(0, 30) } })}
              >
                <div className="discussion-header">
                  <MessageSquare size={16} className="discussion-icon" />
                  <span className="discussion-channel">#{msg.channel}</span>
                </div>
                <div className="discussion-text">{msg.text.substring(0, 80)}...</div>
                <div className="discussion-meta">
                  @{msg.user} • {msg.formattedTime}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Recently Updated SOPs */}
      {recentSOPs.length > 0 && (
        <div className="recent-sops-section">
          <h2>Recently Updated SOPs</h2>
          <Card className="sops-card">
            {recentSOPs.map((sop, idx) => (
              <div 
                key={idx} 
                className="sop-item"
                onClick={() => navigate('/search', { state: { query: sop.title, source: 'confluence' } })}
              >
                <FileText size={16} className="sop-icon" />
                <div className="sop-content">
                  <div className="sop-title">{sop.title}</div>
                  <div className="sop-meta">
                    Updated {sop.lastModified} by {sop.author}
                  </div>
                </div>
              </div>
            ))}
          </Card>
        </div>
      )}

      {/* Stats Overview */}
      <div className="stats-overview">
        <Card className="stat-card">
          <Activity size={24} className="stat-icon" style={{ color: '#3b82f6' }} />
          <div className="stat-content">
            <div className="stat-value">
              {stats.confluence.count + stats.freshservice.count + stats.slack.count}
            </div>
            <div className="stat-label">Total Items</div>
          </div>
        </Card>

        <Card className="stat-card">
          <FileText size={24} className="stat-icon" style={{ color: '#3b82f6' }} />
          <div className="stat-content">
            <div className="stat-value">{stats.confluence.count}</div>
            <div className="stat-label">Confluence Pages</div>
          </div>
        </Card>

        <Card className="stat-card">
          <Ticket size={24} className="stat-icon" style={{ color: '#10b981' }} />
          <div className="stat-content">
            <div className="stat-value">{stats.freshservice.count}</div>
            <div className="stat-label">Open Tickets</div>
          </div>
        </Card>

        <Card className="stat-card">
          <MessageSquare size={24} className="stat-icon" style={{ color: '#611f69' }} />
          <div className="stat-content">
            <div className="stat-value">{stats.slack.count}</div>
            <div className="stat-label">Slack Threads</div>
          </div>
        </Card>
      </div>

      {/* Data Sources */}
      <div className="data-sources-section">
        <h2>Data Sources</h2>
        <div className="data-sources-grid">
          {dataSources.map((source) => {
            const Icon = source.icon
            return (
              <Card 
                key={source.key} 
                className="source-card"
                onClick={() => navigate(source.path)}
              >
                <div className="source-header">
                  <Icon size={32} style={{ color: source.color }} />
                  <div className="source-status">
                    {source.configured ? (
                      <span className="status-badge connected">Connected</span>
                    ) : (
                      <span className="status-badge disconnected">Not Configured</span>
                    )}
                  </div>
                </div>
                
                <h3>{source.title}</h3>
                <p>{source.description}</p>
                
                <div className="source-stats">
                  {source.loading ? (
                    <div className="loading-text">Loading...</div>
                  ) : (
                    <>
                      <div className="stat-item">
                        <TrendingUp size={16} />
                        <span>{source.count} items</span>
                      </div>
                      <div className="stat-item">
                        <Clock size={16} />
                        <span>Real-time</span>
                      </div>
                    </>
                  )}
                </div>
              </Card>
            )
          })}
        </div>
      </div>

      {/* Recent Activity */}
      {recentActivity.length > 0 && (
        <div className="recent-activity-section">
          <h2>Recent Activity</h2>
          <Card className="activity-card">
            {recentActivity.map((activity, idx) => (
              <div key={idx} className="activity-item">
                <MessageSquare size={16} className="activity-icon" />
                <div className="activity-content">
                  <div className="activity-title">{activity.title}</div>
                  <div className="activity-meta">
                    #{activity.channel} • @{activity.user} • {activity.time}
                  </div>
                </div>
              </div>
            ))}
          </Card>
        </div>
      )}

      {/* Quick Actions */}
      <div className="quick-actions-section">
        <h2>Quick Actions</h2>
        <div className="quick-actions-grid">
          <Card className="action-card" onClick={() => navigate('/search')}>
            <SearchIcon size={24} />
            <h3>Search All</h3>
            <p>Search across all data sources</p>
          </Card>
          
          <Card className="action-card" onClick={() => navigate('/tickets')}>
            <Ticket size={24} />
            <h3>View Tickets</h3>
            <p>Browse Freshservice tickets</p>
          </Card>
          
          <Card className="action-card" onClick={() => navigate('/slack-threads')}>
            <MessageSquare size={24} />
            <h3>Slack Threads</h3>
            <p>Explore team conversations</p>
          </Card>
          
          <Card className="action-card" onClick={() => navigate('/settings')}>
            <AlertCircle size={24} />
            <h3>Settings</h3>
            <p>Configure integrations</p>
          </Card>
        </div>
      </div>
    </div>
  )
}

export default Dashboard
