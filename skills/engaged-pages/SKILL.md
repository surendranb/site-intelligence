---
name: engaged-pages
description: Find which pages actually hold attention — engagement rate and time per page crossed with search performance. Use when the user asks "which pages perform", "content performance", "what do people read", "best pages", or "page engagement".
---

# Engaged Pages

Content that holds humans vs content that merely gets impressions.

## Sources

- `google-analytics` — per-page engagement
- `google-search-console` — per-page clicks/impressions/position

## Queries

1. **GA4 landing engagement** — dimensions `["landingPagePlusQueryString"]`, metrics `["sessions","engagedSessions","engagementRate","averageSessionDuration","keyEvents"]`, last 28 days, filter `sessionDefaultChannelGroup = "Organic Search"` plus one unfiltered run. Top 15 by sessions.
2. **GSC page table** — dimensions `["page"]`, metrics clicks, impressions, position, last 28 days. Top 25.
3. **Join on path** (agent-side): match GA4 landing paths to GSC page URLs after normalizing protocol/domain/trailing slashes.

## Interpretation rules

- High impressions + low CTR = title/meta problem. High CTR + low engagement = content-promise mismatch. Both are fixes; name which.
- Pages with GA4 sessions but no GSC rows arrive via links/social — segment them before judging SEO value.
- Judge engagement rate relative to site median for the period, not an absolute bar.

## Output contract

```
## Engaged Pages — last 28 days
Keepers (high traffic + high engagement): p1, p2...
Broken promises (clicks in, attention out): p3...
Hidden gems (low impressions, high engagement): p4...
Reading: <one paragraph: what to write more of, what to fix>
```
