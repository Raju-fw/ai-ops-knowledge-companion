// Azure OpenAI Service Integration
// This file shows how to integrate with Azure OpenAI API

const getConfig = () => {
  // Try to get config from localStorage (set in Settings page)
  const savedConfig = localStorage.getItem('azureConfig')
  if (savedConfig) {
    return JSON.parse(savedConfig)
  }
  
  // Default configuration
  return {
    endpoint: 'https://noc-westus-ai-prod01.openai.azure.com/',
    deploymentName: 'gpt-4o-mini-2024-07-18',
    apiKey: 'aee93a31837041c98ff5d40ceaf45150',
    modelName: 'gpt-4o-mini',
    apiVersion: '2025-03-01-preview',
    resourceName: 'noc-westus-ai-prod01'
  }
}

export const queryAzureOpenAI = async (userQuery, context) => {
  const config = getConfig()
  
  const url = `${config.endpoint}openai/deployments/${config.deploymentName}/chat/completions?api-version=${config.apiVersion}`
  
  const systemPrompt = `You are an operational assistant for NOC, SRE, and Support teams. 
Analyze the provided operational documents and provide a clear, actionable summary.
Focus on:
- Key root causes mentioned
- Recommended actions and mitigation steps
- Related issues or patterns
Keep your response concise (4-6 sentences) and technical.`

  // Build context string from Confluence pages with full content
  let contextString = 'Operational Documents:\n\n'
  if (context.confluencePages && context.confluencePages.length > 0) {
    context.confluencePages.forEach((page, i) => {
      contextString += `Document ${i + 1}:\n`
      contextString += `Title: ${page.title}\n`
      contextString += `Space: ${page.space}\n`
      if (page.tags && page.tags.length > 0) {
        contextString += `Tags: ${page.tags.join(', ')}\n`
      }
      contextString += `Content: ${page.content || page.excerpt}\n\n`
    })
  } else {
    contextString += 'No relevant documentation found.\n'
  }

  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: `${contextString}\n\nUser Query: "${userQuery}"\n\nBased on the documents above, summarize the key root causes and recommended actions related to this query.` }
  ]

  try {
    // Use proxy server to avoid CORS
    const response = await fetch('http://localhost:3002/api/proxy', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        url: url,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'api-key': config.apiKey
        },
        body: {
          messages,
          temperature: 0.7,
          max_tokens: 300,
          top_p: 0.95
        }
      })
    })

    const result = await response.json()
    
    if (!result.success) {
      throw new Error(`Azure OpenAI API error: ${result.status}`)
    }

    return result.data.choices[0].message.content
  } catch (error) {
    console.error('Error calling Azure OpenAI:', error)
    throw error
  }
}

export const testConnection = async () => {
  const config = getConfig()
  
  const url = `${config.endpoint}openai/deployments/${config.deploymentName}/chat/completions?api-version=${config.apiVersion}`
  
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': config.apiKey
      },
      body: JSON.stringify({
        messages: [{ role: 'user', content: 'Hello' }],
        max_tokens: 10
      })
    })

    return response.ok
  } catch (error) {
    console.error('Connection test failed:', error)
    return false
  }
}
