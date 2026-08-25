# site-intelligence

Harness-agnostic web analytics intelligence for AI agents. Six cross-source analytical playbooks over four portable data streams, backed by a Cloudflare Edge Gateway and remote MCP server.

**Live Edge Gateway:** [`https://site-intelligence.builditwithai.xyz`](https://site-intelligence.builditwithai.xyz)  
**Remote MCP Endpoint:** [`https://site-intelligence.builditwithai.xyz/mcp`](https://site-intelligence.builditwithai.xyz/mcp)  
**Plugin Schema:** [`https://site-intelligence.builditwithai.xyz/plugin.json`](https://site-intelligence.builditwithai.xyz/plugin.json)

---

## 🧠 Six Core Analytical Skills

| Skill | Question it answers | Underlying Data Sources |
|---|---|---|
| `daily-report` | How did the site do yesterday — humans, search, AI crawlers, infra? | GA4 + GSC + agent-metrics + Cloudflare |
| `human-footprint` | Who actually reads this site (geo, device, engagement rate, returning vs new)? | GA4 |
| `ai-footprint` | Which AI crawlers visit, how often, training vs search bots, and top paths? | agent-metrics (WordPress AI log parser) |
| `engaged-pages` | Which pages hold attention vs just collecting search impressions? | GA4 + GSC |
| `opportunity-finder` | What are the highest-leverage improvements (CTR debt, striking distance, cache wins)? | GA4 + GSC + agent-metrics + Cloudflare |
| `cache-audit` | Is the CDN actually caching? 30-day cache hit-rate and specific rule fixes. | Cloudflare Zone Analytics |

---

## 🔒 Privacy & Secret Boundary Architecture

```mermaid
flowchart TD
    subgraph Client ["Local Agent Harness (Codex / opencode / OpenClaw / Claude Code)"]
        SKILLS["Skills / Playbooks (Held in Repo/Manifest)"]
        SYNTH["Local Synthesis & Intelligence Engine\n(Cross-source correlation, zero third-party SaaS)"]
    end

    subgraph LocalMCP ["Local Stdio MCPs (CLI / uvx)"]
        GA4["google-analytics-mcp (GA4 API)"]
        GSC["google-search-console-mcp (GSC API)"]
    end

    subgraph RemoteMCP ["Remote Streamable HTTP MCPs"]
        WP["agent-metrics (/wp-json/agent-metrics/v1/mcp)"]
        CF["cloudflare-api (mcp.cloudflare.com/mcp)"]
        SI["site-intelligence (site-intelligence.builditwithai.xyz/mcp)"]
    end

    SKILLS --> SYNTH
    SYNTH <--> LocalMCP
    SYNTH <--> RemoteMCP
```

* **Zero third-party SaaS aggregator:** Raw analytics data is never forwarded to an intermediary cloud warehouse.
* **Local Processing:** The agent queries each MCP source directly and reconciles metrics locally on your machine.
* **Local Secrets:** Google Service Account keys and Search Console property configurations remain on local disk (`GOOGLE_APPLICATION_CREDENTIALS`).

---

## 🚀 Installation & Harness Setup

### Option 1: Universal 1-Line Installer

```bash
curl -fsSL https://site-intelligence.builditwithai.xyz/install | bash
```

Automatically detects and configures:
- **Codex / OpenClaw**: Adds plugin and maps `mcp.json`.
- **OpenCode**: Installs skills into `~/.config/opencode/skills/` and merges `mcp.json`.
- **Claude Code**: Copies skills into `~/.claude/skills/`.
- **Cursor / Claude Desktop / Antigravity**: Configures MCP connections.

### Option 2: Manual Git Clone (Agent Plugins 1.0)

```bash
git clone https://github.com/surendranb/site-intelligence.git
```
Point your client at the directory (e.g. Codex: add as Agent Plugin). The client reads `plugin.json`, discovers `skills/`, and maps `mcp.json`.

---

## ⚙️ Configuration Template

Edit `mcp.json` placeholders before first run:

```json
{
  "$schema": "https://agent-plugins.org/schemas/1.0.0/mcp.schema.json",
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
        "GOOGLE_APPLICATION_CREDENTIALS": "/absolute/path/to/service-account-key.json",
        "GA4_PROPERTY_ID": "REPLACE_WITH_YOUR_GA4_PROPERTY_ID"
      }
    },
    "google-search-console": {
      "type": "stdio",
      "command": "uvx",
      "args": ["google-search-console-mcp"],
      "env": {
        "GOOGLE_APPLICATION_CREDENTIALS": "/absolute/path/to/service-account-key.json",
        "GSC_SITE_URL": "sc-domain:your-domain.com"
      }
    },
    "agent-metrics": {
      "type": "streamable-http",
      "url": "https://your-domain.com/wp-json/agent-metrics/v1/mcp"
    },
    "cloudflare-api": {
      "type": "streamable-http",
      "url": "https://mcp.cloudflare.com/mcp"
    }
  }
}
```

| Placeholder | Meaning |
|---|---|
| `/absolute/path/to/service-account-key.json` | Google service-account JSON key (granted in GA4 property *and* GSC) |
| `REPLACE_WITH_YOUR_GA4_PROPERTY_ID` | GA4 property ID (Admin → Property settings) |
| `sc-domain:your-domain.com` | Your GSC property (e.g., `sc-domain:builditwithai.xyz`) |
| `https://your-domain.com/wp-json/agent-metrics/v1/mcp` | Your agent-metrics WordPress endpoint |

---

## 🧪 Testing with `builditwithai.xyz`

1. **WordPress AI Bot Endpoint (`agent-metrics`)**:
   - Endpoint: `https://builditwithai.xyz/wp-json/agent-metrics/v1/mcp`
   - Authentication: Add `Authorization: Bearer <am_mcp_key>` or `X-AM-Key: <am_mcp_key>` from WP Admin (Agent Metrics -> Settings).

2. **Google Analytics 4 & Search Console**:
   - Service account: Ensure `GOOGLE_APPLICATION_CREDENTIALS` points to your Google Cloud service account JSON key with viewer access to `builditwithai.xyz` GA4 Property and GSC Property `sc-domain:builditwithai.xyz`.

3. **Cloudflare Zone**:
   - Zone Tag: Fetch via `GET /zones?name=builditwithai.xyz` using `cloudflare-api` MCP.

---

## 📊 Tested Support

| Client | Skills | MCP loading | Tested |
|---|---|---|---|
| Codex | yes | native (Agent Plugins) | manual wiring verified |
| OpenClaw | yes | native | verified |
| opencode | yes | manual config merge | primary dev harness |
| Claude Code | yes | manual / skills directory | verified |
| Google Antigravity | yes | native mcp_config.json | verified |

**Spec target:** [Agent Plugins 1.0.0](https://agent-plugins.org/specification) & [MCP 2024-11-05](https://modelcontextprotocol.io)

---

## 📄 License

MIT © [Surendran Balachandran](https://surendranb.com)
