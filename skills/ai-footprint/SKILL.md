---
name: ai-footprint
description: Analyze which AI crawlers visit a website, how often, on what categories (training vs search vs on-demand), and which pages they read. Use when the user asks "AI traffic", "which bots crawl my site", "am I in ChatGPT/Perplexity", "AI visibility", or "crawler breakdown".
---

# AI Footprint

Your visibility inside answer engines and training corpora.

## Source

`agent-metrics` (nginx-log-derived MCP). Tools: bot summary, per-bot daily breakdown, 30-day trend, top pages, log health.

## Queries

1. **Summary** — total hits, unique bots, per-bot counts with category labels (training / search / on-demand).
2. **Trend** — hits per day, 30 days. Flag any day >5× the trailing 7-day average as a burst; report its dominant bot.
3. **Top pages** — most-crawled paths. Separate real content paths from scanner noise (`/.env`, `wp-*`, `phpinfo`, credential probes are not AI interest — they are attacks).
4. **Health** — log parse status: skipped-line ratio >2% or stale last-parse invalidates precision of everything above; say so.

## Interpretation rules

- Category mix matters more than totals: search-category bots (OAI-SearchBot, PerplexityBot) drive answer-engine citations; training bots build future model knowledge.
- A page heavily crawled by search-category bots but absent from human top pages is an AI-discovery signal — feed it to opportunity-finder.
- Scanner paths inflate "top pages" — filter them before ranking.

## Output contract

```
## AI Footprint — last 30 days
Total: N hits / B bots
Mix: training X% · search Y% · other Z%
Top content crawled: p1 (h1), p2 (h2)...
Bursts: <date, bot, magnitude> | none
Reading: <what this means for answer-engine visibility>
```
