# Configuration Guide - AI Ops Knowledge Companion

This guide will help you connect your internal Confluence, Freshservice, and Slack instances to the AI Ops Knowledge Companion.

## Table of Contents
1. [Azure OpenAI Setup](#azure-openai-setup)
2. [Confluence Setup](#confluence-setup)
3. [Freshservice Setup](#freshservice-setup)
4. [Slack Setup](#slack-setup)

---

## Azure OpenAI Setup

Your Azure OpenAI credentials are already pre-configured:

- **Endpoint**: `https://noc-westus-ai-prod01.openai.azure.com/`
- **Deployment**: `gpt-4o-mini-2024-07-18`
- **Model**: `gpt-4o-mini`
- **API Key**: `aee93a31837041c98ff5d40ceaf45150`
- **API Version**: `2025-03-01-preview`

You can test the connection in the Settings page.

---

## Confluence Setup

### Step 1: Get Your Confluence URL
Your Confluence base URL should look like:
- **Cloud**: `https://your-company.atlassian.net/wiki`
- **Server/Data Center**: `https://confluence.your-company.com`

### Step 2: Generate API Token

For **Atlassian Cloud**:
1. Go to: https://id.atlassian.com/manage-profile/security/api-tokens
2. Click "Create API token"
3. Give it a name (e.g., "AI Ops Companion")
4. Copy the token (you won't see it again!)

For **Confluence Server/Data Center**:
1. Use your username and password
2. Or create a Personal Access Token in your profile settings

### Step 3: Configure in App

1. Open the app and go to **Settings**
2. Scroll to **Confluence Configuration**
3. Fill in:
   - **Base URL**: Your Confluence URL
   - **Email**: Your Confluence account email
   - **API Token**: The token you generated
   - **Space Keys** (optional): Comma-separated list like `ENG, OPS, SRE`

4. Click **Test Connection** to verify
5. Click **Save Confluence Config**

### Required Permissions
Your Confluence account needs:
- Read access to the spaces you want to search
- View page permissions

### API Endpoints Used
- `/rest/api/content/search` - Search pages
- `/rest/api/content/{id}` - Get page details
- `/rest/api/space` - List spaces

---

## Freshservice Setup

### Step 1: Get Your Domain
Your Freshservice domain looks like:
- `your-company.freshservice.com`

Just enter the domain name (without `https://`)

### Step 2: Generate API Key

1. Log in to your Freshservice account
2. Click on your **profile picture** (top right)
3. Go to **Profile Settings**
4. Click on **API Key** in the left sidebar
5. Copy your API key (or generate a new one)

### Step 3: Configure in App

1. Open the app and go to **Settings**
2. Scroll to **Freshservice Configuration**
3. Fill in:
   - **Domain**: `your-company.freshservice.com`
   - **API Key**: Your API key

4. Click **Test Connection** to verify
5. Click **Save Freshservice Config**

### Required Permissions
Your Freshservice account needs:
- Access to view tickets
- API access enabled (check with your admin)

### API Endpoints Used
- `/api/v2/tickets` - List and search tickets
- `/api/v2/tickets/{id}` - Get ticket details
- `/api/v2/tickets/filter` - Advanced search

### Supported Features
- Search tickets by keyword
- Filter by status (Open, Pending, Resolved, Closed)
- Filter by priority (Low, Medium, High, Critical)
- View ticket details, conversations, and resolution notes

---

## Slack Setup

### Step 1: Create a Slack App

1. Go to: https://api.slack.com/apps
2. Click **Create New App**
3. Choose **From scratch**
4. Give it a name: "AI Ops Companion"
5. Select your workspace

### Step 2: Configure Bot Token Scopes

1. In your app settings, go to **OAuth & Permissions**
2. Scroll to **Scopes** → **Bot Token Scopes**
3. Add these scopes:
   - `channels:history` - Read messages from public channels
   - `channels:read` - View basic channel info
   - `groups:history` - Read messages from private channels (if needed)
   - `groups:read` - View private channel info (if needed)
   - `users:read` - View user information
   - `search:read` - Search messages (requires User Token)

### Step 3: Install App to Workspace

1. Scroll up to **OAuth Tokens**
2. Click **Install to Workspace**
3. Authorize the app
4. Copy the **Bot User OAuth Token** (starts with `xoxb-`)

### Step 4: Get User Token (Optional, for Search)

For message search functionality:
1. In **OAuth & Permissions**, under **User Token Scopes**, add:
   - `search:read`
2. Reinstall the app
3. Copy the **User OAuth Token** (starts with `xoxp-`)

### Step 5: Configure in App

1. Open the app and go to **Settings**
2. Scroll to **Slack Configuration**
3. Fill in:
   - **Bot Token**: Your `xoxb-` token
   - **User Token** (optional): Your `xoxp-` token (for search)
   - **Channels** (optional): Comma-separated list like `sre-incidents, platform-engineering`

4. Click **Test Connection** to verify
5. Click **Save Slack Config**

### Important Notes

- **Bot Token** is required for basic functionality
- **User Token** is needed for message search
- The bot must be **invited to channels** you want to search
- Use `/invite @AI Ops Companion` in each channel

### API Endpoints Used
- `/api/search.messages` - Search messages (requires User Token)
- `/api/conversations.history` - Get channel messages
- `/api/conversations.replies` - Get thread replies
- `/api/conversations.list` - List channels
- `/api/users.info` - Get user information

---

## Testing Your Configuration

### 1. Test Each Connection
After configuring each service, use the **Test Connection** button to verify:
- ✅ Green = Connected successfully
- ❌ Red = Connection failed (check credentials)

### 2. Try a Search
1. Go to the **Dashboard**
2. Enter a query like: "database timeout"
3. Check if results appear from your configured sources

### 3. Browse Data
- **Tickets Page**: Should show your real Freshservice tickets
- **Slack Threads**: Should show your team's discussions
- **Search Results**: Should include Confluence pages

---

## Troubleshooting

### Confluence Issues

**Error: 401 Unauthorized**
- Check your email and API token are correct
- Verify the API token hasn't expired
- Ensure your account has access to the spaces

**Error: 404 Not Found**
- Verify your base URL is correct
- Remove any trailing slashes
- For Cloud, use `/wiki` at the end

**No results found**
- Check if space keys are correct
- Verify you have read permissions
- Try searching without space filters first

### Freshservice Issues

**Error: 401 Authentication Failed**
- Regenerate your API key
- Check for extra spaces in the key
- Verify API access is enabled for your account

**Error: 403 Forbidden**
- Your account may not have API access
- Contact your Freshservice admin

**Domain not found**
- Use only the domain name (no https://)
- Example: `company.freshservice.com`

### Slack Issues

**Error: invalid_auth**
- Token may be expired or revoked
- Reinstall the app to get a new token
- Check you copied the full token

**Error: missing_scope**
- Add the required scopes in OAuth & Permissions
- Reinstall the app after adding scopes

**No messages found**
- Invite the bot to channels: `/invite @AI Ops Companion`
- User token is required for search functionality
- Check channel names are correct (without #)

---

## Security Best Practices

1. **Never share your API keys** or tokens
2. **Use read-only permissions** where possible
3. **Rotate tokens regularly** (every 90 days recommended)
4. **Limit space/channel access** to only what's needed
5. **Monitor API usage** in each platform's admin console

---

## CORS Issues (Browser Security)

If you encounter CORS errors when testing:

### Option 1: Use a Proxy Server (Recommended for Production)
Create a backend proxy that handles API calls server-side.

### Option 2: Browser Extension (Development Only)
Install a CORS extension like "CORS Unblock" for testing.

### Option 3: Deploy with Backend
The app works best when deployed with a Node.js backend that proxies API requests.

---

## Need Help?

If you encounter issues:
1. Check the browser console for detailed error messages
2. Verify all credentials are correct
3. Test API access using curl or Postman first
4. Check your network/firewall settings
5. Contact your IT admin for API access permissions

---

## Next Steps

Once configured:
1. ✅ Test all connections in Settings
2. ✅ Try searching from the Dashboard
3. ✅ Browse tickets and Slack threads
4. ✅ Verify AI answers are using real data
5. ✅ Share with your team!

Enjoy your AI Ops Knowledge Companion! 🚀
