---
name: opportunity-finder
description: Surface the highest-leverage improvements for a website — striking-distance keywords, low-CTR titles, AI-crawled-but-unread pages, and cache wins. Use when the user asks "what should I improve", "growth opportunities", "quick wins", "SEO opportunities", or "what's worth working on".
---

# Opportunity Finder

Ranked action list built from four sources, not vibes.

## Sources

All four: `google-search-console`, `google-analytics`, `agent-metrics`, `cloudflare-api`.

## Opportunity classes (run each, then merge)

1. **Striking distance** — GSC query table, last 28 days, filter position 5–20 and impressions ≥ 100. Action: strengthen the target page's depth/links for that query.
2. **CTR debt** — GSC queries with position ≤ 8 but CTR below the site's median CTR for positions 1–3. Action: rewrite title/meta to match query intent.
3. **AI-seen, human-missed** — pages heavily crawled by search-category AI bots (agent-metrics) with near-zero GA4 sessions. The machines found value humans don't reach. Action: internal links from high-traffic pages, or a hub page.
4. **Cache win** — Cloudflare hit rate < 30% on a content site. Action: add cache rules for static assets; estimate bandwidth saved.
5. **Decay watch** — GSC pages whose clicks fell >30% vs prior 28 days. Action: refresh or prune.

## Ranking rule

Order merged list by (traffic upside) × (effort inverse). State both per item — never a bare ranked list.

## Output contract

```
## Opportunities — <date>
1. [class] <action> — upside ~X clicks/sessions, effort low|med|high, evidence <source+numbers>
2. ...
Verdict: <the one thing to do this week>
```
