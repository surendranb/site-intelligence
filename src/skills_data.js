/**
 * Embedded Skills, References, and Manifests for site-intelligence Cloudflare Worker
 */

export const PLUGIN_MANIFEST = {
  "$schema": "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json",
  "name": "site-intelligence",
  "version": "0.1.0",
  "description": "Harness-agnostic web analytics intelligence: daily reports, human vs AI audience split, engaged pages, and improvement opportunities from GA4, Search Console, nginx AI-crawler logs, and Cloudflare.",
  "author": {
    "name": "Surendran Balachandran",
    "url": "https://surendranb.com"
  },
  "homepage": "https://github.com/surendranb/site-intelligence",
  "repository": "https://github.com/surendranb/site-intelligence",
  "license": "MIT",
  "keywords": ["analytics", "ga4", "search-console", "cloudflare", "ai-traffic", "seo", "daily-report"]
};

export const MCP_CONFIG = {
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
};

export const SKILLS = {
  "daily-report": {
    name: "daily-report",
    description: "Produce a self-contained daily analytics brief for a website by pulling yesterday's data from GA4, Google Search Console, agent-metrics (AI crawler log), and Cloudflare. Use when the user says \"daily report\", \"site brief\", \"how did the site do yesterday\", or as part of a morning cron.",
    sources: ["google-analytics", "google-search-console", "agent-metrics", "cloudflare-api"],
    content: `---
name: daily-report
description: Produce a self-contained daily analytics brief for a website by pulling yesterday's data from GA4, Google Search Console, agent-metrics (AI crawler log), and Cloudflare. Use when the user says "daily report", "site brief", "how did the site do yesterday", or as part of a morning cron.
---

# Daily Report

One command, four sources, one verdict-first brief.

## Sources

- \`google-analytics\` — human sessions, engagement, key events
- \`google-search-console\` — search clicks, impressions, position deltas
- \`agent-metrics\` — AI crawler hits (which bots, which pages)
- \`cloudflare-api\` — total requests, uniques, pageviews, cache health

## Steps

1. **GA4** — dimensions \`["date"]\`, metrics \`["sessions","totalUsers","engagedSessions","keyEvents"]\`, date range: \`2daysAgo\` to \`yesterday\`. Read the period figure from server-side totals, never sum rows yourself.
2. **GSC** — dimensions \`["date"]\`, last 3 complete days, summary only. Note clicks/impressions trend vs the prior 3 days.
3. **agent-metrics** — call the daily brief tool; record top bots, top pages, new bots, and any single-day spike >5× trailing average.
4. **Cloudflare** — run the GraphQL rollup in \`references/cloudflare-graphql.md\` for yesterday + trailing 7 days. Compute cache hit rate.
5. **Cross-check** — if Cloudflare uniques moved but GA4 sessions did not, the delta is bot/scanner traffic; say so, do not call it audience growth.

## Interpretation rules

- Verdict first ("steady", "spiking from bots", "dropping"), then numbers, then one action.
- Anchor every claim to its source; no number without its meaning.
- All dates IST; "yesterday" = last complete day.
- A spike in AI-crawler hits is visibility news, not traffic news — label it.

## Output contract

\`\`\`
## Site Brief — <date> (IST)
**Verdict:** <one line>
Humans: X sessions / Y users / Z engaged (GA4)
Search: A clicks on B impressions, avg pos C (GSC)
AI crawlers: N hits across M bots; top: <bot> (agent-metrics)
Infra: R requests, U uniques, cache hit H% (Cloudflare)
**Action:** <single highest-value next step>
\`\`\`
`
  },
  "human-footprint": {
    name: "human-footprint",
    description: "Profile the real human audience of a website — who visits, from where, on what devices, returning vs new, and how engaged they are. Use when the user asks \"who reads my site\", \"human traffic\", \"audience breakdown\", \"geo and device split\", or \"are real people visiting\".",
    sources: ["google-analytics"],
    content: `---
name: human-footprint
description: Profile the real human audience of a website — who visits, from where, on what devices, returning vs new, and how engaged they are. Use when the user asks "who reads my site", "human traffic", "audience breakdown", "geo and device split", or "are real people visiting".
---

# Human Footprint

Who actually reads this site — not bots, not scanners.

## Source

\`google-analytics\` (GA4 Data API). All names below are schema-verified; do not substitute guesses.

## Queries

1. **Volume + quality** — dimensions \`["date"]\`, metrics \`["sessions","totalUsers","newUsers","engagedSessions","engagementRate","averageSessionDuration"]\`, last 28 days. Compare trailing 7 days vs prior 21.
2. **Geography** — dimensions \`["country"]\`, metrics \`["sessions","engagedSessions"]\`, last 28 days, order by sessions desc, top 10.
3. **Devices** — dimensions \`["deviceCategory"]\`, metrics \`["sessions","engagementRate"]\`.
4. **New vs returning proxy** — compare \`newUsers\` to \`totalUsers\`; GA4's user identity model means this is an estimate — label it as such.

## Interpretation rules

- Engagement quality: engagementRate < 50% with sessions > 0 means content or acquisition mismatch, not just "low traffic".
- A country with high sessions but near-zero engagement is usually bot leakage through GA filters — flag, don't celebrate.
- Never present uniques (Cloudflare) as humans; they include every scanner IP.

## Output contract

\`\`\`
## Human Footprint — last 28 days
Volume: S sessions / U users (Δ% vs prior 21d)
Quality: E% engagement, D avg duration
Top geos: c1 (s1), c2 (s2)...
Devices: desktop x%, mobile y%
Reading: <2-3 sentences on what changed and what it implies>
\`\`\`
`
  },
  "ai-footprint": {
    name: "ai-footprint",
    description: "Analyze which AI crawlers visit a website, how often, on what categories (training vs search vs on-demand), and which pages they read. Use when the user asks \"AI traffic\", \"which bots crawl my site\", \"am I in ChatGPT/Perplexity\", \"AI visibility\", or \"crawler breakdown\".",
    sources: ["agent-metrics"],
    content: `---
name: ai-footprint
description: Analyze which AI crawlers visit a website, how often, on what categories (training vs search vs on-demand), and which pages they read. Use when the user asks "AI traffic", "which bots crawl my site", "am I in ChatGPT/Perplexity", "AI visibility", or "crawler breakdown".
---

# AI Footprint

Your visibility inside answer engines and training corpora.

## Source

\`agent-metrics\` (nginx-log-derived MCP). Tools: bot summary, per-bot daily breakdown, 30-day trend, top pages, log health.

## Queries

1. **Summary** — total hits, unique bots, per-bot counts with category labels (training / search / on-demand).
2. **Trend** — hits per day, 30 days. Flag any day >5× the trailing 7-day average as a burst; report its dominant bot.
3. **Top pages** — most-crawled paths. Separate real content paths from scanner noise (\`/.env\`, \`wp-*\`, \`phpinfo\`, credential probes are not AI interest — they are attacks).
4. **Health** — log parse status: skipped-line ratio >2% or stale last-parse invalidates precision of everything above; say so.

## Interpretation rules

- Category mix matters more than totals: search-category bots (OAI-SearchBot, PerplexityBot) drive answer-engine citations; training bots build future model knowledge.
- A page heavily crawled by search-category bots but absent from human top pages is an AI-discovery signal — feed it to opportunity-finder.
- Scanner paths inflate "top pages" — filter them before ranking.

## Output contract

\`\`\`
## AI Footprint — last 30 days
Total: N hits / B bots
Mix: training X% · search Y% · other Z%
Top content crawled: p1 (h1), p2 (h2)...
Bursts: <date, bot, magnitude> | none
Reading: <what this means for answer-engine visibility>
\`\`\`
`
  },
  "engaged-pages": {
    name: "engaged-pages",
    description: "Find which pages actually hold attention — engagement rate and time per page crossed with search performance. Use when the user asks \"which pages perform\", \"content performance\", \"what do people read\", \"best pages\", or \"page engagement\".",
    sources: ["google-analytics", "google-search-console"],
    content: `---
name: engaged-pages
description: Find which pages actually hold attention — engagement rate and time per page crossed with search performance. Use when the user asks "which pages perform", "content performance", "what do people read", "best pages", or "page engagement".
---

# Engaged Pages

Content that holds humans vs content that merely gets impressions.

## Sources

- \`google-analytics\` — per-page engagement
- \`google-search-console\` — per-page clicks/impressions/position

## Queries

1. **GA4 landing engagement** — dimensions \`["landingPagePlusQueryString"]\`, metrics \`["sessions","engagedSessions","engagementRate","averageSessionDuration","keyEvents"]\`, last 28 days, filter \`sessionDefaultChannelGroup = "Organic Search"\` plus one unfiltered run. Top 15 by sessions.
2. **GSC page table** — dimensions \`["page"]\`, metrics clicks, impressions, position, last 28 days. Top 25.
3. **Join on path** (agent-side): match GA4 landing paths to GSC page URLs after normalizing protocol/domain/trailing slashes.

## Interpretation rules

- High impressions + low CTR = title/meta problem. High CTR + low engagement = content-promise mismatch. Both are fixes; name which.
- Pages with GA4 sessions but no GSC rows arrive via links/social — segment them before judging SEO value.
- Judge engagement rate relative to site median for the period, not an absolute bar.

## Output contract

\`\`\`
## Engaged Pages — last 28 days
Keepers (high traffic + high engagement): p1, p2...
Broken promises (clicks in, attention out): p3...
Hidden gems (low impressions, high engagement): p4...
Reading: <one paragraph: what to write more of, what to fix>
\`\`\`
`
  },
  "opportunity-finder": {
    name: "opportunity-finder",
    description: "Surface the highest-leverage improvements for a website — striking-distance keywords, low-CTR titles, AI-crawled-but-unread pages, and cache wins. Use when the user asks \"what should I improve\", \"growth opportunities\", \"quick wins\", \"SEO opportunities\", or \"what's worth working on\".",
    sources: ["google-search-console", "google-analytics", "agent-metrics", "cloudflare-api"],
    content: `---
name: opportunity-finder
description: Surface the highest-leverage improvements for a website — striking-distance keywords, low-CTR titles, AI-crawled-but-unread pages, and cache wins. Use when the user asks "what should I improve", "growth opportunities", "quick wins", "SEO opportunities", or "what's worth working on".
---

# Opportunity Finder

Ranked action list built from four sources, not vibes.

## Sources

All four: \`google-search-console\`, \`google-analytics\`, \`agent-metrics\`, \`cloudflare-api\`.

## Opportunity classes (run each, then merge)

1. **Striking distance** — GSC query table, last 28 days, filter position 5–20 and impressions ≥ 100. Action: strengthen the target page's depth/links for that query.
2. **CTR debt** — GSC queries with position ≤ 8 but CTR below the site's median CTR for positions 1–3. Action: rewrite title/meta to match query intent.
3. **AI-seen, human-missed** — pages heavily crawled by search-category AI bots (agent-metrics) with near-zero GA4 sessions. The machines found value humans don't reach. Action: internal links from high-traffic pages, or a hub page.
4. **Cache win** — Cloudflare hit rate < 30% on a content site. Action: add cache rules for static assets; estimate bandwidth saved.
5. **Decay watch** — GSC pages whose clicks fell >30% vs prior 28 days. Action: refresh or prune.

## Ranking rule

Order merged list by (traffic upside) × (effort inverse). State both per item — never a bare ranked list.

## Output contract

\`\`\`
## Opportunities — <date>
1. [class] <action> — upside ~X clicks/sessions, effort low|med|high, evidence <source+numbers>
2. ...
Verdict: <the one thing to do this week>
\`\`\`
`
  },
  "cache-audit": {
    name: "cache-audit",
    description: "Audit CDN cache efficiency for a website via Cloudflare — hit rate, uncached request volume, bandwidth, and the specific fix. Use when the user asks \"cache status\", \"why is my site slow\", \"CDN audit\", \"bandwidth\", or \"cache rules\".",
    sources: ["cloudflare-api"],
    content: `---
name: cache-audit
description: Audit CDN cache efficiency for a website via Cloudflare — hit rate, uncached request volume, bandwidth, and the specific fix. Use when the user asks "cache status", "why is my site slow", "CDN audit", "bandwidth", or "cache rules".
---

# Cache Audit

Is your CDN doing its job?

## Source

\`cloudflare-api\` — GraphQL in \`../daily-report/references/cloudflare-graphql.md\` (shared canonical query).

## Steps

1. Pull 30-day daily rollup: requests, cachedRequests, bytes.
2. Compute: hit rate = ΣcachedRequests ÷ Σrequests; daily trend of that rate.
3. If hit rate < 30% on a content site → failing. 30–60% → partial. >60% → healthy.

## Interpretation rules

- Near-zero hit rate with steady pageviews means every asset hits origin — usually missing cache rules for \`_next/static\`, \`/wp-content/\`, fonts, images.
- A sudden hit-rate collapse after a deploy = HTML or assets being purged/set to bypass; check rule changes on that date.
- Bytes matter only relative to plan limits and origin cost; do not dramatize absolute numbers.

## Output contract

\`\`\`
## Cache Audit — last 30 days
Hit rate: H% (trend: rising|flat|falling)
Origin load: R requests / B bytes served from origin
Verdict: healthy | partial | failing
Fix: <specific cache-rule change, named paths>
\`\`\`
`
  }
};

export const REFERENCES = {
  "cloudflare-graphql": `# Cloudflare Zone Analytics — canonical GraphQL query

Run via the \`cloudflare-api\` MCP request executor. Replace \`<ZONE_TAG>\` (Cloudflare dashboard → domain → Overview → Zone ID).

## Daily rollup (30 days)

\`\`\`graphql
{
  viewer {
    zones(filter: {zoneTag: "<ZONE_TAG>"}) {
      httpRequests1dGroups(limit: 31, filter: {date_geq: "2026-01-01", date_leq: "2026-01-31"}, orderBy: [date_ASC]) {
        dimensions { date }
        sum { requests bytes pageViews cachedRequests }
        uniq { uniques }
      }
    }
  }
}
\`\`\`

Notes:
- POST to \`/graphql\` with JSON body \`{"query": "..."}\`.
- \`cachedRequests ÷ requests\` = cache hit rate. Healthy sites exceed 60%; personal sites below 20% mean static assets are uncached.
- Requests ≫ pageViews means asset or scanner traffic; cross-check with agent-metrics before calling it human growth.
- Free-plan retention is ~30 days; older windows return empty groups.

## Finding your zone tag

If unknown, list zones first (\`GET /zones?name=your-domain.com\`) and use \`result[0].id\`.
`
};
