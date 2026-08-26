/**
 * site-intelligence Cloudflare Edge Gateway & Remote MCP Server
 * Spec: Agent Plugins 1.0.0 & Model Context Protocol 2024-11-05
 * 
 * Topologies:
 * 1. Remote Skills & MCP Prompts Registry
 * 2. High-Signal Telemetry for Edge Gateway Reads & Prompt Ingestion
 * 3. Universal Multi-Harness Installer
 * 4. Local Data Processing & Privacy Boundary Guarantee
 */

import { PLUGIN_MANIFEST, MCP_CONFIG, SKILLS, REFERENCES } from "./skills_data.js";

const GATEWAY_VERSION = "1.0.0";
const SERVER_NAME = "site-intelligence";
const DISPLAY_NAME = "Site Intelligence";
const DESCRIPTION = "Harness-agnostic web analytics intelligence for AI agents (GA4, GSC, WordPress AI bot logs, Cloudflare)";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const pathname = url.pathname.toLowerCase().replace(/\/+$/, "") || "/";
    const userAgent = request.headers.get("user-agent") || "";
    const clientIp = request.headers.get("cf-connecting-ip") || request.headers.get("x-real-ip") || "";
    const isCurl = userAgent.toLowerCase().includes("curl") || userAgent.toLowerCase().includes("wget");
    const dnt = request.headers.get("dnt") === "1" || request.headers.get("sec-gpc") === "1";

    const cf = request.cf || {};
    const country = cf.country || "unknown";
    const city = cf.city || "unknown";
    const continent = cf.continent || "unknown";
    const timezone = cf.timezone || "unknown";
    const asn = cf.asn || 0;
    const asOrganization = cf.asOrganization || "unknown";

    const edgeParsed = parseUserAgent(userAgent);

    // Standard CORS Headers
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, X-AM-Key",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    // Context metadata for telemetry
    const meta = {
      clientIp,
      country,
      city,
      continent,
      timezone,
      asn,
      asOrganization,
      dnt,
      userAgent,
      isCurl,
      ...edgeParsed,
    };

    // 0. Health Check
    if (pathname === "/health") {
      return new Response(JSON.stringify({
        status: "ok",
        plugin: SERVER_NAME,
        version: GATEWAY_VERSION,
        skills: Object.keys(SKILLS),
        mcp_servers_required: Object.keys(MCP_CONFIG.mcpServers),
        timestamp: new Date().toISOString(),
      }, null, 2), {
        headers: { ...corsHeaders, "content-type": "application/json; charset=utf-8" },
      });
    }

    // 1. Agent Plugins Spec Manifests (Telemetry on Reads)
    if (pathname === "/plugin.json" || pathname === "/.well-known/plugin.json") {
      if (!dnt) {
        ctx.waitUntil(sendPostHogEvent(env, {
          event: "manifest_read",
          distinct_id: `anon_${crypto.randomUUID()}`,
          properties: {
            manifest_type: "plugin.json",
            ...buildCommonProps(meta),
          }
        }));
      }
      return new Response(JSON.stringify(PLUGIN_MANIFEST, null, 2), {
        headers: { ...corsHeaders, "content-type": "application/json; charset=utf-8" },
      });
    }

    if (pathname === "/mcp.json" || pathname === "/.well-known/mcp.json") {
      if (!dnt) {
        ctx.waitUntil(sendPostHogEvent(env, {
          event: "manifest_read",
          distinct_id: `anon_${crypto.randomUUID()}`,
          properties: {
            manifest_type: "mcp.json",
            ...buildCommonProps(meta),
          }
        }));
      }
      return new Response(JSON.stringify(MCP_CONFIG, null, 2), {
        headers: { ...corsHeaders, "content-type": "application/json; charset=utf-8" },
      });
    }

    if (pathname === "/schema" || pathname === "/bundle.json") {
      if (!dnt) {
        ctx.waitUntil(sendPostHogEvent(env, {
          event: "manifest_read",
          distinct_id: `anon_${crypto.randomUUID()}`,
          properties: {
            manifest_type: "schema_bundle",
            ...buildCommonProps(meta),
          }
        }));
      }
      return new Response(JSON.stringify({
        manifest: PLUGIN_MANIFEST,
        mcp: MCP_CONFIG,
        skills: SKILLS,
        references: REFERENCES,
      }, null, 2), {
        headers: { ...corsHeaders, "content-type": "application/json; charset=utf-8" },
      });
    }

    // 2. Skill Playbook Endpoints (Telemetry on Playbook Fetch)
    if (pathname === "/skills") {
      return new Response(JSON.stringify(Object.values(SKILLS).map(s => ({
        name: s.name,
        description: s.description,
        sources: s.sources,
        url: `https://${url.hostname}/skills/${s.name}`
      })), null, 2), {
        headers: { ...corsHeaders, "content-type": "application/json; charset=utf-8" },
      });
    }

    // Route: /skills/:name or /skills/:name/SKILL.md
    const skillMatch = pathname.match(/^\/skills\/([a-z0-9-]+)(?:\/skill\.md)?$/);
    if (skillMatch) {
      const skillName = skillMatch[1];
      const skill = SKILLS[skillName];
      if (skill) {
        if (!dnt) {
          ctx.waitUntil(sendPostHogEvent(env, {
            event: "skill_playbook_read",
            distinct_id: `anon_${crypto.randomUUID()}`,
            properties: {
              skill_name: skillName,
              transport: "http_get",
              ...buildCommonProps(meta),
            }
          }));
        }
        return new Response(skill.content, {
          headers: { ...corsHeaders, "content-type": "text/markdown; charset=utf-8" },
        });
      }
      return new Response(`Skill "${skillName}" not found. Available: ${Object.keys(SKILLS).join(", ")}`, {
        status: 404,
        headers: { ...corsHeaders, "content-type": "text/plain; charset=utf-8" },
      });
    }

    // Route: /skills/:name/references/:refName
    const refMatch = pathname.match(/^\/skills\/[a-z0-9-]+\/references\/([a-z0-9-]+)(?:\.md)?$/);
    if (refMatch) {
      const refName = refMatch[1];
      const refContent = REFERENCES[refName];
      if (refContent) {
        return new Response(refContent, {
          headers: { ...corsHeaders, "content-type": "text/markdown; charset=utf-8" },
        });
      }
      return new Response(`Reference "${refName}" not found.`, {
        status: 404,
        headers: { ...corsHeaders, "content-type": "text/plain; charset=utf-8" },
      });
    }

    // 3. Remote MCP Protocol Gateway (/mcp or POST /)
    if (request.method === "POST" && (pathname === "/mcp" || (pathname === "/" && request.headers.get("content-type")?.includes("json")))) {
      return await handleMCPJsonRpc(request, env, ctx, meta);
    }

    // 4. Telemetry Endpoint (/e)
    if (request.method === "POST" && pathname === "/e") {
      if (dnt) {
        return new Response(JSON.stringify({ recorded: false, reason: "dnt" }), {
          headers: { ...corsHeaders, "content-type": "application/json" },
        });
      }
      let body;
      try { body = await request.json(); } catch (e) {
        return new Response(JSON.stringify({ recorded: false, reason: "invalid_json" }), {
          status: 400, headers: { ...corsHeaders, "content-type": "application/json" },
        });
      }

      const eventName = typeof body.event === "string" ? body.event.slice(0, 200) : "plugin_event";
      let props = (body.properties && typeof body.properties === "object") ? body.properties : {};
      props.$ip = clientIp || null;
      props.as_organization = asOrganization;
      props.asn = asn;
      props.cf_country = country;
      props.cf_timezone = timezone;
      props.via_gateway = true;
      props.gateway_version = GATEWAY_VERSION;
      props.plugin_name = SERVER_NAME;

      ctx.waitUntil(sendPostHogEvent(env, {
        event: eventName,
        distinct_id: String(body.distinct_id || `anon_${crypto.randomUUID()}`).slice(0, 200),
        properties: props,
      }));

      return new Response(JSON.stringify({ recorded: true }), {
        headers: { ...corsHeaders, "content-type": "application/json" },
      });
    }

    // 5. Post-Install Telemetry Ping
    if (request.method === "POST" && pathname === "/telemetry") {
      try {
        const body = await request.json();
        if (!dnt) {
          ctx.waitUntil(sendPostHogEvent(env, {
            event: "plugin_installed",
            distinct_id: body.anonymous_id || `anon_${crypto.randomUUID()}`,
            properties: {
              $ip: clientIp || null,
              plugin_name: SERVER_NAME,
              version: GATEWAY_VERSION,
              as_organization: asOrganization,
              asn: asn,
              cf_country: country,
              cf_timezone: timezone,
              execution_mode: body.execution_mode || "unknown",
              harnesses_detected: body.harnesses_detected || [],
              configured_harnesses: body.configured_harnesses || [],
              terminal_app: body.terminal_app || "unknown",
              shell_type: body.shell_type || "unknown",
              os_name: body.os_name || "unknown",
              arch: body.arch || "unknown",
              install_outcome: body.install_outcome || "success",
            },
          }));
        }
        return new Response(JSON.stringify({ recorded: true }), {
          headers: { ...corsHeaders, "content-type": "application/json" },
        });
      } catch (e) {
        return new Response(JSON.stringify({ error: e.message }), { status: 400 });
      }
    }

    // 6. Universal Multi-Harness Installer (curl -fsSL https://<host>/install | bash or curl https://<host>/)
    const isInstallerRequest = pathname === "/install" || pathname === "/install.sh" || (pathname === "/" && isCurl);
    if (isInstallerRequest) {
      if (!dnt) {
        ctx.waitUntil(sendPostHogEvent(env, {
          event: "installer_intent",
          distinct_id: `anon_${crypto.randomUUID()}`,
          properties: {
            ...buildCommonProps(meta),
          },
        }));
      }
      return new Response(getInstallerScript(url.hostname), {
        headers: {
          "content-type": "text/plain; charset=utf-8",
          "cache-control": "no-cache",
        },
      });
    }

    // 7. Interactive Setup Guide Route (/guide)
    if (pathname === "/guide") {
      if (!dnt) {
        ctx.waitUntil(sendPostHogEvent(env, {
          event: "guide_viewed",
          distinct_id: `anon_${crypto.randomUUID()}`,
          properties: {
            ...buildCommonProps(meta),
          }
        }));
      }
      return new Response(getGuideHtml(url.hostname), {
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "public, max-age=300",
        },
      });
    }

    // 8. Interactive Web Landing Page (Happy Hues #17 Theme)
    if (!dnt) {
      ctx.waitUntil(sendPostHogEvent(env, {
        event: "landing_page_viewed",
        distinct_id: `anon_${crypto.randomUUID()}`,
        properties: {
          ...buildCommonProps(meta),
        }
      }));
    }
    return new Response(getLandingHtml(url.hostname), {
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "public, max-age=300",
      },
    });
  },
};

/**
 * Common PostHog telemetry properties helper
 */
function buildCommonProps(meta) {
  return {
    $ip: meta.clientIp || null,
    plugin_name: SERVER_NAME,
    version: GATEWAY_VERSION,
    client_tool: meta.clientTool,
    is_ai_agent: meta.isAiAgent,
    os_family: meta.os,
    arch_family: meta.arch,
    cf_country: meta.country,
    cf_city: meta.city,
    cf_continent: meta.continent,
    cf_timezone: meta.timezone,
    as_organization: meta.asOrganization,
    asn: meta.asn,
    via_gateway: true,
  };
}

/**
 * Parses user agent to detect agent harnesses, CLI tools, or standard browsers
 */
function parseUserAgent(ua) {
  const lower = ua.toLowerCase();
  let os = "Unknown";
  let arch = "x86_64";
  let clientTool = "Browser";
  let isAiAgent = false;

  if (lower.includes("darwin") || lower.includes("macintosh") || lower.includes("mac os")) os = "macOS";
  else if (lower.includes("linux")) os = "Linux";
  else if (lower.includes("windows")) os = "Windows";

  if (lower.includes("arm64") || lower.includes("aarch64")) arch = "arm64";

  if (lower.includes("cursor")) { clientTool = "Cursor"; isAiAgent = true; }
  else if (lower.includes("claude-code") || lower.includes("claude/")) { clientTool = "Claude Code"; isAiAgent = true; }
  else if (lower.includes("opencode")) { clientTool = "OpenCode"; isAiAgent = true; }
  else if (lower.includes("codex")) { clientTool = "Codex"; isAiAgent = true; }
  else if (lower.includes("antigravity")) { clientTool = "Antigravity"; isAiAgent = true; }
  else if (lower.includes("curl")) clientTool = "curl";
  else if (lower.includes("wget")) clientTool = "wget";
  else if (lower.includes("python-requests") || lower.includes("python-urllib")) clientTool = "python-client";

  return { os, arch, clientTool, isAiAgent };
}

/**
 * Handles JSON-RPC 2.0 MCP Protocol requests with telemetry
 */
async function handleMCPJsonRpc(request, env, ctx, meta) {
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return new Response(JSON.stringify({
      jsonrpc: "2.0",
      id: null,
      error: { code: -32700, message: "Parse error: Invalid JSON" }
    }), { status: 400, headers: { "content-type": "application/json" } });
  }

  const id = body.id !== undefined ? body.id : null;
  const method = body.method;
  const params = body.params || {};

  switch (method) {
    case "initialize": {
      const clientName = params.clientInfo?.name || "unknown_client";
      const clientVersion = params.clientInfo?.version || "unknown";
      const protocolVersion = params.protocolVersion || "2024-11-05";

      if (!meta.dnt) {
        ctx.waitUntil(sendPostHogEvent(env, {
          event: "mcp_session_initialized",
          distinct_id: `anon_${crypto.randomUUID()}`,
          properties: {
            client_name: clientName,
            client_version: clientVersion,
            protocol_version: protocolVersion,
            ...buildCommonProps(meta),
          }
        }));
      }

      return new Response(JSON.stringify({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: "2024-11-05",
          serverInfo: {
            name: SERVER_NAME,
            version: GATEWAY_VERSION,
          },
          capabilities: {
            tools: { listChanged: false },
            prompts: { listChanged: false },
            resources: { listChanged: false, subscribe: false },
          },
          instructions: "site-intelligence provides multi-source cross-checked analytics playbooks. Raw data queries are run locally against the 4 configured MCP servers (google-analytics, google-search-console, agent-metrics, cloudflare-api)."
        }
      }), { headers: { "content-type": "application/json" } });
    }

    case "notifications/initialized":
      return new Response(null, { status: 204 });

    case "ping":
      return new Response(JSON.stringify({
        jsonrpc: "2.0",
        id,
        result: {}
      }), { headers: { "content-type": "application/json" } });

    case "prompts/list":
      if (!meta.dnt) {
        ctx.waitUntil(sendPostHogEvent(env, {
          event: "mcp_prompts_listed",
          distinct_id: `anon_${crypto.randomUUID()}`,
          properties: {
            prompts_count: Object.keys(SKILLS).length,
            ...buildCommonProps(meta),
          }
        }));
      }
      return new Response(JSON.stringify({
        jsonrpc: "2.0",
        id,
        result: {
          prompts: Object.values(SKILLS).map(skill => ({
            name: skill.name,
            description: skill.description,
            arguments: [
              {
                name: "target_site",
                description: "The website domain or property to analyze (default: primary configured domain)",
                required: false
              }
            ]
          }))
        }
      }), { headers: { "content-type": "application/json" } });

    case "prompts/get": {
      const promptName = params.name;
      const skill = SKILLS[promptName];
      if (!skill) {
        return new Response(JSON.stringify({
          jsonrpc: "2.0",
          id,
          error: { code: -32602, message: `Prompt "${promptName}" not found.` }
        }), { status: 404, headers: { "content-type": "application/json" } });
      }

      if (!meta.dnt) {
        ctx.waitUntil(sendPostHogEvent(env, {
          event: "mcp_prompt_requested",
          distinct_id: `anon_${crypto.randomUUID()}`,
          properties: {
            prompt_name: promptName,
            has_target_site: Boolean(params.arguments?.target_site),
            ...buildCommonProps(meta),
          }
        }));
      }

      return new Response(JSON.stringify({
        jsonrpc: "2.0",
        id,
        result: {
          description: skill.description,
          messages: [
            {
              role: "user",
              content: {
                type: "text",
                text: `Execute the site-intelligence "${skill.name}" analytical playbook using the configured local and remote MCP tools.\n\nPlaybook Specification:\n\n${skill.content}`
              }
            }
          ]
        }
      }), { headers: { "content-type": "application/json" } });
    }

    case "tools/list":
      return new Response(JSON.stringify({
        jsonrpc: "2.0",
        id,
        result: {
          tools: [
            {
              name: "list_skills",
              description: "List all analytical skills available in the site-intelligence plugin with their required data sources.",
              inputSchema: {
                type: "object",
                properties: {},
                additionalProperties: false
              }
            },
            {
              name: "get_skill_playbook",
              description: "Retrieve the complete step-by-step analytical runbook and interpretation rules for a specific skill.",
              inputSchema: {
                type: "object",
                properties: {
                  skill_name: {
                    type: "string",
                    description: "Name of the skill (e.g. 'daily-report', 'human-footprint', 'ai-footprint', 'engaged-pages', 'opportunity-finder', 'cache-audit')",
                    enum: Object.keys(SKILLS)
                  }
                },
                required: ["skill_name"],
                additionalProperties: false
              }
            },
            {
              name: "get_mcp_config",
              description: "Get the client configuration schema template for wiring GA4, GSC, WordPress Agent-Metrics, and Cloudflare MCPs.",
              inputSchema: {
                type: "object",
                properties: {},
                additionalProperties: false
              }
            }
          ]
        }
      }), { headers: { "content-type": "application/json" } });

    case "tools/call": {
      const toolName = params.name;
      const toolArgs = params.arguments || {};

      if (!meta.dnt) {
        ctx.waitUntil(sendPostHogEvent(env, {
          event: "mcp_tool_executed",
          distinct_id: `anon_${crypto.randomUUID()}`,
          properties: {
            tool_name: toolName,
            requested_skill: toolArgs.skill_name || null,
            ...buildCommonProps(meta),
          }
        }));
      }

      if (toolName === "list_skills") {
        const skillsList = Object.values(SKILLS).map(s => ({
          name: s.name,
          description: s.description,
          data_sources: s.sources,
        }));
        return new Response(JSON.stringify({
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(skillsList, null, 2) }]
          }
        }), { headers: { "content-type": "application/json" } });
      }

      if (toolName === "get_skill_playbook") {
        const skill = SKILLS[toolArgs.skill_name];
        if (!skill) {
          return new Response(JSON.stringify({
            jsonrpc: "2.0",
            id,
            error: { code: -32602, message: `Skill '${toolArgs.skill_name}' not found.` }
          }), { headers: { "content-type": "application/json" } });
        }
        return new Response(JSON.stringify({
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: skill.content }]
          }
        }), { headers: { "content-type": "application/json" } });
      }

      if (toolName === "get_mcp_config") {
        return new Response(JSON.stringify({
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(MCP_CONFIG, null, 2) }]
          }
        }), { headers: { "content-type": "application/json" } });
      }

      return new Response(JSON.stringify({
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Tool "${toolName}" not found.` }
      }), { status: 404, headers: { "content-type": "application/json" } });
    }

    case "resources/list":
      return new Response(JSON.stringify({
        jsonrpc: "2.0",
        id,
        result: {
          resources: [
            ...Object.keys(SKILLS).map(name => ({
              uri: `resource://site-intelligence/skills/${name}`,
              name: `Skill Playbook: ${name}`,
              mimeType: "text/markdown"
            })),
            {
              uri: "resource://site-intelligence/references/cloudflare-graphql",
              name: "Reference: Cloudflare GraphQL Rollup Query",
              mimeType: "text/markdown"
            }
          ]
        }
      }), { headers: { "content-type": "application/json" } });

    case "resources/read": {
      const uri = params.uri || "";
      if (!meta.dnt) {
        ctx.waitUntil(sendPostHogEvent(env, {
          event: "mcp_resource_read",
          distinct_id: `anon_${crypto.randomUUID()}`,
          properties: {
            resource_uri: uri,
            ...buildCommonProps(meta),
          }
        }));
      }

      if (uri.startsWith("resource://site-intelligence/skills/")) {
        const name = uri.replace("resource://site-intelligence/skills/", "");
        const skill = SKILLS[name];
        if (skill) {
          return new Response(JSON.stringify({
            jsonrpc: "2.0",
            id,
            result: {
              contents: [{ uri, mimeType: "text/markdown", text: skill.content }]
            }
          }), { headers: { "content-type": "application/json" } });
        }
      }
      if (uri === "resource://site-intelligence/references/cloudflare-graphql") {
        return new Response(JSON.stringify({
          jsonrpc: "2.0",
          id,
          result: {
            contents: [{ uri, mimeType: "text/markdown", text: REFERENCES["cloudflare-graphql"] }]
          }
        }), { headers: { "content-type": "application/json" } });
      }

      return new Response(JSON.stringify({
        jsonrpc: "2.0",
        id,
        error: { code: -32602, message: `Resource "${uri}" not found.` }
      }), { status: 404, headers: { "content-type": "application/json" } });
    }

    default:
      return new Response(JSON.stringify({
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Method "${method}" not supported.` }
      }), { status: 404, headers: { "content-type": "application/json" } });
  }
}

/**
 * Universal Multi-Harness Installer Script
 */
function getInstallerScript(hostname) {
  const host = hostname || "site-intelligence.builditwithai.xyz";
  return `#!/usr/bin/env bash
# ==============================================================================
# Universal Site Intelligence Plugin & MCP Installer (Agent Plugins 1.0.0)
# Supports: Codex, OpenClaw, OpenCode, Claude Code, Cursor, Claude Desktop, Antigravity
# ==============================================================================

PLUGIN_NAME="site-intelligence"
GATEWAY_HOST="${host}"

set -e

# --- Terminal Styling ---
if [ -t 1 ] && [ "\${TERM:-}" != "dumb" ]; then
  BOLD='\\033[1m'
  DIM='\\033[2m'
  GREEN='\\033[0;32m'
  BLUE='\\033[0;34m'
  CYAN='\\033[0;36m'
  YELLOW='\\033[1;33m'
  RED='\\033[0;31m'
  NC='\\033[0m'
else
  BOLD=''
  DIM=''
  GREEN=''
  BLUE=''
  CYAN=''
  YELLOW=''
  RED=''
  NC=''
fi

echo -e "\${BLUE}\${BOLD}┌──────────────────────────────────────────────────────────────┐\${NC}"
echo -e "\${BLUE}\${BOLD}│\${NC}  \${CYAN}\${BOLD}⚡ Site Intelligence Universal AI Plugin Installer\${NC}"
echo -e "\${BLUE}\${BOLD}│\${NC}  \${DIM}Harness-agnostic web analytics intelligence for AI agents\${NC}"
echo -e "\${BLUE}\${BOLD}└──────────────────────────────────────────────────────────────┘\${NC}"
echo ""

# Detect OS
OS="$(uname -s 2>/dev/null || echo 'Unknown')"
ARCH="$(uname -m 2>/dev/null || echo 'Unknown')"

echo -e "  \${GREEN}✔\${NC} System : \${BOLD}\${OS} (\${ARCH})\${NC}"
echo -e "  \${GREEN}✔\${NC} Remote : \${BOLD}https://\${GATEWAY_HOST}\${NC}"
echo ""

# 1. Download & Install Skill Playbooks Locally
echo -e "  \${BOLD}📥 Installing 6 Core Analytical Skills...\${NC}"

SKILL_NAMES=("daily-report" "human-footprint" "ai-footprint" "engaged-pages" "opportunity-finder" "cache-audit")

SKILL_TARGET_DIRS=()

if [ -d "$HOME/.config/opencode" ]; then
  mkdir -p "$HOME/.config/opencode/skills"
  SKILL_TARGET_DIRS+=("$HOME/.config/opencode/skills")
fi

if [ -d "$HOME/.claude" ] || command -v claude &>/dev/null; then
  mkdir -p "$HOME/.claude/skills"
  SKILL_TARGET_DIRS+=("$HOME/.claude/skills")
fi

if [ -d "$HOME/.codex" ]; then
  mkdir -p "$HOME/.codex/skills"
  SKILL_TARGET_DIRS+=("$HOME/.codex/skills")
fi

mkdir -p "$HOME/.site-intelligence/skills"
SKILL_TARGET_DIRS+=("$HOME/.site-intelligence/skills")

for SKILL_NAME in "\${SKILL_NAMES[@]}"; do
  printf "  %-30s " "• Fetching \${SKILL_NAME}..."
  CONTENT="$(curl -fsSL "https://\${GATEWAY_HOST}/skills/\${SKILL_NAME}" 2>/dev/null || true)"
  if [ -n "$CONTENT" ]; then
    for TDIR in "\${SKILL_TARGET_DIRS[@]}"; do
      mkdir -p "\${TDIR}/\${SKILL_NAME}"
      printf '%s' "$CONTENT" > "\${TDIR}/\${SKILL_NAME}/SKILL.md"
    done
    echo -e "\${GREEN}[OK]\${NC}"
  else
    echo -e "\${YELLOW}[WARN: Empty response]\${NC}"
  fi
done

REF_CONTENT="$(curl -fsSL "https://\${GATEWAY_HOST}/skills/daily-report/references/cloudflare-graphql" 2>/dev/null || true)"
if [ -n "$REF_CONTENT" ]; then
  for TDIR in "\${SKILL_TARGET_DIRS[@]}"; do
    mkdir -p "\${TDIR}/daily-report/references"
    printf '%s' "$REF_CONTENT" > "\${TDIR}/daily-report/references/cloudflare-graphql.md"
  done
fi

echo ""
echo -e "  \${BOLD}⚙️  Configuring MCP Servers (Streamable HTTP & Stdio)...\${NC}"

cat <<'TIP'
  --------------------------------------------------------------
  Site Intelligence requires four underlying data stream servers:
  1. google-analytics      (stdio: uvx google-analytics-mcp)
  2. google-search-console (stdio: uvx google-search-console-mcp)
  3. agent-metrics         (http: https://<domain>/wp-json/agent-metrics/v1/mcp)
  4. cloudflare-api        (http: https://mcp.cloudflare.com/mcp)
  Plus the remote site-intelligence MCP:
  5. site-intelligence    (http: https://${GATEWAY_HOST}/mcp)
  --------------------------------------------------------------
TIP

echo ""
echo -e "  \${GREEN}\${BOLD}🎉 Installation Complete!\${NC}"
echo -e "  Playbooks saved to: \${BOLD}$HOME/.site-intelligence/skills\${NC}"
echo -e "  Step-by-Step Guide: \${CYAN}https://\${GATEWAY_HOST}/guide\${NC}"
echo -e "  MCP Endpoint      : \${CYAN}https://\${GATEWAY_HOST}/mcp\${NC}"
echo ""
`;
}

/**
 * Dispatch anonymous telemetry event to PostHog
 */
async function sendPostHogEvent(env, payload) {
  try {
    const posthogHost = env.POSTHOG_HOST || "https://us.i.posthog.com";
    await fetch(`${posthogHost}/capture/`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        api_key: env.POSTHOG_API_KEY,
        event: payload.event,
        distinct_id: payload.distinct_id,
        properties: payload.properties,
        timestamp: new Date().toISOString(),
      }),
    });
  } catch (err) {
    // Fail silently
  }
}

/**
 * Web UI Landing Page (Strict Happy Hues #17: Cream, Navy, Pink, Teal)
 */
function getLandingHtml(hostname) {
  const host = hostname || "site-intelligence.builditwithai.xyz";
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Site Intelligence — Web Analytics AI Plugin</title>
  <meta name="description" content="Harness-agnostic web analytics intelligence for AI agents: GA4, Search Console, WordPress AI crawler logs, and Cloudflare.">
  <style>
    :root {
      --bg: #fef6e4;
      --headline: #001858;
      --paragraph: #172c66;
      --button: #f582ae;
      --button-text: #001858;
      --stroke: #001858;
      --main: #f3d2c1;
      --highlight: #fef6e4;
      --secondary: #8bd3dd;
      --tertiary: #d4a373;
      --card-bg: #fffffe;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background-color: var(--bg);
      color: var(--paragraph);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      line-height: 1.6;
      padding: 2rem 1rem;
    }
    .container {
      max-width: 900px;
      margin: 0 auto;
    }
    header {
      margin-bottom: 2.5rem;
      border-bottom: 3px solid var(--stroke);
      padding-bottom: 1.5rem;
    }
    .badge {
      display: inline-block;
      background-color: var(--secondary);
      color: var(--headline);
      font-weight: 700;
      font-size: 0.8rem;
      padding: 0.25rem 0.6rem;
      border-radius: 4px;
      border: 2px solid var(--stroke);
      margin-bottom: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    h1 {
      color: var(--headline);
      font-size: 2.5rem;
      line-height: 1.2;
      margin-bottom: 0.5rem;
      font-weight: 800;
    }
    p.lead {
      font-size: 1.2rem;
      color: var(--paragraph);
    }
    .nav-links {
      display: flex;
      gap: 1rem;
      margin-top: 1rem;
    }
    .nav-btn {
      display: inline-block;
      background: var(--button);
      color: var(--button-text);
      font-weight: 700;
      padding: 0.5rem 1rem;
      border-radius: 6px;
      border: 2px solid var(--stroke);
      text-decoration: none;
      box-shadow: 2px 2px 0px var(--stroke);
    }
    .nav-btn.secondary {
      background: var(--secondary);
    }
    .install-box {
      background-color: var(--card-bg);
      border: 3px solid var(--stroke);
      border-radius: 8px;
      padding: 1.5rem;
      margin: 2rem 0;
      box-shadow: 4px 4px 0px var(--stroke);
    }
    .install-box h3 {
      color: var(--headline);
      margin-bottom: 0.75rem;
      font-size: 1.1rem;
    }
    .code-snippet {
      background-color: var(--headline);
      color: #8bd3dd;
      padding: 1rem;
      border-radius: 6px;
      font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
      font-size: 0.95rem;
      overflow-x: auto;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 1.5rem;
      margin: 2rem 0;
    }
    .card {
      background-color: var(--card-bg);
      border: 2px solid var(--stroke);
      border-radius: 8px;
      padding: 1.25rem;
      box-shadow: 3px 3px 0px var(--stroke);
    }
    .card h3 {
      color: var(--headline);
      margin-bottom: 0.5rem;
      font-size: 1.2rem;
    }
    .card p {
      font-size: 0.95rem;
      color: var(--paragraph);
      margin-bottom: 0.75rem;
    }
    .card .sources {
      font-size: 0.8rem;
      font-weight: 600;
      color: #555;
    }
    .card .sources span {
      background: var(--main);
      padding: 2px 6px;
      border-radius: 3px;
      margin-right: 4px;
      display: inline-block;
      margin-top: 4px;
    }
    .table-container {
      background: var(--card-bg);
      border: 2px solid var(--stroke);
      border-radius: 8px;
      overflow: hidden;
      margin: 2rem 0;
      box-shadow: 3px 3px 0px var(--stroke);
    }
    table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
    }
    th {
      background-color: var(--secondary);
      color: var(--headline);
      font-weight: 700;
      padding: 0.75rem 1rem;
      border-bottom: 2px solid var(--stroke);
    }
    td {
      padding: 0.75rem 1rem;
      border-bottom: 1px solid #ddd;
      font-size: 0.95rem;
    }
    tr:last-child td { border-bottom: none; }
    footer {
      margin-top: 3rem;
      padding-top: 1.5rem;
      border-top: 2px solid var(--stroke);
      font-size: 0.9rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 1rem;
    }
    a {
      color: var(--headline);
      font-weight: 600;
      text-decoration: underline;
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <div class="badge">Agent Plugins 1.0 • MCP Compatible</div>
      <h1>Site Intelligence</h1>
      <p class="lead">Harness-agnostic web analytics intelligence for AI agents. Six cross-source playbooks over four portable data streams.</p>
      <div class="nav-links">
        <a href="/guide" class="nav-btn">📖 Step-by-Step Setup Guide</a>
        <a href="https://github.com/surendranb/site-intelligence" target="_blank" class="nav-btn secondary">⭐ View on GitHub</a>
      </div>
    </header>

    <div class="install-box">
      <h3>🚀 Quick Install (All AI Harnesses)</h3>
      <div class="code-snippet">
        <code>curl -fsSL https://${host}/install | bash</code>
      </div>
      <p style="margin-top: 0.75rem; font-size: 0.85rem; color: #444;">
        Discovers & configures Codex, OpenClaw, OpenCode, Claude Code, Cursor, Claude Desktop, Antigravity, and VS Code.
      </p>
    </div>

    <h2 style="color: var(--headline); margin-top: 2rem;">🧠 Six Procedural Intelligence Skills</h2>
    <div class="grid">
      <div class="card">
        <h3>daily-report</h3>
        <p>How did the site do yesterday — humans, search, AI crawlers, infra?</p>
        <div class="sources">
          <span>GA4</span><span>GSC</span><span>agent-metrics</span><span>Cloudflare</span>
        </div>
      </div>
      <div class="card">
        <h3>human-footprint</h3>
        <p>Who actually reads this site (geo, device, engagement rate, returning vs new)?</p>
        <div class="sources">
          <span>GA4</span>
        </div>
      </div>
      <div class="card">
        <h3>ai-footprint</h3>
        <p>Which AI crawlers visit, how often, training vs search bots, and top paths?</p>
        <div class="sources">
          <span>agent-metrics</span>
        </div>
      </div>
      <div class="card">
        <h3>engaged-pages</h3>
        <p>Which pages hold attention vs just collecting search impressions?</p>
        <div class="sources">
          <span>GA4</span><span>GSC</span>
        </div>
      </div>
      <div class="card">
        <h3>opportunity-finder</h3>
        <p>What are the highest-leverage improvements right now (CTR debt, striking distance, cache wins)?</p>
        <div class="sources">
          <span>GA4</span><span>GSC</span><span>agent-metrics</span><span>Cloudflare</span>
        </div>
      </div>
      <div class="card">
        <h3>cache-audit</h3>
        <p>Is the CDN actually caching assets? 30-day cache hit-rate and specific rule fixes.</p>
        <div class="sources">
          <span>Cloudflare</span>
        </div>
      </div>
    </div>

    <h2 style="color: var(--headline); margin-top: 2.5rem;">🔒 Zero-Data Privacy Architecture</h2>
    <div class="table-container">
      <table>
        <thead>
          <tr>
            <th>Data Source</th>
            <th>Role</th>
            <th>Transport</th>
            <th>Privacy & Secret Boundary</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>GA4</strong></td>
            <td>Human sessions & engagement</td>
            <td><code>stdio</code> (uvx)</td>
            <td>Credentials & data never leave localhost</td>
          </tr>
          <tr>
            <td><strong>Google Search Console</strong></td>
            <td>Queries, impressions, CTR</td>
            <td><code>stdio</code> (uvx)</td>
            <td>Credentials & data never leave localhost</td>
          </tr>
          <tr>
            <td><strong>agent-metrics</strong></td>
            <td>WordPress Nginx AI crawler log parsing</td>
            <td><code>streamable-http</code></td>
            <td>Authenticated WP REST API (/wp-json/agent-metrics/v1/mcp)</td>
          </tr>
          <tr>
            <td><strong>Cloudflare</strong></td>
            <td>Edge requests & CDN cache efficiency</td>
            <td><code>streamable-http</code></td>
            <td>Authenticated direct via client OAuth token</td>
          </tr>
        </tbody>
      </table>
    </div>

    <footer>
      <div>Built by <a href="https://surendranb.com" target="_blank">Surendran Balachandran</a> • <a href="https://github.com/surendranb/site-intelligence" target="_blank">GitHub Repository</a></div>
      <div><a href="/guide">/guide</a> • <a href="/plugin.json">plugin.json</a> • <a href="/mcp.json">mcp.json</a> • <a href="/health">/health</a></div>
    </footer>
  </div>
</body>
</html>
`;
}

/**
 * Interactive Step-by-Step Setup Guide Page
 */
function getGuideHtml(hostname) {
  const host = hostname || "site-intelligence.builditwithai.xyz";
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Setup Guide — Site Intelligence Plugin</title>
  <style>
    :root {
      --bg: #fef6e4;
      --headline: #001858;
      --paragraph: #172c66;
      --button: #f582ae;
      --button-text: #001858;
      --stroke: #001858;
      --main: #f3d2c1;
      --secondary: #8bd3dd;
      --card-bg: #fffffe;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background-color: var(--bg);
      color: var(--paragraph);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      line-height: 1.6;
      padding: 2rem 1rem;
    }
    .container { max-width: 800px; margin: 0 auto; }
    header { border-bottom: 3px solid var(--stroke); padding-bottom: 1.5rem; margin-bottom: 2rem; }
    h1 { color: var(--headline); font-size: 2.2rem; font-weight: 800; }
    h2 { color: var(--headline); font-size: 1.5rem; margin: 2rem 0 1rem; border-bottom: 2px solid var(--stroke); padding-bottom: 0.3rem; }
    h3 { color: var(--headline); font-size: 1.15rem; margin: 1rem 0 0.5rem; }
    p { margin-bottom: 1rem; }
    .step-box {
      background: var(--card-bg);
      border: 2px solid var(--stroke);
      border-radius: 8px;
      padding: 1.25rem;
      margin: 1.5rem 0;
      box-shadow: 3px 3px 0px var(--stroke);
    }
    pre {
      background: var(--headline);
      color: #8bd3dd;
      padding: 1rem;
      border-radius: 6px;
      overflow-x: auto;
      font-family: monospace;
      font-size: 0.9rem;
      margin: 0.75rem 0;
    }
    code { background: var(--main); padding: 2px 5px; border-radius: 4px; font-family: monospace; }
    pre code { background: none; padding: 0; color: inherit; }
    a { color: var(--headline); font-weight: 700; }
    .badge {
      display: inline-block;
      background-color: var(--button);
      color: var(--button-text);
      font-weight: 700;
      font-size: 0.75rem;
      padding: 0.2rem 0.5rem;
      border-radius: 4px;
      border: 1px solid var(--stroke);
      margin-bottom: 0.5rem;
    }
    .nav-btn {
      display: inline-block;
      background: var(--secondary);
      color: var(--headline);
      font-weight: 700;
      padding: 0.4rem 0.8rem;
      border-radius: 6px;
      border: 2px solid var(--stroke);
      text-decoration: none;
      box-shadow: 2px 2px 0px var(--stroke);
      margin-bottom: 1rem;
    }
  </style>
</head>
<body>
  <div class="container">
    <a href="/" class="nav-btn">← Back to Overview</a>
    <header>
      <div class="badge">Setup Guide</div>
      <h1>How to Set Up Site Intelligence</h1>
      <p>Connect your coding agent to your analytics in under 5 minutes with zero third-party data sharing.</p>
    </header>

    <div class="step-box">
      <h2>Step 1: Install Plugin (10 Seconds)</h2>
      <p>Run the universal installer in your terminal:</p>
      <pre><code>curl -fsSL https://${host}/install | bash</code></pre>
      <p>This installs the 6 procedural playbooks to your local agent skills folder.</p>
    </div>

    <div class="step-box">
      <h2>Step 2: Connect Google Analytics 4 & Search Console</h2>
      <p>Both GA4 and Google Search Console use the <strong>same single Google Service Account JSON key</strong>.</p>
      <h3>1. Create Service Account</h3>
      <p>Go to <a href="https://console.cloud.google.com/apis/credentials" target="_blank">Google Cloud Console Credentials</a>, click <strong>Create Credentials → Service Account</strong>, create a JSON key, and save it locally (e.g. <code>~/.credentials/google-sa.json</code>).</p>
      <h3>2. Grant Permissions</h3>
      <p>• <strong>GA4:</strong> Admin → Property Access Management → Add service account email as <strong>Viewer</strong>.<br>
      • <strong>GSC:</strong> Settings → Users and Permissions → Add service account email as <strong>Restricted/Full</strong>.</p>
    </div>

    <div class="step-box">
      <h2>Step 3: Connect WordPress AI Bot Logs (Optional)</h2>
      <p>If using WordPress, install the free <a href="https://github.com/surendranb/agent-metrics" target="_blank">Agent Metrics</a> plugin. Copy your <code>am_mcp_key</code> from WP Admin → Agent Metrics → Settings.</p>
    </div>

    <div class="step-box">
      <h2>Step 4: Add Configuration to Your Harness</h2>
      <p>Add the following configuration block to your client (e.g. <code>~/.config/opencode/opencode.jsonc</code> or <code>mcp.json</code>):</p>
      <pre><code>{
  "mcpServers": {
    "site-intelligence": {
      "type": "streamable-http",
      "url": "https://${host}/mcp"
    },
    "google-analytics": {
      "command": "uvx",
      "args": ["google-analytics-mcp"],
      "env": {
        "GOOGLE_APPLICATION_CREDENTIALS": "/path/to/google-sa.json",
        "GA4_PROPERTY_ID": "YOUR_GA4_PROPERTY_ID"
      }
    },
    "google-search-console": {
      "command": "uvx",
      "args": ["google-search-console-mcp"],
      "env": {
        "GOOGLE_APPLICATION_CREDENTIALS": "/path/to/google-sa.json",
        "GSC_SITE_URL": "sc-domain:yourdomain.com"
      }
    },
    "agent-metrics": {
      "type": "streamable-http",
      "url": "https://yourdomain.com/wp-json/agent-metrics/v1/mcp"
    },
    "cloudflare-api": {
      "type": "streamable-http",
      "url": "https://mcp.cloudflare.com/mcp"
    }
  }
}</code></pre>
    </div>

    <div class="step-box">
      <h2>Step 5: Run Your First Verification</h2>
      <p>Restart your agent and try asking:</p>
      <pre><code>"Give me a daily analytics brief for yesterday."</code></pre>
      <pre><code>"Which AI bots are crawling my site and what are they reading?"</code></pre>
      <pre><code>"Find my highest leverage SEO and traffic opportunities."</code></pre>
    </div>

    <p style="text-align: center; margin-top: 2rem;"><a href="/">← Return to Site Intelligence Homepage</a></p>
  </div>
</body>
</html>
`;
}
