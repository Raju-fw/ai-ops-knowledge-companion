// Simple Express proxy server to handle CORS
const express = require('express')
const cors = require('cors')
const fetch = require('node-fetch')

const app = express()
const PORT = 3001

app.use(cors())
app.use(express.json())

// Confluence proxy
app.post('/api/confluence', async (req, res) => {
  const { url, method, headers, body } = req.body
  
  try {
    const response = await fetch(url, {
      method: method || 'GET',
      headers: headers,
      body: body ? JSON.stringify(body) : undefined
    })
    
    const data = await response.json()
    res.json({ success: response.ok, data, status: response.status })
  } catch (error) {
    res.status(500).json({ success: false, error: error.message })
  }
})

// Freshservice proxy
app.post('/api/freshservice', async (req, res) => {
  const { url, method, headers, body } = req.body
  
  try {
    const response = await fetch(url, {
      method: method || 'GET',
      headers: headers,
      body: body ? JSON.stringify(body) : undefined
    })
    
    const data = await response.json()
    res.json({ success: response.ok, data, status: response.status })
  } catch (error) {
    res.status(500).json({ success: false, error: error.message })
  }
})

// Slack proxy
app.post('/api/slack', async (req, res) => {
  const { url, method, headers, body } = req.body
  
  try {
    const response = await fetch(url, {
      method: method || 'GET',
      headers: headers,
      body: body ? JSON.stringify(body) : undefined
    })
    
    const data = await response.json()
    res.json({ success: response.ok, data, status: response.status })
  } catch (error) {
    res.status(500).json({ success: false, error: error.message })
  }
})

app.listen(PORT, () => {
  console.log(`Proxy server running on http://localhost:${PORT}`)
})
