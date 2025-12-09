import React, { useState, useEffect } from 'react'
import { MessageSquare, Search, Filter, RefreshCw, ExternalLink, MessageCircle, Hash, User as UserIcon, AlertCircle } from 'lucide-react'
import SearchBar from '../components/SearchBar'
import Card from '../components/Card'
import LoadingSpinner from '../components/LoadingSpinner'
import SlackThreadModal from '../components/SlackThreadModal'
import MultiSelect from '../components/MultiSelect'
import { searchMessages, getSlackConfig, getAvailableChannels, getSlackScenarios } from '../services/slack'
import { useToast } from '../contexts/ToastContext'
import './SlackThreads.css'

const SlackThreads = () => {
  const { showError, showSuccess } = useToast()
  
  const [searchQuery, setSearchQuery] = useState('')
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [selectedThread, setSelectedThread] = useState(null)
  const [isConfigured, setIsConfigured] = useState(false)
  const [lastSynced, setLastSynced] = useState(null)
  const [showCorsWarning, setShowCorsWarning] = useState(false)
  
  // Filters
  const [filters, setFilters] = useState({
    channels: [],
    onlyThreads: false,
    onlyMentions: false
  })

  const availableChannels = getAvailableChannels()
  const slackScenarios = getSlackScenarios()

  useEffect(() => {
    checkConfiguration()
  }, [])

  useEffect(() => {
    if (isConfigured) {
      loadMessages()
    }
  }, [isConfigured])

  const checkConfiguration = () => {
    const config = getSlackConfig()
    const configured = !!config.botToken
    setIsConfigured(configured)
    
    if (!configured) {
      setError('Slack is not connected. Add Bot Token in Settings.')
    }
  }

  const loadMessages = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const result = await searchMessages('', {
        limit: 50,
        channels: filters.channels,
        onlyThreads: filters.onlyThreads
      })
      
      setMessages(result.messages || [])
      setLastSynced(new Date())
      
      // Check if we got dummy data (they have specific structure)
      if (result.messages && result.messages.length > 0) {
        const isDummy = result.messages[0].id && result.messages[0].id.includes('.')
        if (isDummy && isConfigured) {
          setShowCorsWarning(true)
        }
      }
    } catch (err) {
      console.error('Error loading Slack messages:', err)
      setError(err.message)
      showError(`Failed to load messages: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  const performSearch = async (query) => {
    if (!isConfigured) return
    
    try {
      setLoading(true)
      setError(null)
      
      const result = await searchMessages(query, {
        limit: 50,
        channels: filters.channels,
        onlyThreads: filters.onlyThreads
      })
      
      setMessages(result.messages || [])
      setLastSynced(new Date())
    } catch (err) {
      console.error('Error searching Slack:', err)
      setError(err.message)
      showError(`Search failed: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = () => {
    if (searchQuery.trim()) {
      performSearch(searchQuery)
    } else {
      loadMessages()
    }
  }

  const handleRefresh = () => {
    if (searchQuery.trim()) {
      performSearch(searchQuery)
    } else {
      loadMessages()
    }
  }

  const handleFilterChange = (filterName, value) => {
    setFilters(prev => ({ ...prev, [filterName]: value }))
    
    // Reload with new filters
    setTimeout(() => {
      if (searchQuery.trim()) {
        performSearch(searchQuery)
      } else {
        loadMessages()
      }
    }, 100)
  }

  const openThread = (message) => {
    setSelectedThread(message)
  }

  const closeThread = () => {
    setSelectedThread(null)
  }

  const handleScenario = (scenario) => {
    setSearchQuery(scenario.query)
    performSearch(scenario.query)
  }

  const highlightText = (text, query) => {
    if (!query || !query.trim()) return text
    
    const parts = text.split(new RegExp(`(${query})`, 'gi'))
    return parts.map((part, i) =>
      part.toLowerCase() === query.toLowerCase() ? (
        <mark key={i} className="highlight">{part}</mark>
      ) : (
        part
      )
    )
  }

  return (
    <div className="slack-threads-page">
      {/* Header */}
      <div className="slack-header">
        <div className="header-content">
          <div className="header-title">
            <MessageSquare size={32} className="slack-icon" />
            <div>
              <h1>Slack Threads</h1>
              <p>Search and explore Slack conversations</p>
            </div>
          </div>
          
          <div className="header-actions">
            {lastSynced && (
              <div className="last-synced">
                Last synced: {lastSynced.toLocaleTimeString()}
              </div>
            )}
            <button className="refresh-button" onClick={handleRefresh} disabled={loading}>
              <RefreshCw size={16} className={loading ? 'spinning' : ''} />
              {loading ? 'Loading...' : 'Refresh'}
            </button>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <Card className="search-section">
        <div className="search-header">
          <h3>Search Slack Messages</h3>
          <p>Find conversations, threads, and mentions</p>
        </div>

        {/* Quick Scenarios */}
        <div className="quick-scenarios">
          <h4>Quick Search Scenarios:</h4>
          <div className="scenario-chips">
            {slackScenarios.map((scenario, idx) => (
              <button
                key={idx}
                className="scenario-chip"
                onClick={() => handleScenario(scenario)}
                disabled={!isConfigured}
                title={scenario.description}
              >
                {scenario.label}
              </button>
            ))}
          </div>
        </div>

        {/* CORS Warning Banner */}
        {showCorsWarning && (
          <div className="cors-warning-banner">
            <AlertCircle size={20} />
            <div className="warning-content">
              <strong>Using Demo Data</strong>
              <p>
                Slack blocks direct browser API calls (CORS). Your bot token is saved, but you're seeing demo data. 
                To use real Slack data, set up a proxy server. See <code>SLACK_CORS_SOLUTION.md</code> for details.
              </p>
            </div>
            <button onClick={() => setShowCorsWarning(false)} className="close-warning">×</button>
          </div>
        )}

        {/* Search Bar */}
        <div className="search-bar-container">
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            onSearch={handleSearch}
            placeholder="Search Slack messages..."
          />
        </div>

        {/* Filters */}
        <div className="filters-section">
          <div className="filter-group">
            <label>Channels:</label>
            <MultiSelect
              options={availableChannels.map(ch => ch.name)}
              value={filters.channels}
              onChange={(value) => handleFilterChange('channels', value)}
              placeholder="All channels"
              maxDisplay={3}
            />
          </div>

          <div className="filter-group checkbox-group">
            <label>
              <input
                type="checkbox"
                checked={filters.onlyThreads}
                onChange={(e) => handleFilterChange('onlyThreads', e.target.checked)}
              />
              Only Threads
            </label>
          </div>

          <div className="filter-group checkbox-group">
            <label>
              <input
                type="checkbox"
                checked={filters.onlyMentions}
                onChange={(e) => handleFilterChange('onlyMentions', e.target.checked)}
              />
              Only Direct Mentions
            </label>
          </div>
        </div>
      </Card>

      {/* Error State */}
      {error && !isConfigured && (
        <Card className="error-card">
          <div className="error-content">
            <MessageSquare size={48} className="error-icon" />
            <h3>Slack Not Connected</h3>
            <p>{error}</p>
            <button className="primary-button" onClick={() => window.location.href = '/settings'}>
              Go to Settings
            </button>
          </div>
        </Card>
      )}

      {/* Loading State */}
      {loading && messages.length === 0 && (
        <div className="loading-container">
          <LoadingSpinner />
          <p>Searching Slack messages...</p>
        </div>
      )}

      {/* Results */}
      {!loading && messages.length === 0 && isConfigured && (
        <Card className="empty-state">
          <MessageSquare size={48} className="empty-icon" />
          <h3>No messages found</h3>
          <p>Try adjusting your search query or filters</p>
        </Card>
      )}

      {messages.length > 0 && (
        <div className="messages-container">
          <div className="results-header">
            <h3>
              {messages.length} {messages.length === 1 ? 'message' : 'messages'} found
            </h3>
          </div>

          <div className="messages-grid">
            {messages.map((message) => (
              <Card key={message.id} className="message-card">
                <div className="message-header">
                  <div className="message-meta">
                    <UserIcon size={16} />
                    <span className="user-name">{message.user}</span>
                    <Hash size={14} />
                    <span className="channel-name">{message.channel}</span>
                    <span className="message-time">{message.formattedTime}</span>
                  </div>
                  {message.replyCount > 0 && (
                    <div className="reply-badge">
                      <MessageCircle size={14} />
                      {message.replyCount} {message.replyCount === 1 ? 'reply' : 'replies'}
                    </div>
                  )}
                </div>

                <div className="message-text">
                  {highlightText(message.text, searchQuery)}
                </div>

                {message.reactions && message.reactions.length > 0 && (
                  <div className="message-reactions">
                    {message.reactions.map((reaction, idx) => (
                      <span key={idx} className="reaction">
                        :{reaction.name}: {reaction.count}
                      </span>
                    ))}
                  </div>
                )}

                <div className="message-actions">
                  {message.replyCount > 0 && (
                    <button
                      className="view-thread-button"
                      onClick={() => openThread(message)}
                    >
                      <MessageCircle size={16} />
                      View Thread
                    </button>
                  )}
                  {message.permalink && (
                    <a
                      href={message.permalink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="permalink-button"
                    >
                      <ExternalLink size={16} />
                      Open in Slack
                    </a>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Thread Modal */}
      {selectedThread && (
        <SlackThreadModal
          thread={selectedThread}
          onClose={closeThread}
        />
      )}
    </div>
  )
}

export default SlackThreads
