import React, { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { 
  Ticket, 
  Search, 
  Filter, 
  RefreshCw, 
  AlertCircle, 
  Clock, 
  User,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Settings,
  Plus,
  X
} from 'lucide-react'
import SearchBar from '../components/SearchBar'
import Card from '../components/Card'
import LoadingSpinner from '../components/LoadingSpinner'
import TicketModal from '../components/TicketModal'
import OnCallSchedule from '../components/OnCallSchedule'
import MultiSelect from '../components/MultiSelect'
import { 
  searchTickets, 
  getTicketDetails,
  getFreshserviceConfig, 
  getQuickScenarios,
  getAvailableProducts
} from '../services/freshservice'
import { queryAzureOpenAI } from '../services/azureOpenAI'
import { useToast } from '../contexts/ToastContext'
import './Tickets.css'

const Tickets = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { showError, showSuccess } = useToast()
  
  const [searchQuery, setSearchQuery] = useState(location.state?.query || '')
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState(null)
  const [selectedTicket, setSelectedTicket] = useState(null)
  const [stats, setStats] = useState({ open: 0, resolved: 0, highPriority: 0, total: 0 })
  const [aiSummary, setAiSummary] = useState(null)
  const [aiLoading, setAiLoading] = useState(false)
  const [showOnCall, setShowOnCall] = useState(false)
  const [lastSynced, setLastSynced] = useState(null)
  const [isConfigured, setIsConfigured] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  
  // Advanced filters
  const [filters, setFilters] = useState({
    status: 'all',
    priority: 'all',
    products: [],
    responder: 'all',
    timeRange: 'all'
  })

  const quickScenarios = getQuickScenarios()
  const availableProducts = getAvailableProducts()

  useEffect(() => {
    checkConfiguration()
  }, [])

  useEffect(() => {
    if (isConfigured) {
      if (location.state?.query) {
        setSearchQuery(location.state.query)
        performSearch(location.state.query)
      } else {
        loadAllTickets()
      }
    }
  }, [location.state, isConfigured])

  const checkConfiguration = () => {
    const config = getFreshserviceConfig()
    const configured = !!(config.domain && config.apiKey)
    setIsConfigured(configured)
    
    if (!configured) {
      setError('Freshservice is not connected. Add API credentials in Settings.')
    }
  }

  const buildSearchFilters = () => {
    const searchFilters = {}
    
    // Status filter
    if (filters.status !== 'all') {
      const statusMap = {
        'open': '2',
        'pending': '3', 
        'resolved': '4',
        'closed': '5',
        'in-progress': '6'
      }
      searchFilters.status = statusMap[filters.status]
    }
    
    // Priority filter
    if (filters.priority !== 'all') {
      const priorityMap = {
        'low': '1',
        'medium': '2',
        'high': '3',
        'critical': '4'
      }
      searchFilters.priority = priorityMap[filters.priority]
    }
    
    // Products filter
    if (filters.products.length > 0) {
      searchFilters.products = filters.products
    }
    
    // Responder filter
    if (filters.responder !== 'all') {
      if (filters.responder === 'unassigned') {
        searchFilters.responder_id = [-1, 0]
      }
    }
    
    // Time range filter
    if (filters.timeRange !== 'all') {
      const now = new Date()
      let since
      
      switch (filters.timeRange) {
        case 'hour':
          since = 'now - 1 hour'
          break
        case 'today':
          since = 'now - 1 day'
          break
        case 'week':
          since = 'now - 1 week'
          break
        case 'month':
          since = 'now - 1 month'
          break
        default:
          break
      }
      
      if (since) {
        searchFilters.updated_since = since
      }
    }
    
    return searchFilters
  }

  const loadAllTickets = async (isRefresh = false, page = 1) => {
    if (!isConfigured) return
    
    try {
      if (isRefresh) {
        setRefreshing(true)
      } else {
        setLoading(true)
      }
      setError(null)
      
      const searchFilters = buildSearchFilters()
      const result = await searchTickets('', { 
        per_page: '30',
        page: page.toString(),
        filters: searchFilters
      })
      
      if (page === 1) {
        setTickets(result.tickets || [])
      } else {
        setTickets(prev => [...prev, ...(result.tickets || [])])
      }
      
      setHasMore(result.hasMore || false)
      setCurrentPage(page)
      setLastSynced(new Date())
      
      // Calculate stats
      calculateStatsFromTickets(result.tickets || [])
      
      if (isRefresh) {
        showSuccess('Tickets refreshed successfully')
      }
    } catch (err) {
      console.error('Error loading tickets:', err)
      const errorMessage = err.message
      setError(errorMessage)
      
      if (errorMessage.includes('authentication') || errorMessage.includes('API key')) {
        showError('Freshservice authentication failed. Check your API key.')
      } else if (errorMessage.includes('domain') || errorMessage.includes('reach')) {
        showError('Unable to reach Freshservice domain.')
      } else {
        showError(`Error loading tickets: ${errorMessage}`)
      }
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  const performSearch = async (query) => {
    if (!isConfigured) return
    
    try {
      setLoading(true)
      setError(null)
      setAiSummary(null)
      
      const searchFilters = buildSearchFilters()
      const result = await searchTickets(query, { 
        per_page: '30',
        filters: searchFilters
      })
      
      setTickets(result.tickets || [])
      setHasMore(result.hasMore || false)
      setCurrentPage(1)
      setLastSynced(new Date())
      
      // Calculate stats from search results
      calculateStatsFromTickets(result.tickets || [])
      
      // Generate AI summary if we have results
      if (result.tickets && result.tickets.length > 0) {
        generateAISummary(query, result.tickets)
      }
    } catch (err) {
      console.error('Error searching tickets:', err)
      const errorMessage = err.message
      setError(errorMessage)
      
      if (errorMessage.includes('authentication') || errorMessage.includes('API key')) {
        showError('Freshservice authentication failed. Check your API key.')
      } else if (errorMessage.includes('Bad request')) {
        showError('Invalid search parameters. Please check your filters.')
      } else {
        showError(`Search failed: ${errorMessage}`)
      }
    } finally {
      setLoading(false)
    }
  }

  const calculateStatsFromTickets = (ticketList) => {
    const total = ticketList.length
    const open = ticketList.filter(t => 
      t.status === 'Open' || t.status === 'Pending' || t.status === 'In Progress'
    ).length
    const resolved = ticketList.filter(t => 
      t.status === 'Resolved' || t.status === 'Closed'
    ).length
    const highPriority = ticketList.filter(t => 
      t.priority === 'High' || t.priority === 'Critical'
    ).length
    
    setStats({ total, open, resolved, highPriority })
  }

  const generateAISummary = async (query, ticketResults) => {
    try {
      setAiLoading(true)
      
      const context = {
        query: query,
        tickets: ticketResults.slice(0, 10).map(ticket => ({
          id: ticket.displayId,
          title: ticket.title,
          status: ticket.status,
          priority: ticket.priority,
          description: ticket.description?.substring(0, 200),
          category: ticket.category,
          product: ticket.product,
          created: ticket.created,
          updated: ticket.updated
        }))
      }

      const prompt = `You are an operational assistant for Lighthouse Freshservice. Analyze the following tickets and provide insights.

User Query: ${query}

Matching Tickets: ${JSON.stringify(context.tickets, null, 2)}

Please provide a concise summary focusing on:
- Common patterns or issues
- Affected products/services
- Urgency levels and priorities
- Recommended actions or next steps`

      const aiResponse = await queryAzureOpenAI(prompt, context)
      setAiSummary(aiResponse)
    } catch (err) {
      console.error('Error generating AI summary:', err)
      // Fallback summary
      const highPriorityCount = ticketResults.filter(t => 
        t.priority === 'High' || t.priority === 'Critical'
      ).length
      
      setAiSummary(`Found ${ticketResults.length} tickets matching "${query}". ${highPriorityCount} are high priority. Common products: ${getTopProducts(ticketResults).join(', ')}.`)
    } finally {
      setAiLoading(false)
    }
  }

  const getTopProducts = (tickets) => {
    const products = {}
    tickets.forEach(ticket => {
      if (ticket.product && ticket.product !== 'Not specified') {
        products[ticket.product] = (products[ticket.product] || 0) + 1
      }
    })
    return Object.entries(products)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 3)
      .map(([product]) => product)
  }

  const handleSearch = () => {
    if (!isConfigured) {
      showError('Please configure Freshservice credentials in Settings first.')
      return
    }
    
    if (searchQuery.trim()) {
      performSearch(searchQuery)
    } else {
      loadAllTickets()
    }
  }

  const handleRefresh = () => {
    if (!isConfigured) {
      showError('Please configure Freshservice credentials in Settings first.')
      return
    }
    loadAllTickets(true)
  }

  const handleFilterChange = (filterName, value) => {
    console.log(`🔧 Filter changed: ${filterName} =`, value)
    setFilters(prev => {
      const newFilters = { ...prev, [filterName]: value }
      console.log('📋 New filters:', newFilters)
      return newFilters
    })
    
    // Reload tickets with new filters
    setTimeout(() => {
      if (searchQuery.trim()) {
        performSearch(searchQuery)
      } else {
        loadAllTickets()
      }
    }, 100)
  }

  const handleQuickScenario = (scenario) => {
    if (!isConfigured) {
      showError('Please configure Freshservice credentials in Settings first.')
      return
    }
    
    // Apply scenario filters
    const newFilters = { ...filters }
    if (scenario.filters.status) {
      newFilters.status = scenario.filters.status === '4' ? 'resolved' : 'open'
    }
    if (scenario.filters.priority) {
      newFilters.priority = scenario.filters.priority === '1' ? 'high' : filters.priority
    }
    if (scenario.filters.products) {
      newFilters.products = scenario.filters.products
    }
    
    setFilters(newFilters)
    
    // Set search query based on scenario
    let searchTerm = ''
    if (scenario.filters.subject_contains) {
      searchTerm = scenario.filters.subject_contains
    }
    
    setSearchQuery(searchTerm)
    performSearch(searchTerm)
  }

  const applyFilters = () => {
    loadAllTickets()
  }

  const loadMoreTickets = () => {
    if (hasMore && !loading) {
      loadAllTickets(false, currentPage + 1)
    }
  }

  const openTicketModal = async (ticket) => {
    try {
      const detailedTicket = await getTicketDetails(ticket.id)
      setSelectedTicket(detailedTicket)
    } catch (err) {
      console.error('Error loading ticket details:', err)
      setSelectedTicket(ticket) // Fallback to basic ticket data
    }
  }

  const closeTicketModal = () => {
    setSelectedTicket(null)
  }

  return (
    <div className="tickets-page">
      {/* Header */}
      <div className="tickets-header">
        <div className="header-content">
          <div className="header-title">
            <Ticket size={32} />
            <div>
              <h1>Lighthouse Freshservice</h1>
              <p>Real-time ticket management with AI insights</p>
            </div>
          </div>
          
          <div className="header-actions">
            {lastSynced && (
              <div className="last-synced">
                Last synced: {lastSynced.toLocaleTimeString()}
              </div>
            )}
            <button 
              className={`view-toggle ${showOnCall ? 'active' : ''}`}
              onClick={() => setShowOnCall(!showOnCall)}
            >
              {showOnCall ? 'Hide' : 'Show'} On-Call Schedule
            </button>
            <button className="refresh-button" onClick={handleRefresh} disabled={refreshing}>
              <RefreshCw size={16} className={refreshing ? 'spinning' : ''} />
              {refreshing ? 'Refreshing...' : 'Refresh Data'}
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="stats-grid">
          <Card className="stat-card">
            <div className="stat-value">{stats.total}</div>
            <div className="stat-label">Total Tickets</div>
          </Card>
          <Card className="stat-card">
            <div className="stat-value open">{stats.open}</div>
            <div className="stat-label">Open</div>
          </Card>
          <Card className="stat-card">
            <div className="stat-value resolved">{stats.resolved}</div>
            <div className="stat-label">Resolved</div>
          </Card>
          <Card className="stat-card">
            <div className="stat-value high-priority">{stats.highPriority}</div>
            <div className="stat-label">High Priority</div>
          </Card>
        </div>
      </div>

      {/* On-Call Schedule */}
      {showOnCall && (
        <div className="oncall-section">
          <OnCallSchedule teamName="Platform" />
        </div>
      )}

      {/* Search and Filters */}
      <Card className="search-section">
        <div className="search-header">
          <h3>Advanced Ticket Search</h3>
          <p>Search and filter tickets with real-time data</p>
        </div>
        
        {/* Quick Scenarios */}
        <div className="quick-scenarios">
          <h4>Quick Alert Scenarios:</h4>
          <div className="scenario-buttons">
            {quickScenarios.map((scenario, idx) => (
              <button
                key={idx}
                className="scenario-btn"
                onClick={() => handleQuickScenario(scenario)}
                disabled={!isConfigured}
              >
                {scenario.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search Bar */}
        <div className="search-bar-container">
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            onSearch={handleSearch}
            placeholder="Search tickets by subject, description, or ID..."
          />
        </div>

        {/* Advanced Filters */}
        <div className="filters-section">
          <div className="filter-group">
            <label>Status:</label>
            <select 
              value={filters.status} 
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="all">All Status</option>
              <option value="open">Open</option>
              <option value="pending">Pending</option>
              <option value="in-progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          <div className="filter-group">
            <label>Priority:</label>
            <select 
              value={filters.priority} 
              onChange={(e) => handleFilterChange('priority', e.target.value)}
            >
              <option value="all">All Priority</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>

          <div className="filter-group">
            <label>Products:</label>
            <MultiSelect
              options={availableProducts}
              value={filters.products}
              onChange={(value) => handleFilterChange('products', value)}
              placeholder="Select products..."
              maxDisplay={2}
            />
          </div>

          <div className="filter-group">
            <label>Responder:</label>
            <select 
              value={filters.responder} 
              onChange={(e) => handleFilterChange('responder', e.target.value)}
            >
              <option value="all">All Responders</option>
              <option value="unassigned">Unassigned</option>
            </select>
          </div>

          <div className="filter-group">
            <label>Time Range:</label>
            <select 
              value={filters.timeRange} 
              onChange={(e) => handleFilterChange('timeRange', e.target.value)}
            >
              <option value="all">All Time</option>
              <option value="hour">Last Hour</option>
              <option value="today">Today</option>
              <option value="week">Last Week</option>
              <option value="month">Last Month</option>
            </select>
          </div>

          <div className="filter-actions">
            <button className="apply-filters-btn" onClick={applyFilters}>
              <Filter size={16} />
              Apply Filters
            </button>
          </div>
        </div>
      </Card>

      {/* AI Summary */}
      {(aiSummary || aiLoading) && (
        <Card className="ai-summary-card">
          <div className="ai-summary-header">
            <Sparkles size={24} />
            <h3>AI Ticket Analysis</h3>
            <span className="ai-badge">Powered by Azure GPT-4o-mini</span>
          </div>
          <div className="ai-summary-content">
            {aiLoading ? (
              <div className="ai-loading">
                <div className="spinner"></div>
                Analyzing tickets...
              </div>
            ) : (
              <p>{aiSummary}</p>
            )}
          </div>
        </Card>
      )}

      {/* Results */}
      <div className="results-section">
        {loading ? (
          <div className="skeleton-loader">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="skeleton-card">
                <div className="skeleton-line title"></div>
                <div className="skeleton-line text"></div>
                <div className="skeleton-line text"></div>
                <div className="skeleton-line short"></div>
              </div>
            ))}
          </div>
        ) : error ? (
          <Card className="error-card">
            <AlertCircle size={48} />
            <h3>Error Loading Tickets</h3>
            <p>{error}</p>
            <button onClick={handleRefresh} className="retry-button">
              Try Again
            </button>
          </Card>
        ) : (
          <>
            {/* Results Header */}
            <div className="results-header">
              <h3>
                {tickets.length} ticket{tickets.length !== 1 ? 's' : ''} found
                {searchQuery && ` for "${searchQuery}"`}
              </h3>
            </div>

            {/* Tickets List */}
            {tickets.length > 0 ? (
              <>
                <div className="tickets-list">
                  {tickets.map((ticket) => (
                    <Card 
                      key={ticket.id} 
                      className="ticket-card"
                      onClick={() => openTicketModal(ticket)}
                    >
                      <div className="ticket-header">
                        <div className="ticket-id">{ticket.displayId}</div>
                        <div className="ticket-badges">
                          <span className={`status-badge ${ticket.status.toLowerCase().replace(' ', '-')}`}>
                            {ticket.status}
                          </span>
                          <span className={`priority-badge ${ticket.priority.toLowerCase()}`}>
                            {ticket.priority}
                          </span>
                        </div>
                      </div>
                      
                      <h4 className="ticket-title">{ticket.title}</h4>
                      
                      <p className="ticket-description">
                        {ticket.description?.substring(0, 150)}
                        {ticket.description?.length > 150 ? '...' : ''}
                      </p>
                      
                      <div className="ticket-meta">
                        <div className="meta-item">
                          <User size={14} />
                          <span>{ticket.requester}</span>
                        </div>
                        <div className="meta-item">
                          <Clock size={14} />
                          <span>{ticket.updated}</span>
                        </div>
                        {ticket.product && ticket.product !== 'Not specified' && (
                          <div className="meta-item">
                            <span className="product-tag">{ticket.product}</span>
                          </div>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>

                {/* Load More Button */}
                {hasMore && (
                  <div className="load-more-container">
                    <button 
                      className="load-more-btn" 
                      onClick={loadMoreTickets}
                      disabled={loading}
                    >
                      <Plus size={16} />
                      {loading ? 'Loading...' : 'Load More Tickets'}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <Card className="empty-state">
                <Search size={64} />
                <h3>{isConfigured ? 'No tickets found' : 'Freshservice not connected'}</h3>
                <p>
                  {isConfigured 
                    ? 'Try adjusting your search query or filters, or refresh to load more data.'
                    : 'Add API credentials in Settings to load ticket data.'
                  }
                </p>
                <div className="empty-state-actions">
                  {isConfigured ? (
                    <button className="empty-state-btn" onClick={handleRefresh}>
                      <RefreshCw size={16} />
                      Refresh Data
                    </button>
                  ) : (
                    <button 
                      className="empty-state-btn"
                      onClick={() => navigate('/settings')}
                    >
                      <Settings size={16} />
                      Configure API
                    </button>
                  )}
                </div>
              </Card>
            )}
          </>
        )}
      </div>

      {/* Ticket Modal */}
      {selectedTicket && (
        <TicketModal ticket={selectedTicket} onClose={closeTicketModal} />
      )}
    </div>
  )
}

export default Tickets