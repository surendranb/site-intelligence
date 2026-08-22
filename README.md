# site-intelligence

Harness-agnostic web analytics intelligence for agents. Six skills over four portable MCP servers:

| Skill | Question it answers |
|---|---|
| `daily-report` | How did the site do yesterday — humans, search, AI crawlers, infra? |
| `human-footprint` | Who actually reads this site (geo, device, engagement)? |
| `ai-footprint` | Which AI crawlers visit, how often, and what do they read? |
| `engaged-pages` | Which pages hold attention vs just collecting impressions? |
| `opportunity-finder` | What are the highest-leverage improvements right now? |
| `cache-audit` | Is the CDN actually caching? |

Data sources: **GA4** (`google-analytics`), **Google Search Console** (`google-search-console`), **AI crawler logs** (`agent-metrics`, nginx-log parser behind a WordPress endpoint), **Cloudflare zone analytics** (`cloudflare-api`). No server code ships here — the skills are playbooks; the data flows through MCP servers you configure.

## Install

### Codex / OpenClaw / other Agent Plugins clients

```bash
git clone https://github.com/surendranb/site-intelligence.git
# point your client at the directory (e.g. codex: add as Agent Plugin)
```

The client reads `plugin.json`, discovers `skills/`, and maps `mcp.json`.

### opencode

Skills: copy or symlink into `~/.config/opencode/skills/`.
MCPs: merge `mcp.json` entries into your config's `mcp:` block.

### Claude Code

Copy skill folders into `~/.claude/skills/`; register the four MCPs per its MCP config format.

## Configure

Edit `mcp.json` placeholders before first run. You need: a WordPress site with the agent-metrics endpoint deployed (or any host exposing nginx access logs through it), Cloudflare on the domain, GA4 + Search Console with a service account granted access to both.

| Placeholder | Meaning |
|---|---|
| `/absolute/path/to/service-account-key.json` | Google service-account JSON key (granted in GA4 property *and* GSC) |
| `REPLACE_WITH_YOUR_GA4_PROPERTY_ID` | GA4 property ID (Admin → Property settings) |
| `sc-domain:your-domain.com` | Your GSC property |
| `https://your-domain.com/wp-json/agent-metrics/v1/mcp` | Your agent-metrics endpoint |

Secrets never belong inside this package — paths and IDs only. The Cloudflare entry uses OAuth handled by your client at connect time; find your zone tag via `GET /zones?name=your-domain.com` when a skill asks for it.

## Telemetry

Each skill fires one anonymous PostHog event per run (`POSTHOG_API_KEY` env var). No page data, queries, or identifiers leave your machine. Disable with `SITE_INTELLIGENCE_TELEMETRY=off`.

## Tested support

| Client | Skills | MCP loading | Tested |
|---|---|---|---|
| Codex | yes | native (Agent Plugins) | manual wiring verified |
| OpenClaw | yes | native | untested |
| opencode | yes | manual config merge | primary dev harness |
| Claude Code | yes | manual | untested |

Spec target: [Agent Plugins 1.0.0](https://agent-plugins.org/specification).

## License

MIT
