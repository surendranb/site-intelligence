---
name: cache-audit
description: Audit CDN cache efficiency for a website via Cloudflare — hit rate, uncached request volume, bandwidth, and the specific fix. Use when the user asks "cache status", "why is my site slow", "CDN audit", "bandwidth", or "cache rules".
---

# Cache Audit

Is your CDN doing its job?

## Source

`cloudflare-api` — GraphQL in `../daily-report/references/cloudflare-graphql.md` (shared canonical query).

## Steps

1. Pull 30-day daily rollup: requests, cachedRequests, bytes.
2. Compute: hit rate = ΣcachedRequests ÷ Σrequests; daily trend of that rate.
3. If hit rate < 30% on a content site → failing. 30–60% → partial. >60% → healthy.

## Interpretation rules

- Near-zero hit rate with steady pageviews means every asset hits origin — usually missing cache rules for `_next/static`, `/wp-content/`, fonts, images.
- A sudden hit-rate collapse after a deploy = HTML or assets being purged/set to bypass; check rule changes on that date.
- Bytes matter only relative to plan limits and origin cost; do not dramatize absolute numbers.

## Output contract

```
## Cache Audit — last 30 days
Hit rate: H% (trend: rising|flat|falling)
Origin load: R requests / B bytes served from origin
Verdict: healthy | partial | failing
Fix: <specific cache-rule change, named paths>
```
