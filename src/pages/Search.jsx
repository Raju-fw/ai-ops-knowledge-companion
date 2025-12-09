import React, { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { FileText, Ticket, MessageSquare, Sparkles, ExternalLink } from 'lucide-react'
import SearchBar from '../components/SearchBar'
import Card from '../components/Card'
import LoadingSpinner from '../components/LoadingSpinner'
import DocumentModal from '../components/DocumentModal'
import { searchConfluence } from '../services/confluence'
import { searchTickets } from '../services/freshservice'
import { searchMessages as searchSlack } from '../services/slack'
import { queryAzureOpenAI } from '../services/azureOpenAI'
import { highlightText } from '../data/dummyConfluenceData'
import './Search.css'

const Search = () => {
  const location = useLocation()
  const searchParams = new URLSearchParams(location.search)
  const queryParam = searchParams.get('query') || location.state?.query || ''
  const sourceParam = searchParams.get('source') || location.state?.source || 'all'
  
  const [searchQuery, setSearchQuery] = useState(queryParam)
  const [selectedSource, setSelectedSource] = useState(sourceParam)
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState(null)
  const [selectedDocument, setSelectedDocument] = useState(null)
  const [aiLoading, setAiLoading] = useState(false)

  useEffect(() => {
    const query = searchParams.get('query') || location.state?.query
    const source = searchParams.get('source') || location.state?.source || 'all'
    
    if (query) {
      setSearchQuery(query)
      setSelectedSource(source)
      performSearch(query, source)
    }
  }, [location.search, location.state])

  const performSearch = async (query, source = 'confluence') => {
    setLoading(true)
    setResults(null)
    setAiLoading(false)

    console.log('🔍 Starting search:', { query, source })

    try {
      let confluenceResults = []
      let ticketResults = []
      let slackResults = []

      // Fetch based on selected source
      if (source === 'all' || source === 'confluence') {
        console.log('📡 Fetching from Confluence dummy data...')
        try {
          confluenceResults = await searchConfluence(query, 10)
          console.log('✅ Confluence results:', confluenceResults.length, 'pages found')
        } catch (err) {
          console.error('❌ Confluence search error:', err)
          confluenceResults = []
        }
      }

      // Fetch from Freshservice
      if (source === 'all' || source === 'freshservice') {
        console.log('📡 Fetching from Freshservice API...')
        try {
          const result = await searchTickets(query, { per_page: '20' })
          ticketResults = result.tickets || []
          console.log('✅ Freshservice results:', ticketResults.length, 'tickets found')
        } catch (err) {
          console.error('❌ Freshservice search error:', err)
          ticketResults = []
        }
      }

      // Fetch from Slack
      if (source === 'all' || source === 'slack') {
        console.log('📡 Fetching from Slack API...')
        try {
          const result = await searchSlack(query, { limit: 20 })
          slackResults = result.messages || []
          console.log('✅ Slack results:', slackResults.length, 'messages found')
        } catch (err) {
          console.error('❌ Slack search error:', err)
          slackResults = []
        }
      }

      // Set results first (without AI answer)
      setResults({
        confluence: confluenceResults,
        tickets: ticketResults,
        slack: slackResults,
        aiAnswer: null
      })
      
      setLoading(false)

      // Generate AI answer asynchronously if we have Confluence results
      if (confluenceResults.length > 0) {
        setAiLoading(true)
        const aiAnswer = await generateAIAnswer(query, confluenceResults, ticketResults)
        setResults(prev => ({
          ...prev,
          aiAnswer: aiAnswer
        }))
        setAiLoading(false)
      }
    } catch (error) {
      console.error('Search error:', error)
      setResults({
        confluence: [],
        tickets: [],
        slack: [],
        aiAnswer: `Error: ${error.message}. Please check your configuration in Settings.`
      })
      setLoading(false)
      setAiLoading(false)
    }
  }

  const generateAIAnswer = async (query, confluenceData, ticketData) => {
    try {
      // Prepare context from all sources with full content
      const context = {
        query: query,
        confluencePages: confluenceData.map(page => ({
          title: page.title,
          content: page.content || page.excerpt,
          space: page.space,
          tags: page.tags
        })),
        tickets: ticketData.map(ticket => ({
          id: ticket.displayId,
          title: ticket.title,
          status: ticket.status,
          summary: ticket.description
        }))
      }

      // Call Azure OpenAI
      const aiResponse = await queryAzureOpenAI(query, context)
      return aiResponse
    } catch (error) {
      console.error('AI generation error:', error)
      // Fallback to summary if AI fails
      const totalResults = confluenceData.length + ticketData.length
      if (totalResults > 0) {
        let summary = `Found ${totalResults} matching documents:\n\n`
        if (confluenceData.length > 0) {
          summary += `📄 Confluence Documents (${confluenceData.length}):\n`
          confluenceData.slice(0, 3).forEach((p, i) => {
            summary += `\n${i + 1}. ${p.title}\n`
            summary += `   Space: ${p.space}\n`
            if (p.tags && p.tags.length > 0) {
              summary += `   Tags: ${p.tags.join(', ')}\n`
            }
            summary += `   Summary: ${p.content?.substring(0, 150)}...\n`
          })
        }
        if (ticketData.length > 0) {
          summary += `\n🎫 Freshservice Tickets (${ticketData.length}):\n`
          ticketData.slice(0, 3).forEach((t, i) => {
            summary += `${i + 1}. ${t.displayId}: ${t.title}\n`
          })
        }
        return summary
      }
      return 'No results found. Try a different search query.'
    }
  }

  const handleSearch = () => {
    // Allow search even with empty query for Freshservice (to show all tickets)
    if (searchQuery.trim() || selectedSource === 'freshservice') {
      performSearch(searchQuery, selectedSource)
    }
  }

  const openDocumentModal = (document) => {
    setSelectedDocument(document)
  }

  const closeDocumentModal = () => {
    setSelectedDocument(null)
  }

  const getLoadingMessage = (source) => {
    switch(source) {
      case 'confluence':
        return 'Fetching results from Confluence...'
      case 'freshservice':
        return 'Fetching data from Freshservice...'
      case 'slack':
        return 'Fetching data from Slack...'
      case 'all':
      default:
        return 'Fetching data from all sources...'
    }
  }

  return (
    <div className="search-page">
      <div className="search-header">
        <h1>AI Ops Knowledge Companion</h1>
        <p className="subtitle">Search operational runbooks, RCAs, and troubleshooting guides</p>
        
        <div className="search-filters" style={{ marginBottom: '1rem' }}>
          <div className="filter-buttons">
            <button 
              className={`filter-btn ${selectedSource === 'confluence' ? 'active' : ''}`}
              onClick={() => setSelectedSource('confluence')}
            >
              Confluence
            </button>
            <button 
              className={`filter-btn ${selectedSource === 'freshservice' ? 'active' : ''}`}
              onClick={() => setSelectedSource('freshservice')}
            >
              Freshservice
            </button>
            <button 
              className={`filter-btn ${selectedSource === 'all' ? 'active' : ''}`}
              onClick={() => setSelectedSource('all')}
            >
              All Sources
            </button>
            <button 
              className={`filter-btn ${selectedSource === 'slack' ? 'active' : ''}`}
              onClick={() => setSelectedSource('slack')}
            >
              Slack
            </button>
          </div>
        </div>

        
        <div className="search-bar-container" style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            onSearch={handleSearch}
            placeholder={`Search ${selectedSource === 'all' ? 'all sources' : selectedSource}...`}
          />
          {selectedSource === 'freshservice' && (
            <button
              onClick={() => {
                setSearchQuery('')
                performSearch('', selectedSource)
              }}
              style={{
                padding: '0.75rem 1.5rem',
                background: '#4F7CFF',
                border: 'none',
                color: 'white',
                borderRadius: '12px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '600',
                whiteSpace: 'nowrap',
                fontFamily: 'Inter, sans-serif',
                transition: 'all 0.2s ease'
              }}
              onMouseOver={(e) => e.target.style.background = '#6B8FFF'}
              onMouseOut={(e) => e.target.style.background = '#4F7CFF'}
            >
              Show All Tickets
            </button>
          )}
        </div>
      </div>

      {loading && (
        <LoadingSpinner message={getLoadingMessage(selectedSource)} />
      )}

      {results && !loading && (
        <div className="search-results">
          {/* AI Insights Panel */}
          {(results.aiAnswer || aiLoading) && (
          <Card className="ai-answer-card">
            <div className="card-header">
              <Sparkles size={24} className="ai-icon" />
              <h2>AI Insights</h2>
              <span className="badge">Powered by Azure GPT-4o-mini</span>
            </div>
            <div className="ai-answer-content">
              {aiLoading ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: '#8F96A4' }}>
                  <div className="spinner" style={{ 
                    width: '20px', 
                    height: '20px', 
                    border: '2px solid #2A2F39',
                    borderTop: '2px solid #4F7CFF',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite'
                  }}></div>
                  Generating AI summary...
                </div>
              ) : (
                results.aiAnswer.split('\n').map((line, i) => (
                  <p key={i}>{line}</p>
                ))
              )}
            </div>
          </Card>
          )}

          {(selectedSource === 'all' || selectedSource === 'confluence') && results.confluence.length > 0 && (
          <div className="results-section">
            <div className="section-header">
              <FileText size={20} />
              <h3>Confluence Results</h3>
              <span className="result-count">{results.confluence.length} results</span>
            </div>
            {results.confluence.map((item, i) => (
              <Card key={i} className="result-card" style={{ cursor: 'pointer' }}>
                <div className="result-badge confluence">Confluence</div>
                <h4 dangerouslySetInnerHTML={{ __html: highlightText(item.title, searchQuery) }}></h4>
                <p className="result-excerpt" dangerouslySetInnerHTML={{ __html: highlightText(item.excerpt || item.content?.substring(0, 200), searchQuery) }}></p>
                {item.tags && item.tags.length > 0 && (
                  <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
                    {item.tags.map((tag, idx) => (
                      <span key={idx} style={{
                        padding: '0.25rem 0.65rem',
                        background: 'rgba(34, 211, 238, 0.1)',
                        color: '#22D3EE',
                        borderRadius: '12px',
                        fontSize: '11px',
                        fontWeight: '600',
                        border: '1px solid rgba(34, 211, 238, 0.2)'
                      }}>
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                <div className="result-meta">
                  <span style={{ color: '#8F96A4' }}>Space: {item.space}</span>
                  <span style={{ color: '#8F96A4' }}>Updated: {item.lastUpdated}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      openDocumentModal(item)
                    }}
                    style={{
                      padding: '0.5rem 1rem',
                      background: '#4F7CFF',
                      border: 'none',
                      color: 'white',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontSize: '13px',
                      fontWeight: '600',
                      transition: 'all 0.2s ease',
                      fontFamily: 'Inter, sans-serif'
                    }}
                    onMouseOver={(e) => e.target.style.background = '#6B8FFF'}
                    onMouseOut={(e) => e.target.style.background = '#4F7CFF'}
                  >
                    View Document
                  </button>
                </div>
              </Card>
            ))}
          </div>
          )}

          {(selectedSource === 'all' || selectedSource === 'freshservice') && results.tickets && results.tickets.length > 0 && (
          <div className="results-section">
            <div className="section-header">
              <Ticket size={20} />
              <h3>Freshservice Tickets</h3>
              <span className="result-count">{results.tickets.length} results</span>
            </div>
            {results.tickets.map((item, i) => (
              <Card key={i} className="result-card" style={{ cursor: 'pointer' }}>
                <div className="ticket-header">
                  <div className="result-badge freshservice">Freshservice</div>
                  <span className={`status-badge ${item.status.toLowerCase().replace(' ', '-')}`}>{item.status}</span>
                  <span className={`priority-badge ${item.priority.toLowerCase()}`}>{item.priority}</span>
                </div>
                <h4>{item.displayId}: {item.title}</h4>
                <p className="result-excerpt">{item.description?.substring(0, 200)}{item.description?.length > 200 ? '...' : ''}</p>
                {item.tags && item.tags.length > 0 && (
                  <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
                    {item.tags.slice(0, 3).map((tag, idx) => (
                      <span key={idx} style={{
                        padding: '0.25rem 0.65rem',
                        background: 'rgba(99, 102, 241, 0.1)',
                        color: 'var(--accent-secondary)',
                        borderRadius: '12px',
                        fontSize: '11px',
                        fontWeight: '600',
                        border: '1px solid rgba(99, 102, 241, 0.2)'
                      }}>
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                <div className="result-meta">
                  <span>Created: {item.created}</span>
                  <span>Updated: {item.updated}</span>
                  <span>Category: {item.category || 'General'}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      // Navigate to tickets page with this specific ticket
                      window.open(`/tickets?id=${item.id}`, '_blank')
                    }}
                    style={{
                      padding: '0.5rem 1rem',
                      background: 'var(--accent-secondary)',
                      border: 'none',
                      color: 'white',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontSize: '13px',
                      fontWeight: '600',
                      transition: 'all 0.2s ease',
                      fontFamily: 'var(--font-family)'
                    }}
                    onMouseOver={(e) => e.target.style.background = '#4F46E5'}
                    onMouseOut={(e) => e.target.style.background = 'var(--accent-secondary)'}
                  >
                    View Ticket
                  </button>
                </div>
              </Card>
            ))}
          </div>
          )}

          {(selectedSource === 'all' || selectedSource === 'slack') && results.slack && results.slack.length > 0 && (
          <div className="results-section">
            <div className="section-header">
              <MessageSquare size={20} style={{ color: '#611f69' }} />
              <h3>Slack Threads</h3>
              <span className="result-count">{results.slack.length} results</span>
            </div>
            {results.slack.map((item, i) => (
              <Card key={i} className="result-card slack-card">
                <div className="ticket-header">
                  <div className="result-badge slack">Slack</div>
                  {item.replyCount > 0 && (
                    <span className="reply-badge">{item.replyCount} replies</span>
                  )}
                </div>
                <div className="slack-meta">
                  <span className="slack-user">@{item.user}</span>
                  <span className="slack-channel">#{item.channel}</span>
                  <span className="slack-time">{item.formattedTime}</span>
                </div>
                <p className="result-excerpt">{highlightText(item.text, searchQuery)}</p>
                {item.reactions && item.reactions.length > 0 && (
                  <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
                    {item.reactions.map((reaction, idx) => (
                      <span key={idx} style={{
                        padding: '0.25rem 0.65rem',
                        background: '#f8fafc',
                        color: '#475569',
                        borderRadius: '12px',
                        fontSize: '11px',
                        fontWeight: '600',
                        border: '1px solid #e2e8f0'
                      }}>
                        :{reaction.name}: {reaction.count}
                      </span>
                    ))}
                  </div>
                )}
                <div className="result-meta">
                  {item.permalink && (
                    <a
                      href={item.permalink}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        padding: '0.5rem 1rem',
                        background: '#611f69',
                        border: 'none',
                        color: 'white',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontSize: '13px',
                        fontWeight: '600',
                        transition: 'all 0.2s ease',
                        fontFamily: 'var(--font-family)',
                        textDecoration: 'none',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.5rem'
                      }}
                      onMouseOver={(e) => e.target.style.background = '#4a1850'}
                      onMouseOut={(e) => e.target.style.background = '#611f69'}
                    >
                      <ExternalLink size={14} />
                      Open in Slack
                    </a>
                  )}
                </div>
              </Card>
            ))}
          </div>
          )}

          {!results.confluence.length && !results.tickets?.length && !results.slack?.length && (
            <Card style={{ textAlign: 'center', padding: '3rem' }}>
              <h3 style={{ color: '#e2e8f0', marginBottom: '0.5rem' }}>No matching operational documents found for "{searchQuery}"</h3>
              <p style={{ color: '#94a3b8' }}>Try a different search query or check your data source configuration</p>
            </Card>
          )}
        </div>
      )}

      {/* Document Modal */}
      {selectedDocument && (
        <DocumentModal document={selectedDocument} onClose={closeDocumentModal} />
      )}

      {!loading && !results && (
        <div className="empty-state">
          <Sparkles size={64} className="empty-icon" />
          <h3>Start your search</h3>
          <p>Try searching for: "cloudflare outage", "login failure", "502 error", "consumer lag", or "db timeout"</p>
        </div>
      )}
    </div>
  )
}

export default Search
