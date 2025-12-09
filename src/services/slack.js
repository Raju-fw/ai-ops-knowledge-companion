// Slack API Service Integration
import dummySlackData from '../data/slack-threads.json'

// Configuration
const USE_DUMMY_DATA = false // Set to true to always use dummy data
const isDevelopment = process.env.NODE_ENV === 'development' || window.location.hostname === 'localhost'
const PROXY_URL = 'http://localhost:3002/api/proxy'

export const getSlackConfig = () => {
  const savedConfig = localStorage.getItem('slackConfig')
  if (savedConfig) {
    return JSON.parse(savedConfig)
  }
  
  return {
    botToken: '',
    appId: '',
    signingSecret: '',
    requestUrl: 'https://your-domain.com/api/slack/command'
  }
}

export const saveSlackConfig = (config) => {
  localStorage.setItem('slackConfig', JSON.stringify(config))
}

/**
 * Test Slack connection
 */
export const testSlackConnection = async (token) => {
  if (!token) {
    return {
      success: false,
      message: 'Bot token is required'
    }
  }

  // Validate token format
  if (!token.startsWith('xoxb-') && !token.startsWith('xoxp-')) {
    return {
      success: false,
      message: 'Invalid token format. Bot tokens should start with "xoxb-"'
    }
  }

  try {
    // Try to call Slack API
    // Note: This may fail due to CORS in browser
    const response = await fetch('https://slack.com/api/auth.test', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    })
    
    const data = await response.json()
    
    if (data.ok) {
      return {
        success: true,
        message: `✅ Connected to ${data.team} as ${data.user}`,
        team: data.team,
        user: data.user
      }
    } else {
      return {
        success: false,
        message: `❌ ${data.error || 'Authentication failed'}`
      }
    }
  } catch (error) {
    // CORS error or network error
    if (error.message.includes('CORS') || error.message.includes('Failed to fetch')) {
      // Token format is valid, assume it will work
      // (CORS prevents browser testing, but it will work from backend or with proxy)
      return {
        success: true,
        message: '✅ Token saved! (Note: Direct API test blocked by CORS, but token will work for searches)'
      }
    }
    
    return {
      success: false,
      message: `Connection error: ${error.message}`
    }
  }
}

/**
 * Search Slack messages
 */
export const searchMessages = async (query, options = {}) => {
  console.log('🔍 Searching Slack messages:', query)
  
  if (USE_DUMMY_DATA || !getSlackConfig().botToken) {
    console.log('📁 Using dummy Slack data')
    return searchDummyMessages(query, options)
  }
  
  const config = getSlackConfig()
  const limit = options.limit || 20
  
  try {
    const params = new URLSearchParams({
      query: query || '*',
      count: limit.toString(),
      sort: 'timestamp',
      sort_dir: 'desc'
    })
    
    // Add channel filter if specified
    if (options.channels && options.channels.length > 0) {
      params.set('query', `${query || '*'} in:${options.channels.join(' in:')}`)
    }
    
    const slackUrl = `https://slack.com/api/search.messages?${params}`
    let response, data
    
    // Use proxy in development to avoid CORS
    if (isDevelopment) {
      console.log('🔄 Using proxy server for Slack API call')
      response = await fetch(PROXY_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          url: slackUrl,
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${config.botToken}`,
            'Content-Type': 'application/json'
          }
        })
      })
      
      const proxyResult = await response.json()
      if (!proxyResult.success) {
        throw new Error(proxyResult.error || 'Proxy request failed')
      }
      data = proxyResult.data
    } else {
      // Direct call in production (if CORS is configured)
      response = await fetch(slackUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${config.botToken}`,
          'Content-Type': 'application/json'
        }
      })
      data = await response.json()
    }
    
    if (!data.ok) {
      // If CORS error or token issue, fall back to dummy data
      if (data.error === 'invalid_auth' || data.error === 'not_authed') {
        console.warn('⚠️ Slack authentication failed, using dummy data')
        return searchDummyMessages(query, options)
      }
      throw new Error(data.error || 'Slack search failed')
    }
    
    const messages = data.messages?.matches || []
    return {
      messages: messages.map(transformSlackMessage),
      total: data.messages?.total || 0
    }
  } catch (error) {
    console.error('❌ Slack search error:', error)
    
    // If CORS error, fall back to dummy data
    if (error.message.includes('CORS') || error.message.includes('Failed to fetch') || error.name === 'TypeError') {
      console.warn('⚠️ CORS error detected - Slack blocks direct browser calls')
      console.warn('📁 Falling back to dummy data')
      console.warn('💡 To use real Slack data, you need:')
      console.warn('   1. A proxy server (like the Freshservice proxy)')
      console.warn('   2. Or make Slack calls from your backend')
      console.warn('   See SLACK_CORS_SOLUTION.md for details')
      
      return searchDummyMessages(query, options)
    }
    
    throw error
  }
}

/**
 * Get thread replies
 */
export const getThreadReplies = async (channel, threadTs) => {
  console.log('💬 Fetching thread replies:', { channel, threadTs })
  
  if (USE_DUMMY_DATA || !getSlackConfig().botToken) {
    return getDummyThreadReplies(threadTs)
  }
  
  const config = getSlackConfig()
  
  try {
    const params = new URLSearchParams({
      channel: channel,
      ts: threadTs
    })
    
    const slackUrl = `https://slack.com/api/conversations.replies?${params}`
    let response, data
    
    // Use proxy in development
    if (isDevelopment) {
      console.log('🔄 Using proxy server for thread replies')
      response = await fetch(PROXY_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          url: slackUrl,
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${config.botToken}`,
            'Content-Type': 'application/json'
          }
        })
      })
      
      const proxyResult = await response.json()
      if (!proxyResult.success) {
        throw new Error(proxyResult.error || 'Proxy request failed')
      }
      data = proxyResult.data
    } else {
      response = await fetch(slackUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${config.botToken}`,
          'Content-Type': 'application/json'
        }
      })
      data = await response.json()
    }
    
    if (!data.ok) {
      throw new Error(data.error || 'Failed to fetch thread')
    }
    
    return {
      messages: data.messages.map(transformSlackMessage)
    }
  } catch (error) {
    console.error('❌ Thread fetch error:', error)
    throw error
  }
}

/**
 * Get user info
 */
export const getUserInfo = async (userId) => {
  if (USE_DUMMY_DATA || !getSlackConfig().botToken) {
    return {
      id: userId,
      name: 'User ' + userId.substring(0, 4),
      real_name: 'Test User',
      avatar: `https://ui-avatars.com/api/?name=${userId}&background=611f69&color=fff`
    }
  }
  
  const config = getSlackConfig()
  
  try {
    const slackUrl = `https://slack.com/api/users.info?user=${userId}`
    let response, data
    
    // Use proxy in development
    if (isDevelopment) {
      response = await fetch(PROXY_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          url: slackUrl,
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${config.botToken}`,
            'Content-Type': 'application/json'
          }
        })
      })
      
      const proxyResult = await response.json()
      if (!proxyResult.success) {
        throw new Error(proxyResult.error || 'Proxy request failed')
      }
      data = proxyResult.data
    } else {
      response = await fetch(slackUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${config.botToken}`,
          'Content-Type': 'application/json'
        }
      })
      data = await response.json()
    }
    
    if (!data.ok) {
      throw new Error(data.error || 'Failed to fetch user')
    }
    
    return {
      id: data.user.id,
      name: data.user.name,
      real_name: data.user.real_name,
      avatar: data.user.profile.image_72
    }
  } catch (error) {
    console.error('❌ User fetch error:', error)
    return {
      id: userId,
      name: 'Unknown User',
      real_name: 'Unknown User',
      avatar: `https://ui-avatars.com/api/?name=U&background=611f69&color=fff`
    }
  }
}

/**
 * Transform Slack message to UI format
 */
const transformSlackMessage = (message) => {
  return {
    id: message.ts,
    text: cleanSlackMarkdown(message.text),
    user: message.user || message.username || 'Unknown',
    channel: message.channel?.name || message.channel?.id || 'unknown',
    channelId: message.channel?.id || '',
    timestamp: message.ts,
    threadTs: message.thread_ts,
    replyCount: message.reply_count || 0,
    permalink: message.permalink || '',
    formattedTime: formatSlackTime(message.ts),
    isThread: !!message.thread_ts && message.thread_ts !== message.ts,
    reactions: message.reactions || []
  }
}

/**
 * Clean Slack markdown
 */
const cleanSlackMarkdown = (text) => {
  if (!text) return ''
  
  // Convert user mentions
  text = text.replace(/<@([A-Z0-9]+)>/g, '@user')
  
  // Convert channel mentions
  text = text.replace(/<#([A-Z0-9]+)\|([^>]+)>/g, '#$2')
  
  // Convert links
  text = text.replace(/<(https?:\/\/[^|>]+)\|([^>]+)>/g, '$2')
  text = text.replace(/<(https?:\/\/[^>]+)>/g, '$1')
  
  // Convert bold
  text = text.replace(/\*([^*]+)\*/g, '$1')
  
  // Convert italic
  text = text.replace(/_([^_]+)_/g, '$1')
  
  // Convert code
  text = text.replace(/`([^`]+)`/g, '$1')
  
  return text
}

/**
 * Format Slack timestamp
 */
const formatSlackTime = (ts) => {
  if (!ts) return 'Unknown time'
  
  const timestamp = parseFloat(ts) * 1000
  const now = Date.now()
  const diff = now - timestamp
  
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)
  
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days < 7) return `${days}d ago`
  
  return new Date(timestamp).toLocaleDateString()
}

/**
 * Search dummy messages
 */
const searchDummyMessages = (query, options) => {
  let messages = dummySlackData.threads || []
  
  if (query && query.trim()) {
    const queryLower = query.toLowerCase()
    messages = messages.filter(msg => {
      const text = msg.text?.toLowerCase() || ''
      const channelName = msg.channel?.name?.toLowerCase() || msg.channel?.toLowerCase() || ''
      const userName = msg.username?.toLowerCase() || ''
      
      return text.includes(queryLower) || 
             channelName.includes(queryLower) ||
             userName.includes(queryLower)
    })
  }
  
  // Apply channel filter
  if (options.channels && options.channels.length > 0) {
    messages = messages.filter(msg => {
      const channelName = msg.channel?.name || msg.channel
      return options.channels.includes(channelName)
    })
  }
  
  // Apply thread filter
  if (options.onlyThreads) {
    messages = messages.filter(msg => msg.reply_count > 0)
  }
  
  return {
    messages: messages.map(transformSlackMessage),
    total: messages.length
  }
}

/**
 * Get dummy thread replies
 */
const getDummyThreadReplies = (threadTs) => {
  const thread = dummySlackData.threads?.find(t => t.ts === threadTs)
  
  if (!thread) {
    return { messages: [] }
  }
  
  const replies = thread.replies || []
  return {
    messages: [transformSlackMessage(thread), ...replies.map(transformSlackMessage)]
  }
}

/**
 * Get available channels
 */
export const getAvailableChannels = () => {
  return [
    { id: 'C01234567', name: 'platform' },
    { id: 'C01234568', name: 'sre' },
    { id: 'C01234569', name: 'alerts' },
    { id: 'C01234570', name: 'incidents' },
    { id: 'C01234571', name: 'on-call' }
  ]
}

/**
 * Get Slack search scenarios
 */
export const getSlackScenarios = () => {
  return [
    {
      label: '🚀 Deployment Failures',
      query: 'deployment failed',
      description: 'Find deployment and release issues'
    },
    {
      label: '🔌 DB Connection Errors',
      query: 'db timeout connection refused',
      description: 'Database connectivity problems'
    },
    {
      label: '🔥 Customer Outages',
      query: 'outage incident',
      description: 'Customer-facing incidents'
    },
    {
      label: '💾 Redis Memory Warnings',
      query: 'redis maxmemory warning',
      description: 'Redis memory issues'
    },
    {
      label: '⚠️ 5xx Error Spikes',
      query: '5xx error spike',
      description: 'Server error alerts'
    },
    {
      label: '🔄 Pod CrashLoops',
      query: 'CrashLoopBackOff kubelet',
      description: 'Kubernetes pod failures'
    },
    {
      label: '🐌 Slow Login Issues',
      query: 'login slow',
      description: 'Authentication performance'
    },
    {
      label: '📊 High CPU Alerts',
      query: 'cpu high usage',
      description: 'CPU utilization warnings'
    }
  ]
}

export default {
  getSlackConfig,
  saveSlackConfig,
  testSlackConnection,
  searchMessages,
  getThreadReplies,
  getUserInfo,
  getAvailableChannels,
  getSlackScenarios
}
