# 🤖 AI Ops Knowledge Companion

> **Unified operational knowledge search powered by AI**  
> Search across Confluence, Freshservice, and Slack in one place with AI-generated insights.

[![React](https://img.shields.io/badge/React-18.2-blue.svg)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-5.0-646CFF.svg)](https://vitejs.dev/)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

---

## 🎯 **Overview**

AI Ops Knowledge Companion transforms how operations teams access their knowledge base. Instead of searching through multiple systems, get unified results from Confluence, Freshservice, and Slack with AI-powered summaries—all in one beautiful interface.

### **The Problem**
- 🚨 2 AM incident: Redis memory at 95%
- 📚 Information scattered across Confluence, Freshservice, and Slack
- ⏰ 15+ minutes wasted searching multiple systems
- 😫 Context switching kills productivity

### **Our Solution**
- 🎯 **One search** across all platforms
- 🤖 **AI-powered** contextual summaries
- ⚡ **30 seconds** instead of 15 minutes
- 💬 **Works in web** and Slack

---

## ✨ **Features**

### **🔍 Unified Search**
- Search across Confluence, Freshservice, and Slack simultaneously
- AI-generated summaries connecting information from all sources
- Intelligent ranking based on relevance and recency
- Shareable search URLs for team collaboration

### **📊 Dashboard**
- Live stats from all integrated sources
- Quick search scenarios for common issues
- Recent activity feed from Slack
- Today's summary cards

### **💬 Slack Integration**
- Browse Slack threads with full conversation history
- Quick scenario searches (deployments, errors, outages)
- View thread modal with replies and context
- Optional Slack bot with `/ops` slash command

### **⚙️ Easy Configuration**
- Simple settings page with test connections
- Visual status indicators (connected/not connected)
- Self-service setup—no IT dependency
- Environment variable configuration

### **🤖 AI-Powered**
- Azure OpenAI integration for contextual summaries
- Cross-reference insights across platforms
- Pattern recognition in operational data
- Smart recommendations

---

## 🚀 **Quick Start**

### **Prerequisites**
- Node.js 18+ and npm
- API credentials for:
  - Freshservice (domain + API key)
  - Slack (bot token)
  - Confluence (domain + API token)
  - Azure OpenAI (endpoint + API key)

### **Installation**

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/ai-ops-knowledge-companion.git
cd ai-ops-knowledge-companion

# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Edit .env with your credentials
nano .env

# Start development server
npm run dev

# Open browser
# Navigate to http://localhost:3000
```

### **Optional: Start Proxy Server (for Slack CORS)**

```bash
# In a separate terminal
node proxy-server.js

# Proxy runs on http://localhost:3002
```

---

## 📋 **Configuration**

### **1. Environment Variables**

Edit `.env` file with your credentials:

```env
# Freshservice
VITE_FRESHSERVICE_DOMAIN=yourcompany.freshservice.com
VITE_FRESHSERVICE_API_KEY=your_api_key

# Slack
VITE_SLACK_BOT_TOKEN=xoxb-your-token
VITE_USE_SLACK_PROXY=true

# Confluence
VITE_CONFLUENCE_DOMAIN=yourcompany.atlassian.net
VITE_CONFLUENCE_USERNAME=your-email@company.com
VITE_CONFLUENCE_API_TOKEN=your_token

# Azure OpenAI
VITE_AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com/
VITE_AZURE_OPENAI_API_KEY=your_key
VITE_AZURE_OPENAI_DEPLOYMENT=gpt-4
```

### **2. Get API Credentials**

**Freshservice:**
1. Go to Admin → API Settings
2. Generate new API key
3. Copy domain and API key

**Slack:**
1. Go to https://api.slack.com/apps
2. Create new app or select existing
3. Go to OAuth & Permissions
4. Add scopes: `channels:history`, `channels:read`, `chat:write`, `users:read`
5. Install app to workspace
6. Copy Bot User OAuth Token (starts with `xoxb-`)

**Confluence:**
1. Go to https://id.atlassian.com/manage-profile/security/api-tokens
2. Create API token
3. Copy domain, email, and token

**Azure OpenAI:**
1. Create Azure OpenAI resource
2. Deploy a model (e.g., gpt-4)
3. Copy endpoint and API key from Azure portal

### **3. Test Connections**

1. Start the app: `npm run dev`
2. Navigate to Settings page
3. Click "Test Connection" for each integration
4. Green checkmark = connected ✅
5. Red X = check credentials ❌

---

## 🏗️ **Project Structure**

```
ai-ops-knowledge-companion/
│
├── src/
│   ├── main.jsx              # React entry point
│   ├── App.jsx               # Main app component
│   ├── App.css               # Global styles
│   │
│   ├── components/           # Reusable components
│   │   ├── Sidebar.jsx
│   │   ├── Header.jsx
│   │   └── ...
│   │
│   ├── pages/                # Page components
│   │   ├── Dashboard.jsx
│   │   ├── Search.jsx
│   │   ├── SlackThreads.jsx
│   │   ├── Settings.jsx
│   │   └── ...
│   │
│   └── services/             # API integrations
│       ├── confluence.js
│       ├── freshservice.js
│       ├── slack.js
│       └── openai.js
│
├── public/                   # Static assets
├── proxy-server.js           # CORS proxy for Slack
├── package.json              # Dependencies
├── vite.config.js            # Vite configuration
└── index.html                # Entry HTML
```

---

## 🎨 **Screenshots**

### Dashboard
![Dashboard](screenshots/dashboard.png)
*Live stats and quick search scenarios*

### Unified Search
![Search Results](screenshots/search-results.png)
*Results from all platforms with AI summary*

### Slack Threads
![Slack Threads](screenshots/slack-threads.png)
*Browse team conversations with full context*

### Settings
![Settings](screenshots/settings.png)
*Easy configuration with test connections*

---

## 💬 **Slack Bot (Optional)**

### **Setup with n8n:**

1. Import `n8n-slack-ops-companion.json` workflow
2. Configure Slack webhook trigger
3. Add your API credentials to n8n nodes
4. Activate workflow
5. Create Slack slash command pointing to n8n webhook

### **Usage:**
```
/ops redis memory
/ops database timeout
/ops deployment failed
```

Bot responds with formatted results from all sources in ~3 seconds.

---

## 🛠️ **Development**

### **Available Scripts**

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Lint code
npm run lint
```

### **Tech Stack**

- **Frontend:** React 18, React Router
- **Build Tool:** Vite
- **Styling:** CSS3 with modern features
- **APIs:** REST APIs for all integrations
- **AI:** Azure OpenAI for summaries
- **Automation:** n8n for Slack bot (optional)

---

## 📊 **Business Impact**

### **Time Savings**
- **95% reduction** in knowledge lookup time
- **15 minutes → 30 seconds** per search
- Faster incident resolution

### **Cost Benefits**
- Reduced MTTR (Mean Time To Resolution)
- Less context switching overhead
- Improved team productivity
- Better knowledge retention

### **Team Efficiency**
- Self-service knowledge access
- Consistent information quality
- Faster onboarding (weeks → days)
- Reduced escalations

---

## 🎯 **Use Cases**

### **🚨 Incident Response**
- Quick access to runbooks and SOPs
- Previous incident history
- Team discussion context
- Escalation procedures

### **🔧 Daily Operations**
- Troubleshooting guides
- Configuration procedures
- Best practices
- Team knowledge sharing

### **👥 Team Onboarding**
- Self-service learning
- Institutional knowledge
- Process documentation
- Historical context

### **📋 Compliance & Audit**
- Procedure consistency
- Documentation tracking
- Audit trail
- Knowledge gap identification

---

## 🔒 **Security**

- ✅ All API calls use proper authentication
- ✅ Credentials stored in environment variables
- ✅ Data stays in your environment (no external storage)
- ✅ HTTPS recommended for production
- ✅ Role-based access control (via source systems)
- ✅ Audit logging available

---

## 🚀 **Deployment**

### **Option 1: Docker**
```bash
# Build image
docker build -t ai-ops-companion .

# Run container
docker run -p 3000:3000 --env-file .env ai-ops-companion
```

### **Option 2: Traditional Hosting**
```bash
# Build for production
npm run build

# Serve dist/ folder with any web server
# (nginx, Apache, Node.js, etc.)
```

### **Option 3: Cloud Platforms**
- **Vercel:** Connect GitHub repo, auto-deploy
- **Netlify:** Drag & drop dist/ folder
- **AWS/Azure/GCP:** Deploy to VM or container service

---

## 🤝 **Contributing**

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📝 **License**

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🙏 **Acknowledgments**

- React team for the amazing framework
- Vite for blazing fast build tool
- Azure OpenAI for AI capabilities
- n8n for workflow automation
- All the open-source contributors

---

## 📧 **Contact**

- **GitHub:** [@YOUR_USERNAME](https://github.com/YOUR_USERNAME)
- **Email:** your-email@example.com
- **Issues:** [GitHub Issues](https://github.com/YOUR_USERNAME/ai-ops-knowledge-companion/issues)

---

## 🎉 **Star History**

If you find this project helpful, please consider giving it a ⭐ on GitHub!

---

**Made with ❤️ for Operations Teams**
