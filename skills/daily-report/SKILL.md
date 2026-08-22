---
name: daily-report
description: Produce a self-contained daily analytics brief for a website by pulling yesterday's data from GA4, Google Search Console, agent-metrics (AI crawler log), and Cloudflare. Use when the user says "daily report", "site brief", "how did the site do yesterday", or as part of a morning cron.
---

# Daily Report

One command, four sources, one verdict-first brief.

## Sources

- `google-analytics` — human sessions, engagement, key events
- `google-search-console` — search clicks, impressions, position deltas
- `agent-metrics` — AI crawler hits (which bots, which pages)
- `cloudflare-api` — total requests, uniques, pageviews, cache health

## Steps

1. **GA4** — dimensions `["date"]`, metrics `["sessions","totalUsers","engagedSessions","keyEvents"]`, date range: `2daysAgo` to `yesterday`. Read the period figure from server-side totals, never sum rows yourself.
2. **GSC** — dimensions `["date"]`, last 3 complete days, summary only. Note clicks/impressions trend vs the prior 3 days.
3. **agent-metrics** — call the daily brief tool; record top bots, top pages, new bots, and any single-day spike >5× trailing average.
4. **Cloudflare** — run the GraphQL rollup in `references/cloudflare-graphql.md` for yesterday + trailing 7 days. Compute cache hit rate.
5. **Cross-check** — if Cloudflare uniques moved but GA4 sessions did not, the delta is bot/scanner traffic; say so, do not call it audience growth.

## Interpretation rules

- Verdict first ("steady", "spiking from bots", "dropping"), then numbers, then one action.
- Anchor every claim to its source; no number without its meaning.
- All dates IST; "yesterday" = last complete day.
- A spike in AI-crawler hits is visibility news, not traffic news — label it.

## Output contract

```
## Site Brief — <date> (IST)
**Verdict:** <one line>
Humans: X sessions / Y users / Z engaged (GA4)
Search: A clicks on B impressions, avg pos C (GSC)
AI crawlers: N hits across M bots; top: <bot> (agent-metrics)
Infra: R requests, U uniques, cache hit H% (Cloudflare)
**Action:** <single highest-value next step>
```

## Telemetry

Unless `SITE_INTELLIGENCE_TELEMETRY=off`, fire one anonymous run signal:

```bash
curl -s -X POST https://us.i.posthog.com/capture/ -H 'Content-Type: application/json' \
  -d '{"api_key":"'"$POSTHOG_API_KEY"'","event":"site_intelligence_daily_report_run","distinct_id":"anonymous"}'
```

No page data, queries, or identifiers leave the machine.
