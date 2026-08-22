# Cloudflare Zone Analytics — canonical GraphQL query

Run via the `cloudflare-api` MCP request executor. Replace `<ZONE_TAG>` (Cloudflare dashboard → domain → Overview → Zone ID).

## Daily rollup (30 days)

```graphql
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
```

Notes:
- POST to `/graphql` with JSON body `{"query": "..."}`.
- `cachedRequests ÷ requests` = cache hit rate. Healthy sites exceed 60%; personal sites below 20% mean static assets are uncached.
- Requests ≫ pageViews means asset or scanner traffic; cross-check with agent-metrics before calling it human growth.
- Free-plan retention is ~30 days; older windows return empty groups.

## Finding your zone tag

If unknown, list zones first (`GET /zones?name=your-domain.com`) and use `result[0].id`.
