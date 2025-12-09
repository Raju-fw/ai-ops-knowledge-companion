// Confluence API Service Integration
import { searchDummyConfluence } from '../data/dummyConfluenceData'

export const getConfluenceConfig = () => {
  const savedConfig = localStorage.getItem('confluenceConfig')
  if (savedConfig) {
    return JSON.parse(savedConfig)
  }
  
  return {
    baseUrl: '', // e.g., https://your-company.atlassian.net/wiki
    username: '', // For on-premise: username, For cloud: email
    password: '', // For on-premise: password, For cloud: API token
    authType: 'basic', // 'basic', 'token', or 'bearer'
    personalAccessToken: '', // For SSO: Personal Access Token
    spaceKeys: [] // Optional: specific spaces to search
  }
}

export const saveConfluenceConfig = (config) => {
  localStorage.setItem('confluenceConfig', JSON.stringify(config))
}

// Cache for loaded data
let cachedData = null

/**
 * Search Confluence pages using local JSON files
 * @param {string} query - Search query
 * @param {number} limit - Number of results to return
 */
export const searchConfluence = async (query, limit = 10) => {
  console.log('🔍 searchConfluence called with:', { query, limit })
  console.log('📁 Using dummy Confluence data')
  
  try {
    // Use dummy data for prototype
    const results = searchDummyConfluence(query)
    console.log('✅ Found', results.length, 'matching documents')
    
    // Transform to expected format
    const transformedResults = results.slice(0, limit).map(doc => ({
      id: doc.id,
      title: doc.title,
      space: doc.space,
      tags: doc.tags,
      excerpt: doc.content,
      lastUpdated: doc.lastUpdated,
      url: doc.url,
      content: doc.content
    }))
    
    return transformedResults
  } catch (error) {
    console.error('❌ Error searching Confluence:', error)
    return []
  }
}

// Legacy function - keeping for compatibility
export const searchConfluenceLegacy = async (query, limit = 10) => {
  console.log('🔍 searchConfluenceLegacy called with:', { query, limit })
  console.log('📁 Using local Confluence JSON data')
  
  try {
    // Load data if not cached
    if (!cachedData) {
      console.log('📥 Loading JSON files...')
      
      // Try to fetch the JSON files
      const allSpacesResponse = await fetch('/src/data/confluence-all-spaces.json')
      console.log('📄 All spaces response status:', allSpacesResponse.status)
      
      const dbaasResponse = await fetch('/src/data/dbaas-pages.json')
      console.log('📄 DBaaS response status:', dbaasResponse.status)
      
      if (!allSpacesResponse.ok || !dbaasResponse.ok) {
        throw new Error('Failed to load JSON files')
      }
      
      const allSpacesData = await allSpacesResponse.json()
      console.log('📊 All spaces data loaded:', allSpacesData.results?.length || 0, 'pages')
      
      const dbaasData = await dbaasResponse.json()
      console.log('📊 DBaaS data loaded:', dbaasData.results?.length || 0, 'pages')
      
      cachedData = [
        ...(allSpacesData.results || []),
        ...(dbaasData.results || [])
      ]
      console.log('✅ Data loaded and cached:', cachedData.length, 'pages')
    }
    
    // Use cached data
    const allResults = cachedData
    console.log('📄 Total pages available:', allResults.length)
    
    // Filter results based on query (search in title, space, and body)
    // Support multiple keywords separated by space (OR logic)
    const keywords = query.toLowerCase().split(' ').filter(k => k.length > 0)
    
    const filteredResults = allResults.filter(page => {
      const searchText = [
        page.title || '',
        page.space?.name || '',
        page.body?.view?.value || '',
        page.excerpt || ''
      ].join(' ').toLowerCase()
      
      // Match if ANY keyword is found
      return keywords.some(keyword => searchText.includes(keyword))
    })
    
    console.log('🔍 Filtered results:', filteredResults.length)
    
    // Limit results
    const limitedResults = filteredResults.slice(0, limit)
    
    // Transform to UI format
    const transformedResults = limitedResults.map(page => ({
      id: page.id,
      title: page.title,
      excerpt: extractExcerpt(page.body?.view?.value || page.excerpt || '', 200),
      url: `https://confluence.freshworks.com/wiki/spaces/${page.space?.key}/pages/${page.id}`,
      lastUpdated: formatDate(page.version?.when || page.history?.lastUpdated?.when),
      space: page.space?.name || 'Unknown',
      type: page.type
    }))
    
    console.log('✅ Returning', transformedResults.length, 'results')
    return transformedResults
    
  } catch (error) {
    console.error('❌ Error loading Confluence JSON:', error)
    throw new Error('Failed to load Confluence data: ' + error.message)
  }
}

/**
 * Get a specific Confluence page by ID
 */
export const getConfluencePage = async (pageId) => {
  // Not implemented for JSON version
  throw new Error('getConfluencePage not available with JSON data')
}

/**
 * Test Confluence connection
 */
export const testConfluenceConnection = async () => {
  try {
    // Test by loading a small amount of data
    const results = await searchConfluence('test', 1)
    return { 
      success: true, 
      message: `Connection successful! Found ${cachedData?.length || 0} pages in local data.` 
    }
  } catch (error) {
    return { 
      success: false, 
      message: `Failed to load local data: ${error.message}` 
    }
  }
}

/**
 * Get list of available Confluence spaces
 */
export const getConfluenceSpaces = async () => {
  // Not implemented for JSON version
  throw new Error('getConfluenceSpaces not available with JSON data')
}

// Helper function to extract plain text excerpt from HTML
const extractExcerpt = (html, maxLength = 200) => {
  if (!html) return 'No description available'
  
  // Remove HTML tags
  const text = html.replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim()
  
  if (text.length <= maxLength) {
    return text
  }
  
  return text.substring(0, maxLength).trim() + '...'
}

// Helper function to format date
const formatDate = (dateString) => {
  if (!dateString) return 'Unknown'
  try {
    const date = new Date(dateString)
    return date.toISOString().split('T')[0] // YYYY-MM-DD format
  } catch {
    return 'Unknown'
  }
}

export default {
  searchConfluence,
  getConfluencePage,
  testConfluenceConnection,
  getConfluenceSpaces,
  saveConfluenceConfig,
  getConfluenceConfig
}
