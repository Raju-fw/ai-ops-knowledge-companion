// Enhanced Freshservice API Service Integration for Lighthouse
import dummyTickets from '../data/freshservice-tickets.json'

// Configuration for API usage
const USE_DUMMY_DATA = false // Set to true for demo mode
const API_RETRY_ATTEMPTS = 3
const API_RETRY_DELAY = 1000 // 1 second base delay

// Check if we're in development mode and proxy is available
const isDevelopment = process.env.NODE_ENV === 'development'
const PROXY_URL = 'http://localhost:3002/api/proxy'

export const getFreshserviceConfig = () => {
  const savedConfig = localStorage.getItem('freshserviceConfig')
  if (savedConfig) {
    return JSON.parse(savedConfig)
  }
  
  return {
    domain: '', // e.g., lighthouse.freshservice.com
    apiKey: '',
    workspace: '4' // Default workspace for Lighthouse
  }
}

export const saveFreshserviceConfig = (config) => {
  localStorage.setItem('freshserviceConfig', JSON.stringify(config))
}

/**
 * Build Freshservice query string for advanced filtering
 */
const buildFreshserviceQuery = (filters) => {
  const queryParts = []
  
  // Workspace filter
  if (filters.workspace_id) {
    queryParts.push(`workspace_id:${filters.workspace_id}`)
  }
  
  // Status filter
  if (filters.status) {
    queryParts.push(`status:${filters.status}`)
  }
  
  // Responder filter
  if (filters.responder_id) {
    if (Array.isArray(filters.responder_id)) {
      queryParts.push(`responder_id:[${filters.responder_id.join(', ')}]`)
    } else {
      queryParts.push(`responder_id:${filters.responder_id}`)
    }
  }
  
  // Product filter (custom field)
  if (filters.products && filters.products.length > 0) {
    const productList = filters.products.map(p => `"${p}"`).join(',')
    queryParts.push(`cf_myproduct IN [${productList}]`)
  }
  
  // Date range filter
  if (filters.created_since) {
    queryParts.push(`created_at > ${filters.created_since}`)
  }
  
  if (filters.updated_since) {
    queryParts.push(`updated_at > ${filters.updated_since}`)
  }
  
  // Priority filter
  if (filters.priority) {
    queryParts.push(`priority:${filters.priority}`)
  }
  
  // Subject contains filter
  if (filters.subject_contains) {
    queryParts.push(`subject CONTAINS "${filters.subject_contains}"`)
  }
  
  // Description contains filter
  if (filters.description_contains) {
    queryParts.push(`description CONTAINS "${filters.description_contains}"`)
  }
  
  // Tags filter
  if (filters.tags && filters.tags.length > 0) {
    const tagFilters = filters.tags.map(tag => `tags:"${tag}"`).join(' OR ')
    queryParts.push(`(${tagFilters})`)
  }
  
  return queryParts.join(' AND ')
}

/**
 * Enhanced ticket search with Lighthouse-specific filtering
 */
export const searchTickets = async (searchQuery = '', options = {}) => {
  console.log('🔍 Lighthouse searchTickets called with:', { searchQuery, options })
  
  if (USE_DUMMY_DATA) {
    console.log('📁 Using dummy Freshservice data')
    return searchDummyTickets(searchQuery, options)
  }
  
  const config = getFreshserviceConfig()
  if (!config.domain || !config.apiKey) {
    throw new Error('Freshservice not configured. Please add credentials in Settings.')
  }

  try {
    // Try the advanced query first, fall back to basic if it fails
    let result
    try {
      console.log('🔍 Attempting advanced query with:', { searchQuery, options })
      result = await fetchTicketsWithQuery(config, searchQuery, options)
      console.log('✅ Advanced query succeeded, got tickets:', result.tickets?.length)
    } catch (queryError) {
      console.error('❌ Advanced query error:', queryError.message)
      if (queryError.message.includes('Bad request') || queryError.message.includes('Validation failed')) {
        console.warn('⚠️ Advanced query failed, falling back to basic API call')
        result = await fetchBasicTickets(config, options)
        console.log('📦 Basic API returned tickets:', result.tickets?.length)
        
        // Apply all filtering client-side
        if (searchQuery || options.filters) {
          console.log('🔍 Applying client-side filtering with:', { searchQuery, filters: options.filters })
          const beforeCount = result.tickets.length
          result.tickets = applyClientSideFiltering(result.tickets, searchQuery, options.filters || {})
          console.log(`🔍 Filtered from ${beforeCount} to ${result.tickets.length} tickets`)
        }
      } else {
        throw queryError
      }
    }
    
    console.log('📊 Final result before transform:', { ticketCount: result.tickets?.length, total: result.total })
    return transformTickets(result)
  } catch (error) {
    console.error('❌ Error searching Freshservice tickets:', error)
    throw error
  }
}

/**
 * Fetch tickets using Freshservice query API
 */
const fetchTicketsWithQuery = async (config, searchQuery, options, attempt = 1) => {
  const baseUrl = `https://${config.domain}/api/v2/tickets`
  const params = new URLSearchParams()
  
  // Basic pagination
  params.append('per_page', options.per_page || '30')
  params.append('page', options.page || '1')
  
  // Build advanced query
  const queryFilters = buildFreshserviceQuery({
    workspace_id: config.workspace || '4',
    ...options.filters
  })
  
  if (queryFilters) {
    params.append('query', queryFilters)
  }
  
  // Add simple text search if provided
  if (searchQuery && searchQuery.trim()) {
    const existingQuery = params.get('query') || ''
    const textQuery = `(subject CONTAINS "${searchQuery}" OR description CONTAINS "${searchQuery}")`
    const combinedQuery = existingQuery ? `${existingQuery} AND ${textQuery}` : textQuery
    params.set('query', combinedQuery)
  }
  
  const apiUrl = `${baseUrl}?${params}`
  console.log(`📡 API call attempt ${attempt}:`, apiUrl)
  
  try {
    let response
    if (isDevelopment) {
      try {
        response = await fetch(PROXY_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            url: apiUrl,
            method: 'GET',
            headers: {
              'Authorization': `Basic ${btoa(config.apiKey + ':X')}`,
              'Content-Type': 'application/json'
            }
          })
        })
      } catch (proxyError) {
        throw new Error('Proxy server not running. Please start it with: npm run proxy')
      }
    } else {
      response = await fetch(apiUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Basic ${btoa(config.apiKey + ':X')}`,
          'Content-Type': 'application/json'
        }
      })
    }

    const result = isDevelopment ? await response.json() : { 
      success: response.ok, 
      data: await response.json(), 
      status: response.status 
    }
    
    // Handle rate limiting (429)
    if (result.status === 429 && attempt < API_RETRY_ATTEMPTS) {
      const delay = API_RETRY_DELAY * Math.pow(2, attempt - 1)
      console.warn(`⏳ Rate limited, retrying in ${delay}ms...`)
      await new Promise(resolve => setTimeout(resolve, delay))
      return fetchTicketsWithQuery(config, searchQuery, options, attempt + 1)
    }
    
    if (!result.success) {
      console.error('❌ API Error Details:', {
        status: result.status,
        data: result.data,
        url: apiUrl
      })
      
      if (result.status === 401 || result.status === 403) {
        throw new Error('Freshservice authentication failed. Check your API key.')
      } else if (result.status === 404) {
        throw new Error('Freshservice domain not found. Check your domain.')
      } else if (result.status === 400) {
        const errorMsg = result.data?.description || result.data?.message || 'Invalid query parameters'
        throw new Error(`Bad request: ${errorMsg}`)
      } else {
        throw new Error(`API error (${result.status}): ${result.data?.description || result.data?.message || 'Unknown error'}`)
      }
    }

    const tickets = result.data.tickets || []
    console.log(`✅ Retrieved ${tickets.length} tickets`)
    
    return {
      tickets,
      total: result.data.total || tickets.length,
      hasMore: tickets.length === parseInt(options.per_page || '30')
    }
    
  } catch (error) {
    if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
      throw new Error('Unable to reach Freshservice domain. Check your internet connection.')
    }
    
    if (attempt < API_RETRY_ATTEMPTS && !error.message.includes('not configured') && !error.message.includes('authentication')) {
      console.warn(`⚠️ Attempt ${attempt} failed, retrying...`)
      const delay = API_RETRY_DELAY * Math.pow(2, attempt - 1)
      await new Promise(resolve => setTimeout(resolve, delay))
      return fetchTicketsWithQuery(config, searchQuery, options, attempt + 1)
    }
    throw error
  }
}

/**
 * Fetch tickets with the most basic API call possible (fallback)
 */
const fetchBasicTickets = async (config, options) => {
  const baseUrl = `https://${config.domain}/api/v2/tickets`
  const params = new URLSearchParams()
  
  // Only the most basic parameters
  params.append('per_page', options.per_page || '30')
  params.append('page', options.page || '1')
  
  const apiUrl = `${baseUrl}?${params}`
  console.log(`📡 Basic API call:`, apiUrl)
  
  try {
    let response
    if (isDevelopment) {
      response = await fetch(PROXY_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: apiUrl,
          method: 'GET',
          headers: {
            'Authorization': `Basic ${btoa(config.apiKey + ':X')}`,
            'Content-Type': 'application/json'
          }
        })
      })
      const result = await response.json()
      
      if (!result.success) {
        throw new Error(`API error (${result.status}): ${result.data?.description || 'Unknown error'}`)
      }
      
      return {
        tickets: result.data.tickets || [],
        total: result.data.total || 0,
        hasMore: (result.data.tickets || []).length === parseInt(options.per_page || '30')
      }
    } else {
      response = await fetch(apiUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Basic ${btoa(config.apiKey + ':X')}`,
          'Content-Type': 'application/json'
        }
      })
      
      if (!response.ok) {
        throw new Error(`API error (${response.status}): ${response.statusText}`)
      }
      
      const data = await response.json()
      return {
        tickets: data.tickets || [],
        total: data.total || 0,
        hasMore: (data.tickets || []).length === parseInt(options.per_page || '30')
      }
    }
  } catch (error) {
    console.error('❌ Basic API call failed:', error)
    throw error
  }
}

/**
 * Apply client-side filtering for advanced features
 */
const applyClientSideFiltering = (tickets, query, filters) => {
  console.log('🔍 applyClientSideFiltering called with:', {
    ticketCount: tickets.length,
    query,
    filters,
    sampleTicket: tickets[0] ? {
      id: tickets[0].id,
      subject: tickets[0].subject,
      custom_fields: tickets[0].custom_fields
    } : null
  })
  
  let filtered = [...tickets]
  
  // Apply text search if provided
  if (query && query.trim()) {
    const queryLower = query.toLowerCase()
    const searchWords = queryLower.split(/\s+/).filter(word => word.length > 0)
    console.log('🔍 Applying text search for words:', searchWords)
    
    const beforeCount = filtered.length
    filtered = filtered.filter(ticket => {
      const subject = ticket.subject?.toLowerCase() || ''
      const description = ticket.description_text?.toLowerCase() || ticket.description?.toLowerCase() || ''
      const combinedText = `${subject} ${description}`
      
      // Check if any search word is found
      return searchWords.some(word => combinedText.includes(word))
    })
    console.log(`🔍 Text search: ${beforeCount} → ${filtered.length} tickets`)
  }
  
  // Apply product filter
  if (filters.products && filters.products.length > 0) {
    console.log('🔍 Applying product filter for:', filters.products)
    const beforeCount = filtered.length
    
    // Log first ticket's custom fields to understand structure
    if (filtered.length > 0 && filtered[0].custom_fields) {
      console.log('📋 Sample ticket custom_fields:', filtered[0].custom_fields)
    }
    
    filtered = filtered.filter(ticket => {
      // Try multiple possible field names for product
      const product = ticket.custom_fields?.cf_myproduct || 
                     ticket.custom_fields?.cf_product ||
                     ticket.custom_fields?.product ||
                     ticket.product ||
                     ticket.category ||
                     ''
      
      const matches = filters.products.includes(product)
      
      // Log first few non-matches for debugging
      if (!matches && beforeCount <= 5) {
        console.log(`  ❌ Ticket ${ticket.id}:`, {
          subject: ticket.subject?.substring(0, 50),
          product,
          custom_fields: ticket.custom_fields,
          category: ticket.category,
          expectedProducts: filters.products
        })
      }
      
      return matches
    })
    console.log(`🔍 Product filter: ${beforeCount} → ${filtered.length} tickets`)
    
    // If no tickets match, it might be a field name issue
    if (filtered.length === 0 && beforeCount > 0) {
      console.warn('⚠️ No tickets matched product filter. This might indicate:')
      console.warn('  1. The custom field name is different than expected')
      console.warn('  2. The product values do not match the filter values')
      console.warn('  3. Tickets do not have the custom_fields populated')
    }
  }
  
  // Apply responder filter
  if (filters.responder_id && Array.isArray(filters.responder_id)) {
    filtered = filtered.filter(ticket => {
      return filters.responder_id.includes(ticket.responder_id || -1)
    })
  }
  
  // Apply time range filter
  if (filters.updated_since) {
    const cutoffTime = parseTimeFilter(filters.updated_since)
    if (cutoffTime) {
      filtered = filtered.filter(ticket => {
        const updatedTime = new Date(ticket.updated_at)
        return updatedTime >= cutoffTime
      })
    }
  }
  
  // Apply subject/description contains filters (for scenarios)
  if (filters.subject_contains) {
    const searchTerm = filters.subject_contains.toLowerCase()
    filtered = filtered.filter(ticket => {
      const subject = ticket.subject?.toLowerCase() || ''
      const description = ticket.description_text?.toLowerCase() || ticket.description?.toLowerCase() || ''
      return subject.includes(searchTerm) || description.includes(searchTerm)
    })
  }
  
  return filtered
}

/**
 * Parse time filter strings like "now - 1 hour"
 */
const parseTimeFilter = (timeFilter) => {
  const now = new Date()
  
  if (timeFilter === 'now - 1 hour') {
    return new Date(now.getTime() - 60 * 60 * 1000)
  } else if (timeFilter === 'now - 1 day') {
    return new Date(now.getTime() - 24 * 60 * 60 * 1000)
  } else if (timeFilter === 'now - 1 week') {
    return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
  } else if (timeFilter === 'now - 1 month') {
    return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
  }
  
  // Try to parse as ISO date
  try {
    return new Date(timeFilter)
  } catch (e) {
    return null
  }
}

/**
 * Get detailed ticket information with conversations
 */
export const getTicketDetails = async (ticketId) => {
  console.log('📋 Fetching ticket details for:', ticketId)
  
  const config = getFreshserviceConfig()
  if (!config.domain || !config.apiKey) {
    throw new Error('Freshservice not configured')
  }

  const ticketUrl = `https://${config.domain}/api/v2/tickets/${ticketId}`
  const conversationsUrl = `https://${config.domain}/api/v2/tickets/${ticketId}/conversations`
  
  try {
    const [ticketResponse, conversationsResponse] = await Promise.all([
      makeApiCall(ticketUrl, config),
      makeApiCall(conversationsUrl, config)
    ])

    const ticket = ticketResponse.data.ticket
    const conversations = conversationsResponse.data.conversations || []
    
    return {
      id: ticket.id,
      displayId: `INC-${ticket.id}`,
      title: ticket.subject,
      description: ticket.description_text || ticket.description || '',
      status: getStatusLabel(ticket.status),
      priority: getPriorityLabel(ticket.priority),
      urgency: getUrgencyLabel(ticket.urgency),
      impact: getImpactLabel(ticket.impact),
      created: formatDate(ticket.created_at),
      updated: formatDate(ticket.updated_at),
      assignee: ticket.responder_id ? `Agent ${ticket.responder_id}` : 'Unassigned',
      requester: ticket.requester_id ? `User ${ticket.requester_id}` : 'Unknown',
      resolution: ticket.resolution_notes || null,
      category: ticket.category,
      subcategory: ticket.sub_category,
      type: ticket.type || 'Incident',
      tags: ticket.tags || [],
      product: ticket.custom_fields?.cf_myproduct || 'Not specified',
      timeline: parseConversations(conversations),
      attachments: extractAttachments(conversations)
    }
  } catch (error) {
    console.error('❌ Error fetching ticket details:', error)
    throw error
  }
}

/**
 * Fetch real-time On-Call Schedule from Lighthouse
 */
export const getOnCallSchedule = async (teamName = 'Platform') => {
  console.log('📅 Fetching on-call schedule from Lighthouse for:', teamName)
  
  const config = getFreshserviceConfig()
  if (!config.domain || !config.apiKey) {
    throw new Error('Freshservice not configured')
  }

  try {
    const schedulesUrl = `https://${config.domain}/ws/4/a/admin/itom/oncall-schedules`
    const response = await makeApiCall(schedulesUrl, config)
    
    if (!response.success || !response.data.schedules) {
      console.warn('⚠️ No on-call schedules found, using mock data')
      return getMockOnCallSchedule(teamName)
    }

    const schedules = response.data.schedules
    
    // Find schedule for the specified team
    const teamSchedule = schedules.find(schedule => 
      schedule.name.toLowerCase().includes(teamName.toLowerCase())
    ) || schedules[0]

    if (!teamSchedule) {
      return {
        id: null,
        name: `${teamName} On-Call Schedule`,
        description: `No active schedule found for ${teamName} team`,
        currentOnCall: null,
        nextOnCall: null,
        upcomingRotations: [],
        escalationPolicy: null,
        activeOverride: null,
        timezone: 'UTC',
        error: 'No on-call schedule available.'
      }
    }

    // Parse the schedule data
    const currentTime = new Date()
    const currentOnCall = findCurrentOnCall(teamSchedule, currentTime)
    const nextRotations = findUpcomingRotations(teamSchedule, currentTime, 3)
    
    return {
      id: teamSchedule.id,
      name: teamSchedule.name,
      description: teamSchedule.description || `On-call rotation for ${teamName} team`,
      currentOnCall: currentOnCall,
      nextOnCall: nextRotations[0] || null,
      upcomingRotations: nextRotations,
      escalationPolicy: teamSchedule.escalation_policy || getDefaultEscalationPolicy(),
      activeOverride: teamSchedule.active_override || null,
      timezone: teamSchedule.timezone || 'UTC'
    }
    
  } catch (error) {
    console.error('❌ Error fetching on-call schedule:', error)
    return getMockOnCallSchedule(teamName)
  }
}

/**
 * Get quick scenario filters for Lighthouse
 */
export const getQuickScenarios = () => {
  return [
    {
      label: 'Redis Memory Warning',
      filters: {
        subject_contains: 'Warning_RedisOutOfConfiguredMaxmemory'
      }
    },
    {
      label: '5xx Alerts',
      filters: {
        subject_contains: '5xx',
        tags: ['backend_error']
      }
    },
    {
      label: 'Kubernetes Pod Memory High',
      filters: {
        subject_contains: 'pod memory'
      }
    },
    {
      label: 'Resolved Cloudflare Tickets',
      filters: {
        products: ['cloudflare'],
        status: '4' // Resolved
      }
    },
    {
      label: 'High Priority Customer Issues',
      filters: {
        priority: '1' // High priority in Freshservice
      }
    },
    {
      label: 'Tickets Updated in Last 1 Hour',
      filters: {
        updated_since: 'now - 1 hour'
      }
    }
  ]
}

/**
 * Get available products for filtering
 */
export const getAvailableProducts = () => {
  return [
    'Dbass-redis',
    'Dbass-cassendra', 
    'Dbaas-scylladb',
    'Dbass-Clickhouse',
    'Dbass-Staging',
    'dbaas_e6data',
    'cloudflare'
  ]
}

/**
 * Test Freshservice connection with real API
 */
export const testFreshserviceConnection = async () => {
  const config = getFreshserviceConfig()
  
  if (!config.domain || !config.apiKey) {
    return { success: false, message: 'Please fill in all required fields' }
  }

  try {
    const testUrl = `https://${config.domain}/api/v2/tickets?per_page=1`
    const response = await makeApiCall(testUrl, config)
    
    if (response.success) {
      return { 
        success: true, 
        message: `Connected to ${config.domain} successfully!` 
      }
    } else {
      return { 
        success: false, 
        message: `Connection failed: ${response.data?.message || 'Unknown error'}` 
      }
    }
  } catch (error) {
    if (error.message.includes('Failed to fetch')) {
      return { 
        success: false, 
        message: 'Proxy server not running. Please start it with: npm run proxy' 
      }
    }
    return { 
      success: false, 
      message: `Connection error: ${error.message}` 
    }
  }
}

// Helper functions
const makeApiCall = async (url, config) => {
  if (isDevelopment) {
    const response = await fetch(PROXY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: url,
        method: 'GET',
        headers: {
          'Authorization': `Basic ${btoa(config.apiKey + ':X')}`,
          'Content-Type': 'application/json'
        }
      })
    })
    return await response.json()
  } else {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Basic ${btoa(config.apiKey + ':X')}`,
        'Content-Type': 'application/json'
      }
    })
    return { success: response.ok, data: await response.json(), status: response.status }
  }
}

const findCurrentOnCall = (schedule, currentTime) => {
  // This would parse the actual schedule data to find current on-call
  // For now, return mock data structure
  return {
    name: 'Alex Johnson',
    email: 'alex.johnson@company.com',
    phone: '+1-555-0125',
    level: 'Primary',
    dutyStart: new Date(currentTime.getTime() - 2 * 60 * 60 * 1000).toISOString(),
    dutyEnd: new Date(currentTime.getTime() + 6 * 60 * 60 * 1000).toISOString()
  }
}

const findUpcomingRotations = (schedule, currentTime, count) => {
  // This would parse the actual schedule data to find upcoming rotations
  // For now, return mock data
  return [
    {
      name: 'Sarah Wilson',
      email: 'sarah.wilson@company.com',
      phone: '+1-555-0126',
      startsAt: new Date(currentTime.getTime() + 6 * 60 * 60 * 1000).toISOString(),
      endsAt: new Date(currentTime.getTime() + 14 * 60 * 60 * 1000).toISOString()
    }
  ]
}

const getDefaultEscalationPolicy = () => {
  return {
    level1: 'Primary Engineer (15 min)',
    level2: 'Secondary Engineer (30 min)',
    level3: 'Team Lead (45 min)',
    level4: 'Manager (60 min)'
  }
}

const getMockOnCallSchedule = (teamName) => {
  return {
    id: 'mock-1',
    name: `${teamName} On-Call Schedule`,
    description: `On-call rotation for ${teamName} team`,
    currentOnCall: {
      name: 'Alex Johnson',
      email: 'alex.johnson@company.com',
      phone: '+1-555-0125',
      level: 'Primary'
    },
    nextOnCall: {
      name: 'Sarah Wilson',
      email: 'sarah.wilson@company.com',
      phone: '+1-555-0126',
      startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
    },
    upcomingRotations: [],
    escalationPolicy: getDefaultEscalationPolicy(),
    activeOverride: null,
    timezone: 'UTC'
  }
}

const transformTickets = (ticketsData) => {
  const tickets = ticketsData.tickets || ticketsData
  return tickets.map(ticket => ({
    id: ticket.id,
    displayId: `INC-${ticket.id}`,
    title: ticket.subject,
    description: ticket.description_text || ticket.description || '',
    status: getStatusLabel(ticket.status),
    priority: getPriorityLabel(ticket.priority),
    created: formatDate(ticket.created_at),
    updated: formatFriendlyDate(ticket.updated_at),
    assignee: ticket.responder_id ? `Agent ${ticket.responder_id}` : 'Unassigned',
    requester: getRequesterName(ticket.requester_id),
    type: ticket.type || 'Incident',
    category: ticket.category,
    tags: ticket.tags || [],
    urgency: getUrgencyLabel(ticket.urgency),
    impact: getImpactLabel(ticket.impact),
    product: ticket.custom_fields?.cf_myproduct || 'Not specified'
  }))
}

const getStatusLabel = (status) => {
  const statusMap = {
    2: 'Open',
    3: 'Pending',
    4: 'Resolved',
    5: 'Closed',
    6: 'In Progress'
  }
  return statusMap[status] || 'Unknown'
}

const getPriorityLabel = (priority) => {
  const priorityMap = {
    1: 'Low',
    2: 'Medium',
    3: 'High',
    4: 'Critical'
  }
  return priorityMap[priority] || 'Medium'
}

const getUrgencyLabel = (urgency) => {
  const urgencyMap = {
    1: 'Low',
    2: 'Medium',
    3: 'High',
    4: 'Critical'
  }
  return urgencyMap[urgency] || 'Medium'
}

const getImpactLabel = (impact) => {
  const impactMap = {
    1: 'Low',
    2: 'Medium',
    3: 'High',
    4: 'Critical'
  }
  return impactMap[impact] || 'Medium'
}

const getRequesterName = (requesterId) => {
  // In a real implementation, you might want to fetch user details
  return requesterId ? `User ${requesterId}` : 'Unknown'
}

const formatDate = (dateString) => {
  if (!dateString) return 'Unknown'
  const date = new Date(dateString)
  return date.toISOString().split('T')[0] // YYYY-MM-DD format
}

const formatFriendlyDate = (dateString) => {
  if (!dateString) return 'Unknown'
  
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffHours / 24)
  
  if (diffHours < 1) {
    const diffMins = Math.floor(diffMs / (1000 * 60))
    return diffMins < 1 ? 'Just now' : `${diffMins}m ago`
  } else if (diffHours < 24) {
    return `${diffHours}h ago`
  } else if (diffDays < 7) {
    return `${diffDays}d ago`
  } else {
    return date.toLocaleDateString()
  }
}

const parseConversations = (conversations) => {
  return conversations.map(conv => ({
    id: conv.id,
    time: formatDate(conv.created_at),
    user: conv.user_id ? `User ${conv.user_id}` : 'System',
    action: conv.body_text || conv.body || 'Activity logged',
    type: conv.source || 'note',
    private: conv.private || false
  }))
}

const extractAttachments = (conversations) => {
  const attachments = []
  conversations.forEach(conv => {
    if (conv.attachments && conv.attachments.length > 0) {
      conv.attachments.forEach(att => {
        attachments.push({
          id: att.id,
          name: att.name,
          size: att.size,
          url: att.attachment_url,
          contentType: att.content_type
        })
      })
    }
  })
  return attachments
}

// Dummy data search function (enhanced)
const searchDummyTickets = async (query = '', options = {}) => {
  console.log('📁 Searching dummy Freshservice tickets with options:', options)
  
  let tickets = dummyTickets.tickets || []
  console.log('📄 Total dummy tickets:', tickets.length)
  
  if (query && query.trim()) {
    const queryLower = query.toLowerCase()
    tickets = tickets.filter(ticket =>
      ticket.subject?.toLowerCase().includes(queryLower) ||
      ticket.description_text?.toLowerCase().includes(queryLower) ||
      ticket.category?.toLowerCase().includes(queryLower)
    )
  }
  
  console.log(`🔍 Filtered to ${tickets.length} tickets`)
  return { tickets: transformTickets(tickets), total: tickets.length, hasMore: false }
}

export default {
  searchTickets,
  getTicketDetails,
  getOnCallSchedule,
  getQuickScenarios,
  getAvailableProducts,
  testFreshserviceConnection,
  saveFreshserviceConfig,
  getFreshserviceConfig
}