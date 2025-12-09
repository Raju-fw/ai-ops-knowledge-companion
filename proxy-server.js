// Proxy server to handle CORS for API calls
const express = require('express')
const cors = require('cors')
const fetch = require('node-fetch')

const app = express()
const PORT = 3002

// Enable CORS for all routes
app.use(cors())
app.use(express.json())

// Generic proxy endpoint
app.post('/api/proxy', async (req, res) => {
  const { url, method = 'GET', headers = {}, body } = req.body
  
  console.log(`[PROXY] ${method} ${url}`)
  console.log(`[PROXY] Headers:`, JSON.stringify(headers, null, 2))
  
  try {
    const fetchOptions = {
      method,
      headers: {
        ...headers,
        'User-Agent': 'AI-Ops-Knowledge-Companion/1.0'
      }
    }
    
    if (body && method !== 'GET') {
      fetchOptions.body = JSON.stringify(body)
    }
    
    const response = await fetch(url, fetchOptions)
    const contentType = response.headers.get('content-type')
    
    console.log(`[PROXY] Response: ${response.status} ${response.statusText}`)
    console.log(`[PROXY] Content-Type: ${contentType}`)
    
    let data
    if (contentType && contentType.includes('application/json')) {
      data = await response.json()
      console.log(`[PROXY] JSON Response:`, JSON.stringify(data).substring(0, 200))
    } else {
      data = await response.text()
      console.log(`[PROXY] Text Response (first 200 chars):`, data.substring(0, 200))
    }
    
    res.status(response.status).json({
      success: response.ok,
      status: response.status,
      data: data
    })
  } catch (error) {
    console.error(`[PROXY] Error:`, error.message)
    res.status(500).json({
      success: false,
      error: error.message
    })
  }
})

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Proxy server is running' })
})

app.listen(PORT, () => {
  console.log(`✅ Proxy server running on http://localhost:${PORT}`)
  console.log(`   Health check: http://localhost:${PORT}/health`)
  console.log(`   Proxy endpoint: http://localhost:${PORT}/api/proxy`)
})
