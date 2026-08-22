---
name: human-footprint
description: Profile the real human audience of a website — who visits, from where, on what devices, returning vs new, and how engaged they are. Use when the user asks "who reads my site", "human traffic", "audience breakdown", "geo and device split", or "are real people visiting".
---

# Human Footprint

Who actually reads this site — not bots, not scanners.

## Source

`google-analytics` (GA4 Data API). All names below are schema-verified; do not substitute guesses.

## Queries

1. **Volume + quality** — dimensions `["date"]`, metrics `["sessions","totalUsers","newUsers","engagedSessions","engagementRate","averageSessionDuration"]`, last 28 days. Compare trailing 7 days vs prior 21.
2. **Geography** — dimensions `["country"]`, metrics `["sessions","engagedSessions"]`, last 28 days, order by sessions desc, top 10.
3. **Devices** — dimensions `["deviceCategory"]`, metrics `["sessions","engagementRate"]`.
4. **New vs returning proxy** — compare `newUsers` to `totalUsers`; GA4's user identity model means this is an estimate — label it as such.

## Interpretation rules

- Engagement quality: engagementRate < 50% with sessions > 0 means content or acquisition mismatch, not just "low traffic".
- A country with high sessions but near-zero engagement is usually bot leakage through GA filters — flag, don't celebrate.
- Never present uniques (Cloudflare) as humans; they include every scanner IP.

## Output contract

```
## Human Footprint — last 28 days
Volume: S sessions / U users (Δ% vs prior 21d)
Quality: E% engagement, D avg duration
Top geos: c1 (s1), c2 (s2)...
Devices: desktop x%, mobile y%
Reading: <2-3 sentences on what changed and what it implies>
```
