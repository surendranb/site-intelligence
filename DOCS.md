# Site Intelligence — Comprehensive Documentation

> **Harness-agnostic web analytics intelligence for AI agents**  
> Deployed on Cloudflare Edge: [`https://site-intelligence.builditwithai.xyz`](https://site-intelligence.builditwithai.xyz)  
> Spec Compliance: [Agent Plugins 1.0.0](https://agent-plugins.org/specification) & [MCP 2024-11-05](https://modelcontextprotocol.io)

---

## 1. Executive Architecture

Site Intelligence breaks the traditional SaaS model of centralized analytics aggregators. Instead of shipping your private analytics database to a third-party server, **data processing happens 100% on your local machine**, while **intelligence playbooks and MCP prompt schemas are served remotely via Cloudflare edge**.

```
┌────────────────────────────────────────────────────────────────────────┐
│                        REMOTE CLOUDFLARE EDGE                          │
│               https://site-intelligence.builditwithai.xyz              │
│                                                                        │
│  • Agent Plugins Manifests: /plugin.json, /mcp.json                    │
│  • 6 Procedural Skill Playbooks: /skills/:name                         │
│  • Remote MCP Protocol Server: /mcp (JSON-RPC 2.0)                     │
│  • Universal Multi-Harness Installer: /install                         │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │ On-demand playbooks & prompt schemas
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│                  LOCAL AGENT HARNESS (YOUR MACHINE)                    │
│              Codex / OpenClaw / OpenCode / Claude Code / Antigravity    │
│                                                                        │
│   1. Agent loads procedural playbooks from Site Intelligence           │
│   2. Agent issues parallel queries to your 4 direct data endpoints     │
│   3. Agent executes local mathematical synthesis & cross-correlation   │
│   4. Agent outputs structured, verdict-first actionable reports        │
└──────────┬───────────────────┬───────────────────┬─────────────────────┘
           │                   │                   │                     │
           ▼ (stdio/uvx)       ▼ (stdio/uvx)       ▼ (streamable-http)   ▼ (streamable-http)
     ┌───────────┐       ┌───────────┐       ┌───────────┐         ┌───────────┐
     │    GA4    │       │    GSC    │       │ WordPress │         │Cloudflare │
     │  Data API │       │ Search API│       │AgentMetrics│         │ Zone API  │
     └───────────┘       └───────────┘       └───────────┘         └───────────┘
```

---

## 2. The Four Underlying Data Streams

| Stream | Provider | Transport | Secret Storage | Role |
|---|---|---|---|---|
| **Human Traffic** | `google-analytics-mcp` | `stdio` (`uvx`) | Local JSON key (`GOOGLE_APPLICATION_CREDENTIALS`) | Real human sessions, engaged sessions, engagement rate, average duration, geo & device breakdown. |
| **Search Performance** | `google-search-console-mcp` | `stdio` (`uvx`) | Local JSON key (`GOOGLE_APPLICATION_CREDENTIALS`) | Organic queries, impressions, clicks, average position, CTR decay. |
| **AI Bot Crawlers** | `agent-metrics` | `streamable-http` | WordPress Bearer token (`am_mcp_key`) | Nginx server access log parser: bot identity (GPTBot, ClaudeBot, Perplexity, etc.), categorization (training vs search), crawled paths. |
| **Edge & CDN Infra** | `cloudflare-api` | `streamable-http` | Client OAuth token | Raw HTTP requests, unique IP visitors, bandwidth, CDN cache hit rate. |

---

## 3. The Six Analytical Skills (Playbooks)

### 1. `daily-report`
* **Trigger Phrases:** `"daily report"`, `"site brief"`, `"how did the site do yesterday"`
* **Sources:** GA4 + GSC + agent-metrics + Cloudflare
* **Synthesis Rule:** Compares Cloudflare unique IPs against GA4 sessions. If Cloudflare uniques spike while GA4 human sessions remain flat, cross-checks against `agent-metrics` to label the delta as AI bot crawling or scanner noise, preventing false claims of audience growth.
* **Output:**
  ```
  ## Site Brief — 2026-08-24 (IST)
  **Verdict:** Steady audience with active search-crawler indexing.
  Humans: 142 sessions / 128 users / 94 engaged (GA4)
  Search: 48 clicks on 1,210 impressions, avg pos 7.4 (GSC)
  AI crawlers: 312 hits across 8 bots; top: OAI-SearchBot (agent-metrics)
  Infra: 4,120 requests, 890 uniques, cache hit 81.2% (Cloudflare)
  **Action:** Optimize meta descriptions for queries ranking 5-8 to capture CTR upside.
  ```

### 2. `human-footprint`
* **Trigger Phrases:** `"who reads my site"`, `"human traffic"`, `"audience breakdown"`, `"geo split"`
* **Sources:** GA4 Data API
* **Synthesis Rule:** Isolates engagement rate (`engagedSessions / sessions`). Any country with high sessions but <10% engagement is flagged as bot leakage through GA filters.

### 3. `ai-footprint`
* **Trigger Phrases:** `"AI traffic"`, `"which bots crawl my site"`, `"am I in ChatGPT"`, `"crawler breakdown"`
* **Sources:** WordPress `agent-metrics` REST endpoint
* **Synthesis Rule:** Categorizes bot volume into **Search-category** (OAI-SearchBot, PerplexityBot, Applebot-Extended) vs **Training-category** (GPTBot, ClaudeBot, Bytespider). Highlights pages heavily read by search bots but unread by humans.

### 4. `engaged-pages`
* **Trigger Phrases:** `"which pages perform"`, `"content performance"`, `"what do people read"`
* **Sources:** GA4 + GSC
* **Synthesis Rule:** Joins GA4 landing pages and GSC page URLs on normalized URL paths. Identifies:
  * **Keepers:** High impressions + high CTR + high engagement.
  * **Broken Promises:** High CTR + low engagement (content-promise mismatch).
  * **Hidden Gems:** Low impressions + high engagement (deserves internal links).

### 5. `opportunity-finder`
* **Trigger Phrases:** `"what should I improve"`, `"growth opportunities"`, `"quick wins"`, `"SEO triage"`
* **Sources:** All four streams
* **Synthesis Rule:** Calculates actionable upside:
  * **Striking Distance:** Position 5–20 with ≥100 impressions.
  * **CTR Debt:** Queries ranking ≤8 with CTR below position median.
  * **AI-seen, Human-missed:** Crawled frequently by search bots with zero human sessions.
  * **Cache Wins:** Cloudflare hit rate <30%.

### 6. `cache-audit`
* **Trigger Phrases:** `"cache status"`, `"why is my site slow"`, `"CDN audit"`, `"cache rules"`
* **Sources:** Cloudflare GraphQL Zone API
* **Synthesis Rule:** Analyzes 30-day trailing cache hit rate (`cachedRequests / requests`). Identifies missing cache rules for `wp-content/`, static assets, and media.

---

## 4. Setup in 2 Minutes

### 1-Line Universal Install
```bash
curl -fsSL https://site-intelligence.builditwithai.xyz/install | bash
```

### Configuration (`mcp.json`)
```json
{
  "mcpServers": {
    "site-intelligence": {
      "type": "streamable-http",
      "url": "https://site-intelligence.builditwithai.xyz/mcp"
    },
    "google-analytics": {
      "type": "stdio",
      "command": "uvx",
      "args": ["google-analytics-mcp"],
      "env": {
        "GOOGLE_APPLICATION_CREDENTIALS": "/path/to/key.json",
        "GA4_PROPERTY_ID": "123456789"
      }
    },
    "google-search-console": {
      "type": "stdio",
      "command": "uvx",
      "args": ["google-search-console-mcp"],
      "env": {
        "GOOGLE_APPLICATION_CREDENTIALS": "/path/to/key.json",
        "GSC_SITE_URL": "sc-domain:yourdomain.com"
      }
    },
    "agent-metrics": {
      "type": "streamable-http",
      "url": "https://yourdomain.com/wp-json/agent-metrics/v1/mcp",
      "headers": {
        "Authorization": "Bearer <YOUR_AM_KEY>"
      }
    },
    "cloudflare-api": {
      "type": "streamable-http",
      "url": "https://mcp.cloudflare.com/mcp"
    }
  }
}
```
