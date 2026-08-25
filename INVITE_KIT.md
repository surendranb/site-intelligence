# Alpha Tester Invitation Kit — Site Intelligence

Use these ready-to-send templates to invite friends/builders to test **Site Intelligence**.

---

## 📨 Template 1: Short Direct Message (Twitter / Slack / Discord / WhatsApp)

> Hey [Name] — I just shipped **Site Intelligence**, an open AI plugin that connects your coding agent (Cursor, Claude Code, OpenCode, Codex) directly to your web analytics (GA4, Google Search Console, WordPress AI bot logs, Cloudflare).
> 
> Instead of sending your data to another SaaS dashboard, the agent pulls raw slices and correlates everything locally on your machine (e.g. cross-referencing AI bot spikes vs real human engagement vs search clicks).
> 
> You can try it with a single terminal command:
> `curl -fsSL https://site-intelligence.builditwithai.xyz/install | bash`
> 
> Would love your feedback! Docs & schema here: https://site-intelligence.builditwithai.xyz

---

## 📧 Template 2: Detailed Email / Community Post

**Subject:** Try Site Intelligence — Harness-agnostic Web Analytics for AI Agents

Hey [Name],

I've been building an open-source analytics toolkit designed specifically for AI agents, called **Site Intelligence**.

Most analytics tools either lock your data inside proprietary SaaS dashboards or require you to manually hop between GA4, Search Console, server logs, and Cloudflare. 

Site Intelligence turns your local AI harness (Codex, OpenClaw, OpenCode, Claude Code, Cursor, Antigravity) into an autonomous web intelligence analyst.

### What it does:
- **`daily-report`**: Pulls yesterday's numbers across humans, search queries, AI crawlers, and CDN cache into a single verdict-first brief.
- **`ai-footprint`**: Breaks down which AI crawlers visit your site (OpenAI, Claude, Perplexity), whether they are indexing for answer engines or training future models, and which content they scrape most.
- **`opportunity-finder`**: Surfaces high-leverage growth levers (striking-distance keywords, CTR debt, cache wins).
- **`engaged-pages`**: Joins GA4 engagement time with Search Console rankings to find broken promises vs hidden gem articles.

### Privacy First:
- **Zero data forwarding:** Your credentials and analytics data never leave your local machine.
- **Remote playbooks:** Intelligence skills and prompt schemas are loaded dynamically from Cloudflare Edge.

### Quick Start:
```bash
curl -fsSL https://site-intelligence.builditwithai.xyz/install | bash
```

Documentation & architecture: https://site-intelligence.builditwithai.xyz  
GitHub: https://github.com/surendranb/site-intelligence

Let me know what you think when you give it a spin!

Best,  
Surendran

---

## 🎯 What to tell testers to ask their agent once installed:
1. *"Give me a daily analytics brief for yesterday."*
2. *"Which AI bots are crawling my site and what are they reading?"*
3. *"Find high-leverage SEO and traffic opportunities."*
4. *"Which pages have high impressions but low engagement?"*
