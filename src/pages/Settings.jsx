import React, { useState, useEffect } from 'react'
import { Save, Check, AlertCircle, Key, Globe, Box, FileText, Ticket, MessageSquare } from 'lucide-react'
import Card from '../components/Card'
import { testConnection } from '../services/azureOpenAI'
import { testConfluenceConnection, saveConfluenceConfig, getConfluenceConfig } from '../services/confluence'
import { testFreshserviceConnection, saveFreshserviceConfig, getFreshserviceConfig } from '../services/freshservice'
import { testSlackConnection, saveSlackConfig, getSlackConfig } from '../services/slack'
import './Settings.css'

const Settings = () => {
  const [config, setConfig] = useState({
    endpoint: 'https://noc-westus-ai-prod01.openai.azure.com/',
    deploymentName: 'gpt-4o-mini-2024-07-18',
    apiKey: 'aee93a31837041c98ff5d40ceaf45150',
    modelName: 'gpt-4o-mini',
    apiVersion: '2025-03-01-preview',
    resourceName: 'noc-westus-ai-prod01'
  })

  const [confluenceConfig, setConfluenceConfig] = useState({
    baseUrl: '',
    email: '',
    apiToken: '',
    personalAccessToken: '',
    spaceKeys: ''
  })

  const [freshserviceConfig, setFreshserviceConfig] = useState({
    domain: '',
    apiKey: '',
    workspace: ''
  })

  const [slackConfig, setSlackConfig] = useState({
    botToken: '',
    appId: '',
    signingSecret: '',
    requestUrl: 'https://your-domain.com/api/slack/command'
  })

  const [saved, setSaved] = useState(false)
  const [testResult, setTestResult] = useState(null)
  const [confluenceTestResult, setConfluenceTestResult] = useState(null)
  const [freshserviceTestResult, setFreshserviceTestResult] = useState(null)
  const [slackTestResult, setSlackTestResult] = useState(null)

  useEffect(() => {
    // Load saved configurations
    const savedConfluence = getConfluenceConfig()
    if (savedConfluence.baseUrl) {
      setConfluenceConfig({
        ...savedConfluence,
        spaceKeys: savedConfluence.spaceKeys?.join(', ') || ''
      })
    }

    const savedFreshservice = getFreshserviceConfig()
    if (savedFreshservice.domain) {
      setFreshserviceConfig(savedFreshservice)
    }

    const savedSlack = getSlackConfig()
    if (savedSlack.botToken) {
      setSlackConfig(savedSlack)
    }
  }, [])

  const handleChange = (field, value) => {
    setConfig(prev => ({ ...prev, [field]: value }))
    setSaved(false)
  }

  const handleSave = () => {
    localStorage.setItem('azureConfig', JSON.stringify(config))
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  const handleTest = async () => {
    setTestResult({ status: 'testing' })
    
    try {
      const success = await testConnection()
      if (success) {
        setTestResult({
          status: 'success',
          message: 'Connection successful! Azure LLM is ready to use.'
        })
      } else {
        setTestResult({
          status: 'error',
          message: 'Connection failed. Please check your credentials.'
        })
      }
    } catch (error) {
      setTestResult({
        status: 'error',
        message: error.message
      })
    }
  }

  const handleConfluenceChange = (field, value) => {
    setConfluenceConfig(prev => ({ ...prev, [field]: value }))
  }

  const handleSaveConfluence = () => {
    const configToSave = {
      ...confluenceConfig,
      spaceKeys: confluenceConfig.spaceKeys
        .split(',')
        .map(s => s.trim())
        .filter(s => s)
    }
    saveConfluenceConfig(configToSave)
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  const handleTestConfluence = async () => {
    setConfluenceTestResult({ status: 'testing' })
    
    const configToTest = {
      ...confluenceConfig,
      spaceKeys: confluenceConfig.spaceKeys
        .split(',')
        .map(s => s.trim())
        .filter(s => s)
    }
    saveConfluenceConfig(configToTest)
    
    const result = await testConfluenceConnection()
    setConfluenceTestResult({
      status: result.success ? 'success' : 'error',
      message: result.message
    })
  }

  const handleFreshserviceChange = (field, value) => {
    // Validate domain format
    if (field === 'domain') {
      // Remove protocol if user enters it
      value = value.replace(/^https?:\/\//, '')
      // Ensure it ends with .freshservice.com
      if (value && !value.endsWith('.freshservice.com')) {
        if (!value.includes('.')) {
          value = value + '.freshservice.com'
        }
      }
    }
    setFreshserviceConfig(prev => ({ ...prev, [field]: value }))
  }

  const handleSaveFreshservice = () => {
    saveFreshserviceConfig(freshserviceConfig)
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  const handleTestFreshservice = async () => {
    setFreshserviceTestResult({ status: 'testing' })
    
    saveFreshserviceConfig(freshserviceConfig)
    
    const result = await testFreshserviceConnection()
    setFreshserviceTestResult({
      status: result.success ? 'success' : 'error',
      message: result.message
    })
  }

  const handleSlackChange = (field, value) => {
    setSlackConfig(prev => ({ ...prev, [field]: value }))
  }

  const handleSaveSlack = () => {
    saveSlackConfig(slackConfig)
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  const handleTestSlack = async () => {
    if (!slackConfig.botToken) {
      setSlackTestResult({
        status: 'error',
        message: 'Please enter a Bot Token first'
      })
      return
    }
    
    setSlackTestResult({ status: 'testing' })
    
    // Save config first
    saveSlackConfig(slackConfig)
    
    // Test connection with the bot token
    const result = await testSlackConnection(slackConfig.botToken)
    setSlackTestResult({
      status: result.success ? 'success' : 'error',
      message: result.message
    })
  }

  return (
    <div className="settings-page">
      <div className="settings-header">
        <h1>Settings</h1>
        <p className="subtitle">Configure Azure OpenAI credentials and data sources</p>
      </div>

      <div className="settings-content">
        {/* Azure OpenAI Configuration */}
        <Card className="settings-card">
          <div className="card-title">
            <Key size={24} className="title-icon" />
            <h2>Azure OpenAI Configuration</h2>
          </div>

          <div className="form-group">
            <label>
              <Globe size={16} />
              Azure OpenAI Endpoint
            </label>
            <input
              type="text"
              value={config.endpoint}
              onChange={(e) => handleChange('endpoint', e.target.value)}
              placeholder="https://your-resource.openai.azure.com/"
              className="form-input"
            />
            <span className="form-hint">Your Azure OpenAI resource endpoint URL</span>
          </div>

          <div className="form-group">
            <label>
              <Box size={16} />
              Deployment Name
            </label>
            <input
              type="text"
              value={config.deploymentName}
              onChange={(e) => handleChange('deploymentName', e.target.value)}
              placeholder="gpt-4o-mini-2024-07-18"
              className="form-input"
            />
            <span className="form-hint">The name of your model deployment</span>
          </div>

          <div className="form-group">
            <label>
              <Key size={16} />
              API Key
            </label>
            <input
              type="password"
              value={config.apiKey}
              onChange={(e) => handleChange('apiKey', e.target.value)}
              placeholder="Enter your API key"
              className="form-input"
            />
            <span className="form-hint">Your Azure OpenAI API key (stored securely)</span>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Model Name</label>
              <input
                type="text"
                value={config.modelName}
                onChange={(e) => handleChange('modelName', e.target.value)}
                placeholder="gpt-4o-mini"
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label>API Version</label>
              <input
                type="text"
                value={config.apiVersion}
                onChange={(e) => handleChange('apiVersion', e.target.value)}
                placeholder="2025-03-01-preview"
                className="form-input"
              />
            </div>
          </div>

          <div className="form-group">
            <label>Resource Name</label>
            <input
              type="text"
              value={config.resourceName}
              onChange={(e) => handleChange('resourceName', e.target.value)}
              placeholder="noc-westus-ai-prod01"
              className="form-input"
            />
            <span className="form-hint">Azure resource name</span>
          </div>

          {testResult && (
            <div className={`test-result ${testResult.status}`}>
              {testResult.status === 'testing' && (
                <>
                  <div className="spinner-small"></div>
                  <span>Testing connection...</span>
                </>
              )}
              {testResult.status === 'success' && (
                <>
                  <Check size={20} />
                  <span>{testResult.message}</span>
                </>
              )}
              {testResult.status === 'error' && (
                <>
                  <AlertCircle size={20} />
                  <span>{testResult.message}</span>
                </>
              )}
            </div>
          )}

          <div className="form-actions">
            <button className="btn-secondary" onClick={handleTest}>
              Test Connection
            </button>
            <button className="btn-primary" onClick={handleSave}>
              <Save size={18} />
              {saved ? 'Saved!' : 'Save Configuration'}
            </button>
          </div>
        </Card>

        {/* Confluence Configuration */}
        <Card className="settings-card">
          <div className="card-title">
            <FileText size={24} className="title-icon" style={{ color: '#3b82f6' }} />
            <h2>Confluence Configuration</h2>
          </div>

          <div className="form-group">
            <label>
              <Globe size={16} />
              Confluence Base URL
            </label>
            <input
              type="text"
              value={confluenceConfig.baseUrl}
              onChange={(e) => handleConfluenceChange('baseUrl', e.target.value)}
              placeholder="https://your-company.atlassian.net/wiki"
              className="form-input"
            />
            <span className="form-hint">Your Confluence instance URL</span>
          </div>

          <div className="form-group">
            <label>
              <Key size={16} />
              Personal Access Token (For SSO)
            </label>
            <input
              type="password"
              value={confluenceConfig.personalAccessToken || ''}
              onChange={(e) => handleConfluenceChange('personalAccessToken', e.target.value)}
              placeholder="Enter your Personal Access Token"
              className="form-input"
            />
            <span className="form-hint">
              <strong>⭐ Recommended for SSO:</strong> Generate in Confluence → Profile → Personal Access Tokens
            </span>
          </div>

          <div style={{ 
            background: '#1e293b', 
            padding: '1rem', 
            borderRadius: '8px', 
            marginBottom: '1rem',
            border: '1px solid #334155'
          }}>
            <p style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
              <strong>OR use Username/Password (for non-SSO):</strong>
            </p>
          </div>

          <div className="form-group">
            <label>Username / Email (Optional)</label>
            <input
              type="text"
              value={confluenceConfig.email}
              onChange={(e) => handleConfluenceChange('email', e.target.value)}
              placeholder="Only if not using Personal Access Token"
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label>Password / API Token (Optional)</label>
            <input
              type="password"
              value={confluenceConfig.apiToken}
              onChange={(e) => handleConfluenceChange('apiToken', e.target.value)}
              placeholder="Only if not using Personal Access Token"
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label>Space Keys (Optional)</label>
            <input
              type="text"
              value={confluenceConfig.spaceKeys}
              onChange={(e) => handleConfluenceChange('spaceKeys', e.target.value)}
              placeholder="SPACE1, SPACE2, SPACE3"
              className="form-input"
            />
            <span className="form-hint">Comma-separated list of space keys to search (leave empty for all spaces)</span>
          </div>

          {confluenceTestResult && (
            <div className={`test-result ${confluenceTestResult.status}`}>
              {confluenceTestResult.status === 'testing' && (
                <>
                  <div className="spinner-small"></div>
                  <span>Testing connection...</span>
                </>
              )}
              {confluenceTestResult.status === 'success' && (
                <>
                  <Check size={20} />
                  <span>{confluenceTestResult.message}</span>
                </>
              )}
              {confluenceTestResult.status === 'error' && (
                <>
                  <AlertCircle size={20} />
                  <span>{confluenceTestResult.message}</span>
                </>
              )}
            </div>
          )}

          <div className="form-actions">
            <button className="btn-secondary" onClick={handleTestConfluence}>
              Test Connection
            </button>
            <button className="btn-primary" onClick={handleSaveConfluence}>
              <Save size={18} />
              Save Confluence Config
            </button>
          </div>
        </Card>

        {/* Freshservice Configuration */}
        <Card className="settings-card">
          <div className="card-title">
            <Ticket size={24} className="title-icon" style={{ color: '#8b5cf6' }} />
            <h2>Freshservice Configuration</h2>
            {freshserviceTestResult?.status === 'success' && (
              <div className="connection-badge connected">
                <Check size={14} />
                Connected
              </div>
            )}
          </div>

          <div className="form-group">
            <label>
              <Globe size={16} />
              Freshservice Domain
            </label>
            <input
              type="text"
              value={freshserviceConfig.domain}
              onChange={(e) => handleFreshserviceChange('domain', e.target.value)}
              placeholder="your-company.freshservice.com"
              className="form-input"
            />
            <span className="form-hint">Your Freshservice domain (without https://)</span>
          </div>

          <div className="form-group">
            <label>
              <Key size={16} />
              API Key
            </label>
            <input
              type="password"
              value={freshserviceConfig.apiKey}
              onChange={(e) => handleFreshserviceChange('apiKey', e.target.value)}
              placeholder="Enter your Freshservice API key"
              className="form-input"
            />
            {freshserviceConfig.apiKey && (
              <div style={{ 
                marginTop: '0.5rem', 
                padding: '0.5rem', 
                background: 'var(--bg-secondary)', 
                borderRadius: '6px',
                fontSize: '12px',
                color: 'var(--text-tertiary)'
              }}>
                API Key: {freshserviceConfig.apiKey.substring(0, 8)}...{freshserviceConfig.apiKey.slice(-4)}
              </div>
            )}
            <span className="form-hint">
              Find in: Profile Settings → API Key
            </span>
          </div>

          <div className="form-group">
            <label>Workspace ID (Optional)</label>
            <input
              type="text"
              value={freshserviceConfig.workspace}
              onChange={(e) => handleFreshserviceChange('workspace', e.target.value)}
              placeholder="e.g., 24"
              className="form-input"
            />
            <span className="form-hint">
              If you use workspaces, enter your workspace ID (e.g., 24 for FCC). Find it in the URL when viewing tickets.
            </span>
          </div>

          {freshserviceTestResult && (
            <div className={`test-result ${freshserviceTestResult.status}`}>
              {freshserviceTestResult.status === 'testing' && (
                <>
                  <div className="spinner-small"></div>
                  <span>Testing connection...</span>
                </>
              )}
              {freshserviceTestResult.status === 'success' && (
                <>
                  <Check size={20} />
                  <span>{freshserviceTestResult.message}</span>
                </>
              )}
              {freshserviceTestResult.status === 'error' && (
                <>
                  <AlertCircle size={20} />
                  <span>{freshserviceTestResult.message}</span>
                </>
              )}
            </div>
          )}

          <div className="form-actions">
            <button className="btn-secondary" onClick={handleTestFreshservice}>
              Test Connection
            </button>
            <button className="btn-primary" onClick={handleSaveFreshservice}>
              <Save size={18} />
              Save Freshservice Config
            </button>
          </div>
        </Card>

        {/* Slack Configuration */}
        <Card className="settings-card">
          <div className="card-title">
            <MessageSquare size={24} className="title-icon" style={{ color: '#611f69' }} />
            <h2>Slack Configuration</h2>
          </div>

          <div className="form-group">
            <label>
              <Key size={16} />
              Slack Bot Token
            </label>
            <input
              type="password"
              value={slackConfig.botToken}
              onChange={(e) => handleSlackChange('botToken', e.target.value)}
              placeholder="xoxb-your-bot-token"
              className="form-input"
            />
            <span className="form-hint">
              Bot token with search:read, channels:history, and users:read scopes. Get from: <a href="https://api.slack.com/apps" target="_blank" rel="noopener noreferrer">Slack API</a>
            </span>
          </div>

          <div className="form-group">
            <label>Slack App ID</label>
            <input
              type="text"
              value={slackConfig.appId}
              onChange={(e) => handleSlackChange('appId', e.target.value)}
              placeholder="A01234567"
              className="form-input"
            />
            <span className="form-hint">Your Slack App ID (found in app settings)</span>
          </div>

          <div className="form-group">
            <label>Signing Secret</label>
            <input
              type="password"
              value={slackConfig.signingSecret}
              onChange={(e) => handleSlackChange('signingSecret', e.target.value)}
              placeholder="Your signing secret"
              className="form-input"
            />
            <span className="form-hint">Used to verify requests from Slack (found in app settings)</span>
          </div>

          <div className="form-group">
            <label>Request URL (Read-only)</label>
            <input
              type="text"
              value={slackConfig.requestUrl}
              readOnly
              className="form-input readonly"
            />
            <span className="form-hint">Use this URL for Slash Commands and Interactivity in your Slack app settings</span>
          </div>

          {slackTestResult && (
            <div className={`test-result ${slackTestResult.status}`}>
              {slackTestResult.status === 'testing' && (
                <>
                  <div className="spinner-small"></div>
                  <span>Testing connection...</span>
                </>
              )}
              {slackTestResult.status === 'success' && (
                <>
                  <Check size={20} />
                  <span>{slackTestResult.message}</span>
                </>
              )}
              {slackTestResult.status === 'error' && (
                <>
                  <AlertCircle size={20} />
                  <span>{slackTestResult.message}</span>
                </>
              )}
            </div>
          )}

          <div className="form-actions">
            <button className="btn-secondary" onClick={handleTestSlack}>
              Test Connection
            </button>
            <button className="btn-primary" onClick={handleSaveSlack}>
              <Save size={18} />
              Save Slack Config
            </button>
          </div>
        </Card>

        <Card className="info-card">
          <AlertCircle size={20} className="info-icon" />
          <div>
            <h3>Configuration Guide</h3>
            <p>Configure each data source above to enable real-time search and AI-powered answers. All credentials are stored securely in your browser's local storage.</p>
          </div>
        </Card>
      </div>
    </div>
  )
}

export default Settings
