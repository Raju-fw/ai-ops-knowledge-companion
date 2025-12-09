# Quick Start Guide

## 🚀 Get Started in 3 Steps

### 1. Install Dependencies
```bash
npm install
```

### 2. Start Development Server
```bash
npm run dev
```

### 3. Open Your Browser
Navigate to: **http://localhost:3000**

---

## 📱 UI Overview

### Dashboard (Home Page)
- Central search bar for asking operational questions
- 4 data source panels: Confluence, Freshservice, Slack, RCA Documents
- Quick stats showing query accuracy, response time, and usage

### Search Page
- Unified search across all data sources
- AI-powered answer at the top (using Azure GPT-4o-mini)
- Categorized results from:
  - Confluence documentation
  - Freshservice tickets
  - Slack discussions
- Color-coded badges for each source type

### Tickets Page
- Browse all Freshservice tickets
- Filter by status (Open, In Progress, Resolved)
- Search by ticket ID or title
- Click any ticket to see detailed modal with:
  - Full description
  - Resolution notes
  - Activity log timeline

### Slack Threads Page
- View team discussions in message bubble format
- Filter by channel
- Toggle "Show only relevant messages"
- Relevance badges (High, Medium, Low)

### Settings Page
- Configure Azure OpenAI credentials
- Test connection button
- Data source status indicators
- Pre-filled with your Azure credentials

---

## 🎨 Design Features

- **Dark theme** with blue/purple gradient accents
- **Smooth animations** on hover and interactions
- **Responsive layout** works on desktop and mobile
- **Card-based design** with shadows and rounded corners
- **Color-coded badges** for easy visual scanning
- **Loading spinners** for async operations

---

## 🔌 Ready for Integration

The UI is structured to easily plug in real APIs:

1. **Azure OpenAI** - See `src/services/azureOpenAI.js`
2. **Confluence API** - Add to `src/services/confluence.js`
3. **Freshservice API** - Add to `src/services/freshservice.js`
4. **Slack API** - Add to `src/services/slack.js`

All dummy data is clearly marked and can be replaced with API calls.

---

## 💡 Tips

- Use the sidebar to navigate between pages
- Try the search with any query to see the demo results
- Click on tickets to see the detailed modal view
- Test the Azure credentials in Settings page
- All data is currently dummy data for demonstration

---

## 🛠️ Tech Stack

- React 18 + Vite
- React Router for navigation
- Lucide React for icons
- Modern CSS with gradients and animations
- Fully responsive design

Enjoy exploring your AI Ops Knowledge Companion! 🎉
