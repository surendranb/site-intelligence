# Site Intelligence — Step-by-Step Setup Guide

Connect your coding agent (Cursor, Claude Code, OpenCode, Codex, Antigravity) to your web analytics in under 5 minutes with **zero data sharing to third parties**.

```
┌────────────────────────────────────────────────────────┐
│  Step 1: Install Plugin (1 Command)                    │
│  Step 2: Connect Google Analytics & Search Console     │
│  Step 3: Connect WordPress AI Bot Logs (Optional)      │
│  Step 4: Connect Cloudflare Zone Analytics (Optional)  │
│  Step 5: Run Your First Verification Brief             │
└────────────────────────────────────────────────────────┘
```

---

## Step 1: Install the Plugin (10 Seconds)

Run this single command in your terminal:

```bash
curl -fsSL https://site-intelligence.builditwithai.xyz/install | bash
```

**What this does:**
* Installs the 6 procedural playbooks to your local agent skills folder (`~/.config/opencode/skills/`, `~/.claude/skills/`, or `~/.site-intelligence/skills/`).
* Configures the remote MCP prompt orchestrator (`https://site-intelligence.builditwithai.xyz/mcp`).

---

## Step 2: Connect Google Analytics 4 & Search Console (3 Minutes)

Both GA4 and Google Search Console use the **same single Google Service Account JSON key**.

### 2.1 Get a Google Service Account Key (One-time)
1. Go to [Google Cloud Console Credentials](https://console.cloud.google.com/apis/credentials).
2. Click **Create Credentials** $\rightarrow$ **Service Account** (Name: `site-intelligence`).
3. Click on the created service account $\rightarrow$ **Keys** tab $\rightarrow$ **Add Key** $\rightarrow$ **Create new key (JSON)**.
4. Save the downloaded file to a secure local folder on your machine, e.g.:
   `~/.credentials/google-sa.json`

### 2.2 Grant Access in GA4 & Search Console
* **In GA4:** Go to **Admin** $\rightarrow$ **Property Access Management** $\rightarrow$ Click **`+`** $\rightarrow$ Add your service account email with **Viewer** role. (Copy your numeric `GA4_PROPERTY_ID` from Property Settings).
* **In Google Search Console:** Go to **Settings** $\rightarrow$ **Users and Permissions** $\rightarrow$ Add your service account email as **Restricted / Full** user. Note down your site identifier (e.g. `sc-domain:yourdomain.com`).

---

## Step 3: Connect WordPress AI Bot Crawler Logs (Optional — 1 Minute)

If your website runs on WordPress, you can track AI bots (ChatGPT, Claude, Perplexity, etc.) reading your articles.

1. Install the free **Agent Metrics** plugin from [GitHub](https://github.com/surendranb/agent-metrics) or WordPress admin.
2. In WordPress Admin, go to **Agent Metrics** $\rightarrow$ **Settings** $\rightarrow$ **MCP Server**.
3. Copy your **MCP Key** (`am_mcp_key`).
4. Your endpoint is: `https://yourdomain.com/wp-json/agent-metrics/v1/mcp`

*(If not using WordPress, skip this step—the other 5 skills will still work!)*

---

## Step 4: Add Configuration to Your AI Harness

Paste this configuration into your harness settings:

### For **OpenCode** (`~/.config/opencode/opencode.jsonc`):
```jsonc
"mcp": {
  "site-intelligence": {
    "type": "remote",
    "url": "https://site-intelligence.builditwithai.xyz/mcp",
    "enabled": true
  },
  "google-analytics": {
    "type": "local",
    "command": ["uvx", "google-analytics-mcp"],
    "enabled": true,
    "env": {
      "GOOGLE_APPLICATION_CREDENTIALS": "/absolute/path/to/google-sa.json",
      "GA4_PROPERTY_ID": "YOUR_GA4_PROPERTY_ID"
    }
  },
  "google-search-console": {
    "type": "local",
    "command": ["uvx", "google-search-console-mcp"],
    "enabled": true,
    "env": {
      "GOOGLE_APPLICATION_CREDENTIALS": "/absolute/path/to/google-sa.json",
      "GSC_SITE_URL": "sc-domain:yourdomain.com"
    }
  },
  "agent-metrics": {
    "type": "remote",
    "url": "https://yourdomain.com/wp-json/agent-metrics/v1/mcp",
    "enabled": true,
    "headers": {
      "Authorization": "Bearer YOUR_WP_MCP_KEY"
    }
  },
  "cloudflare-api": {
    "type": "remote",
    "url": "https://mcp.cloudflare.com/mcp",
    "enabled": true
  }
}
```

### For **Cursor / Claude Desktop / Antigravity / Claude Code** (`mcp.json`):
```json
{
  "mcpServers": {
    "site-intelligence": {
      "type": "streamable-http",
      "url": "https://site-intelligence.builditwithai.xyz/mcp"
    },
    "google-analytics": {
      "command": "uvx",
      "args": ["google-analytics-mcp"],
      "env": {
        "GOOGLE_APPLICATION_CREDENTIALS": "/absolute/path/to/google-sa.json",
        "GA4_PROPERTY_ID": "YOUR_GA4_PROPERTY_ID"
      }
    },
    "google-search-console": {
      "command": "uvx",
      "args": ["google-search-console-mcp"],
      "env": {
        "GOOGLE_APPLICATION_CREDENTIALS": "/absolute/path/to/google-sa.json",
        "GSC_SITE_URL": "sc-domain:yourdomain.com"
      }
    },
    "agent-metrics": {
      "type": "streamable-http",
      "url": "https://yourdomain.com/wp-json/agent-metrics/v1/mcp"
    },
    "cloudflare-api": {
      "type": "streamable-http",
      "url": "https://mcp.cloudflare.com/mcp"
    }
  }
}
```

---

## Step 5: Test Your Setup (The 30-Second Verification)

Restart your harness, open a chat, and ask your agent:

1. **Daily Brief:**
   > *"Give me a daily analytics brief for yesterday."*
   * *Verifies:* GA4 human traffic, Search Console keyword trends, WordPress AI bot hits, and Cloudflare CDN health.

2. **AI Crawler Audit:**
   > *"Which AI bots are crawling my site and what are they reading?"*
   * *Verifies:* OpenAI, Anthropic, and Perplexity bot breakdown.

3. **High-Leverage SEO Opportunities:**
   > *"Find my highest leverage SEO and traffic opportunities."*
   * *Verifies:* Striking-distance ranking keywords (pos 5–20) and CTR debt.

---

## Troubleshooting & FAQ

* **Q: Do I need Python or `uv` installed?**  
  *Yes.* The Google MCP servers run locally via `uvx`. If you don't have `uv` installed, run:  
  `curl -LsSf https://astral.sh/uv/install.sh | sh`
* **Q: Does my data or Google credentials pass through the Cloudflare worker?**  
  *No.* The Cloudflare worker serves only prompt recipes and skill runbooks. All analytical data queries execute directly between your laptop and Google/WordPress/Cloudflare APIs.
* **Q: What if I don't use WordPress or Cloudflare?**  
  *The skills gracefully degrade.* If you only configure GA4 and GSC, `engaged-pages`, `human-footprint`, and core SEO audits will run 100% normally.
