/**
 * crisis-helplines — OpenClaw skill
 *
 * Hybrid architecture:
 *   - Tier 1: Local JSON for fast, free lookups
 *   - Tier 2: Contextual AI RAG for nuanced, contextual queries
 *   - Scheduled refresh: Weekly updates for covered regions
 *
 * Tools registered:
 *   - crisis_helplines_smart       (auto-routing search)
 *   - crisis_helplines_lookup      (country code or name → helplines)
 *   - crisis_helplines_search      (free-text → matching helplines)
 *   - crisis_helplines_query       (RAG-enhanced contextual query)
 *   - crisis_helplines_update      (trigger Apify scrape to refresh data)
 *   - crisis_helplines_schedule    (set up weekly refresh via cron)
 *   - crisis_helplines_status      (check database freshness and coverage)
 */

import { readFileSync, writeFileSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_PATH = join(__dirname, "data", "helplines.json");
const SCHEDULE_PATH = join(__dirname, "data", "refresh-schedule.json");

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

const CONFIG = {
  // Contextual AI settings (override via env vars)
  contextualAI: {
    apiKey: process.env.CONTEXTUAL_AI_KEY || null,
    agentId: process.env.CONTEXTUAL_AI_AGENT_ID || null,
    datastoreId: process.env.CONTEXTUAL_AI_DATASTORE_ID || null,
    baseUrl: "https://api.contextual.ai/v1",
  },
  // Apify settings
  apify: {
    apiKey: process.env.APIFY_TOKEN || process.env.APIFY_API_KEY || null,
  },
  // Refresh settings
  refresh: {
    defaultIntervalDays: 7, // Weekly by default
    staleThresholdDays: 30, // Consider data stale after 30 days
  },
};

// ---------------------------------------------------------------------------
// Data access
// ---------------------------------------------------------------------------

function loadDB() {
  const raw = readFileSync(DB_PATH, "utf-8");
  return JSON.parse(raw);
}

function saveDB(db) {
  writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
}

function loadSchedule() {
  if (!existsSync(SCHEDULE_PATH)) {
    return { regions: [], lastFullRefresh: null, refreshIntervalDays: 7 };
  }
  return JSON.parse(readFileSync(SCHEDULE_PATH, "utf-8"));
}

function saveSchedule(schedule) {
  writeFileSync(SCHEDULE_PATH, JSON.stringify(schedule, null, 2), "utf-8");
}

// ---------------------------------------------------------------------------
// Country normalization
// ---------------------------------------------------------------------------

const COUNTRY_ALIASES = {
  // Common aliases → ISO alpha-2
  usa: "US", "united states": "US", america: "US",
  uk: "GB", "united kingdom": "GB", england: "GB", britain: "GB",
  czechia: "CZ", "czech republic": "CZ", "česko": "CZ", czech: "CZ",
  germany: "DE", deutschland: "DE",
  japan: "JP", 日本: "JP",
  australia: "AU",
  canada: "CA",
  india: "IN",
  brazil: "BR", brasil: "BR",
  "south africa": "ZA",
  "south korea": "KR", korea: "KR",
  france: "FR",
  spain: "ES", españa: "ES",
  italy: "IT", italia: "IT",
  california: "US-CA",
  international: "INT", global: "INT", worldwide: "INT",
};

function normalizeCountry(input) {
  if (!input) return null;
  const clean = input.trim().toLowerCase();
  if (clean.length === 2) return clean.toUpperCase();
  return COUNTRY_ALIASES[clean] || null;
}

// ---------------------------------------------------------------------------
// Query complexity detection
// ---------------------------------------------------------------------------

function isComplexQuery(query) {
  const q = query.toLowerCase();
  
  const personalIndicators = [
    "i am", "i'm", "i feel", "feeling", "my ", "help me",
    "scared", "afraid", "desperate", "suicidal", "abuse",
    "experiencing", "victim", "survivor", "need help"
  ];
  
  const demographicIndicators = [
    "latina", "latino", "hispanic", "asian", "immigrant",
    "refugee", "lgbtq", "gay", "lesbian", "trans", "queer",
    "teen", "teenager", "youth", "elderly", "senior",
    "veteran", "military", "disabled", "deaf", "blind"
  ];
  
  const languageIndicators = [
    "speak", "speaking", "language", "english", "spanish",
    "chinese", "vietnamese", "korean", "arabic", "russian",
    "only speak", "don't speak"
  ];
  
  let complexityScore = 0;
  
  for (const indicator of personalIndicators) {
    if (q.includes(indicator)) complexityScore += 2;
  }
  for (const indicator of demographicIndicators) {
    if (q.includes(indicator)) complexityScore += 1;
  }
  for (const indicator of languageIndicators) {
    if (q.includes(indicator)) complexityScore += 1;
  }
  
  if (query.split(" ").length > 10) complexityScore += 1;
  
  return complexityScore >= 2;
}

// ---------------------------------------------------------------------------
// Tool: crisis_helplines_lookup (Tier 1 - Local JSON)
// ---------------------------------------------------------------------------

export function crisis_helplines_lookup({ country }) {
  const db = loadDB();
  const code = normalizeCountry(country);

  let results;
  if (code) {
    if (code.includes("-")) {
      const [countryCode, regionCode] = code.split("-");
      results = db.helplines.filter(
        (h) => h.country === countryCode && 
               (h.region?.toLowerCase() === regionCode.toLowerCase() || !h.region)
      );
    } else {
      results = db.helplines.filter((h) => h.country === code);
    }
  } else {
    const q = country.toLowerCase();
    results = db.helplines.filter((h) =>
      h.country_name.toLowerCase().includes(q)
    );
  }

  if (results.length === 0) {
    const international = db.helplines.filter((h) => h.country === "INT");
    return {
      found: false,
      message: `No helplines found for "${country}". Try the international directories below, or ask me to update the database.`,
      fallbacks: international,
      hint: "For a more nuanced search, try crisis_helplines_query with your specific situation.",
    };
  }

  return {
    found: true,
    country: code || country,
    count: results.length,
    helplines: results,
  };
}

// ---------------------------------------------------------------------------
// Tool: crisis_helplines_search (Tier 1 - Local JSON)
// ---------------------------------------------------------------------------

export function crisis_helplines_search({ query }) {
  const db = loadDB();
  const q = query.toLowerCase();

  if (isComplexQuery(query) && CONFIG.contextualAI.apiKey && CONFIG.contextualAI.agentId) {
    return {
      found: false,
      routing: "rag",
      message: "This query appears to need contextual understanding. " +
               "Use crisis_helplines_query for better results.",
      originalQuery: query,
    };
  }

  const scored = db.helplines.map((h) => {
    let score = 0;
    const fields = [
      h.country_name,
      h.name,
      ...(h.categories || []),
      ...(h.populations || []),
      ...(h.languages || []),
      h.notes || "",
    ];
    for (const field of fields) {
      if (field.toLowerCase().includes(q)) score += 1;
    }
    if (h.country.toLowerCase() === q || h.country_name.toLowerCase() === q) {
      score += 3;
    }
    if ((h.categories || []).some(c => q.includes(c))) score += 2;
    if ((h.populations || []).some(p => q.includes(p))) score += 2;
    
    return { ...h, _score: score };
  });

  const results = scored
    .filter((h) => h._score > 0)
    .sort((a, b) => b._score - a._score)
    .slice(0, 20)
    .map(({ _score, ...h }) => h);

  if (results.length === 0) {
    const international = db.helplines.filter((h) => h.country === "INT");
    return {
      found: false,
      message: `No results for "${query}". Here are international directories that may help.`,
      fallbacks: international,
    };
  }

  return { found: true, count: results.length, helplines: results };
}

// ---------------------------------------------------------------------------
// Tool: crisis_helplines_query (Tier 2 - Contextual AI RAG)
// ---------------------------------------------------------------------------

export async function crisis_helplines_query({ query, contextual_api_key, agent_id }) {
  const apiKey = contextual_api_key || CONFIG.contextualAI.apiKey;
  const agentId = agent_id || CONFIG.contextualAI.agentId;

  if (!apiKey || !agentId) {
    console.log("[crisis-helplines] RAG not configured, falling back to local search");
    const localResult = crisis_helplines_search({ query });
    return {
      ...localResult,
      note: "Contextual AI not configured. For nuanced queries, set CONTEXTUAL_AI_KEY and CONTEXTUAL_AI_AGENT_ID.",
      fallback: true,
    };
  }

  try {
    const response = await fetch(`${CONFIG.contextualAI.baseUrl}/agents/${agentId}/query`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messages: [{ role: "user", content: query }],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Contextual AI API error: ${response.status} - ${errorText}`);
    }

    const result = await response.json();
    
    return {
      found: true,
      source: "contextual_ai_rag",
      response: result.message?.content || "No response generated",
      conversation_id: result.conversation_id,
      citations: result.retrieval_contents?.map(rc => ({
        document: rc.doc_name,
        section: rc.ctxl_metadata?.section_title,
        relevance: rc.score,
      })) || [],
      local_matches: crisis_helplines_search({ query }).helplines?.slice(0, 5) || [],
    };
  } catch (error) {
    console.error("[crisis-helplines] RAG query failed:", error.message);
    
    const localResult = crisis_helplines_search({ query });
    return {
      ...localResult,
      error: `RAG query failed: ${error.message}. Showing local search results.`,
      fallback: true,
    };
  }
}

// ---------------------------------------------------------------------------
// Tool: crisis_helplines_smart (Auto-routing)
// ---------------------------------------------------------------------------

export async function crisis_helplines_smart({ query }) {
  const isComplex = isComplexQuery(query);
  const ragAvailable = CONFIG.contextualAI.apiKey && CONFIG.contextualAI.agentId;
  
  if (isComplex && ragAvailable) {
    console.log("[crisis-helplines] Complex query detected, routing to RAG");
    return await crisis_helplines_query({ query });
  } else {
    console.log("[crisis-helplines] Simple query, using local search");
    const result = crisis_helplines_search({ query });
    
    if (!result.found && ragAvailable) {
      console.log("[crisis-helplines] No local results, trying RAG fallback");
      return await crisis_helplines_query({ query });
    }
    
    return {
      ...result,
      routing: "local",
      ragAvailable,
    };
  }
}

// ---------------------------------------------------------------------------
// Tool: crisis_helplines_status (Database freshness & coverage)
// ---------------------------------------------------------------------------

export function crisis_helplines_status() {
  const db = loadDB();
  const schedule = loadSchedule();
  const now = new Date();
  
  // Analyze coverage by country
  const countryCounts = {};
  const countryLastVerified = {};
  
  for (const h of db.helplines) {
    const country = h.country;
    countryCounts[country] = (countryCounts[country] || 0) + 1;
    
    if (h.verified_at) {
      const verified = new Date(h.verified_at);
      if (!countryLastVerified[country] || verified > countryLastVerified[country]) {
        countryLastVerified[country] = verified;
      }
    }
  }
  
  // Calculate freshness
  const staleThreshold = CONFIG.refresh.staleThresholdDays * 24 * 60 * 60 * 1000;
  const freshRegions = [];
  const staleRegions = [];
  
  for (const [country, lastVerified] of Object.entries(countryLastVerified)) {
    const ageMs = now - lastVerified;
    const ageDays = Math.floor(ageMs / (24 * 60 * 60 * 1000));
    
    if (ageMs > staleThreshold) {
      staleRegions.push({ country, ageDays, helplineCount: countryCounts[country] });
    } else {
      freshRegions.push({ country, ageDays, helplineCount: countryCounts[country] });
    }
  }
  
  // Sort by age (stalest first for stale, freshest first for fresh)
  staleRegions.sort((a, b) => b.ageDays - a.ageDays);
  freshRegions.sort((a, b) => a.ageDays - b.ageDays);
  
  return {
    summary: {
      totalHelplines: db.helplines.length,
      totalCountries: Object.keys(countryCounts).length,
      freshRegions: freshRegions.length,
      staleRegions: staleRegions.length,
      lastGlobalUpdate: db.last_global_update,
    },
    coverage: countryCounts,
    freshness: {
      fresh: freshRegions,
      stale: staleRegions,
      staleThresholdDays: CONFIG.refresh.staleThresholdDays,
    },
    schedule: {
      enabled: schedule.regions?.length > 0,
      regions: schedule.regions || [],
      intervalDays: schedule.refreshIntervalDays || CONFIG.refresh.defaultIntervalDays,
      lastRefresh: schedule.lastFullRefresh,
    },
    recommendations: staleRegions.length > 0 
      ? `${staleRegions.length} region(s) have stale data (>${CONFIG.refresh.staleThresholdDays} days). Consider running crisis_helplines_refresh.`
      : "All regions have fresh data.",
  };
}

// ---------------------------------------------------------------------------
// Tool: crisis_helplines_schedule (Set up weekly refresh)
// ---------------------------------------------------------------------------

export function crisis_helplines_schedule({ action, regions, interval_days }) {
  const schedule = loadSchedule();
  
  switch (action) {
    case "enable":
    case "add": {
      // Get all covered regions from database if not specified
      const db = loadDB();
      const coveredRegions = [...new Set(db.helplines.map(h => h.country))];
      const regionsToAdd = regions || coveredRegions;
      
      // Merge with existing
      const allRegions = [...new Set([...(schedule.regions || []), ...regionsToAdd])];
      schedule.regions = allRegions;
      schedule.refreshIntervalDays = interval_days || schedule.refreshIntervalDays || CONFIG.refresh.defaultIntervalDays;
      schedule.enabled = true;
      
      saveSchedule(schedule);
      
      // Generate cron instruction for OpenClaw
      const cronExpression = `0 3 */${schedule.refreshIntervalDays} * *`; // 3 AM every N days
      
      return {
        success: true,
        message: `Scheduled refresh enabled for ${allRegions.length} regions every ${schedule.refreshIntervalDays} days.`,
        regions: allRegions,
        intervalDays: schedule.refreshIntervalDays,
        cronInstruction: {
          description: "Add this to your OpenClaw cron or HEARTBEAT.md:",
          task: `Every ${schedule.refreshIntervalDays} days: Run crisis_helplines_refresh to update helpline data`,
          cronExpression,
          heartbeatEntry: `- [ ] Check if crisis helplines need refresh (every ${schedule.refreshIntervalDays} days)`,
        },
      };
    }
    
    case "disable":
    case "remove": {
      if (regions) {
        // Remove specific regions
        schedule.regions = (schedule.regions || []).filter(r => !regions.includes(r));
      } else {
        // Disable all
        schedule.regions = [];
        schedule.enabled = false;
      }
      
      saveSchedule(schedule);
      
      return {
        success: true,
        message: regions 
          ? `Removed ${regions.length} regions from refresh schedule.`
          : "Scheduled refresh disabled.",
        remainingRegions: schedule.regions,
      };
    }
    
    case "status":
    default: {
      return {
        enabled: schedule.enabled || false,
        regions: schedule.regions || [],
        intervalDays: schedule.refreshIntervalDays || CONFIG.refresh.defaultIntervalDays,
        lastRefresh: schedule.lastFullRefresh,
      };
    }
  }
}

// ---------------------------------------------------------------------------
// Tool: crisis_helplines_refresh (Execute scheduled refresh)
// ---------------------------------------------------------------------------

export async function crisis_helplines_refresh({ regions, apify_api_key, force }) {
  const apiKey = apify_api_key || CONFIG.apify.apiKey;
  const schedule = loadSchedule();
  const db = loadDB();
  
  if (!apiKey) {
    return {
      success: false,
      message: "Apify API key required for refresh. Set APIFY_TOKEN env var or pass apify_api_key.",
    };
  }
  
  // Determine which regions to refresh
  let regionsToRefresh = regions || schedule.regions;
  
  if (!regionsToRefresh || regionsToRefresh.length === 0) {
    // Default to all covered regions
    regionsToRefresh = [...new Set(db.helplines.map(h => h.country))];
  }
  
  // Filter to stale regions only (unless force=true)
  if (!force) {
    const now = new Date();
    const staleThreshold = CONFIG.refresh.staleThresholdDays * 24 * 60 * 60 * 1000;
    
    regionsToRefresh = regionsToRefresh.filter(country => {
      const helplines = db.helplines.filter(h => h.country === country);
      const latestVerified = helplines.reduce((latest, h) => {
        if (!h.verified_at) return latest;
        const verified = new Date(h.verified_at);
        return verified > latest ? verified : latest;
      }, new Date(0));
      
      return (now - latestVerified) > staleThreshold;
    });
    
    if (regionsToRefresh.length === 0) {
      return {
        success: true,
        message: "All regions are fresh. No refresh needed. Use force=true to refresh anyway.",
        regionsChecked: regions || schedule.regions,
      };
    }
  }
  
  // Trigger Apify scraping for each region
  const results = [];
  
  for (const country of regionsToRefresh.slice(0, 5)) { // Limit to 5 concurrent
    try {
      const countryName = db.helplines.find(h => h.country === country)?.country_name || country;
      
      const response = await fetch(
        `https://api.apify.com/v2/acts/apify~rag-web-browser/runs?token=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: `${countryName} mental health crisis helpline suicide prevention hotline 2024`,
            maxResults: 5,
            outputFormats: ["markdown"],
          }),
        }
      );
      
      const run = await response.json();
      results.push({
        country,
        success: true,
        runId: run.data?.id,
        datasetId: run.data?.defaultDatasetId,
      });
    } catch (error) {
      results.push({
        country,
        success: false,
        error: error.message,
      });
    }
  }
  
  // Update schedule
  schedule.lastFullRefresh = new Date().toISOString();
  saveSchedule(schedule);
  
  const successCount = results.filter(r => r.success).length;
  
  return {
    success: successCount > 0,
    message: `Refresh initiated for ${successCount}/${regionsToRefresh.length} regions.`,
    results,
    nextSteps: [
      "Wait for Apify runs to complete (check datasetIds)",
      "Review scraped data for accuracy",
      "Update data/helplines.json with verified information",
      "Update Contextual AI datastore if using RAG",
    ],
    remainingRegions: regionsToRefresh.slice(5),
  };
}

// ---------------------------------------------------------------------------
// Tool: crisis_helplines_update (Manual single-country update)
// ---------------------------------------------------------------------------

export async function crisis_helplines_update({ country, apify_api_key }) {
  const apiKey = apify_api_key || CONFIG.apify.apiKey;

  if (!apiKey) {
    return {
      success: false,
      message:
        "Apify API key not configured. Set APIFY_TOKEN env var or pass apify_api_key parameter. " +
        "You can also manually add helplines by editing data/helplines.json.",
    };
  }

  const targetCountry = country ? normalizeCountry(country) : "ALL";

  try {
    const response = await fetch(
      `https://api.apify.com/v2/acts/apify~rag-web-browser/runs?token=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `${country || "global"} mental health crisis helpline suicide prevention hotline`,
          maxResults: 10,
          outputFormats: ["markdown"],
        }),
      }
    );

    const run = await response.json();
    
    return {
      success: true,
      message: `Scraping started for ${targetCountry}. Run ID: ${run.data?.id}. ` +
        `Check Apify console for results, then update data/helplines.json.`,
      run_id: run.data?.id,
      dataset_id: run.data?.defaultDatasetId,
      target: targetCountry,
      next_steps: [
        "Wait for scraping to complete",
        "Review results in Apify console",
        "Add verified helplines to data/helplines.json",
        "Optionally upload markdown to Contextual AI for RAG",
      ],
    };
  } catch (err) {
    return {
      success: false,
      message: `Apify request failed: ${err.message}`,
    };
  }
}

// ---------------------------------------------------------------------------
// Skill registration (OpenClaw skills system)
// ---------------------------------------------------------------------------

export default {
  name: "crisis-helplines",
  version: "1.2.0",
  description: "Global database of mental health and crisis helplines with hybrid local + RAG architecture and scheduled refresh",
  
  tools: [
    {
      name: "crisis_helplines_smart",
      description:
        "🌟 RECOMMENDED: Smart helpline search that automatically routes to the best handler. " +
        "Use this for any helpline query - it handles both simple lookups and complex contextual questions. " +
        "Examples: 'suicide hotline Japan', 'I'm a Latina woman in SF experiencing domestic violence'.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Your question or search (can be simple or complex)",
          },
        },
        required: ["query"],
      },
      handler: crisis_helplines_smart,
    },
    {
      name: "crisis_helplines_lookup",
      description:
        "Fast lookup by country code (US, GB, CZ) or name. Returns all helplines for that country.",
      parameters: {
        type: "object",
        properties: {
          country: {
            type: "string",
            description: "Country code (ISO 3166-1 alpha-2) or country name",
          },
        },
        required: ["country"],
      },
      handler: crisis_helplines_lookup,
    },
    {
      name: "crisis_helplines_search",
      description:
        "Keyword search across helpline database. Matches names, categories (suicide, crisis), " +
        "populations (youth, veterans, lgbtq), and languages. Best for simple queries.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Search keywords (e.g., 'teen crisis', 'LGBTQ hotline', 'Spanish')",
          },
        },
        required: ["query"],
      },
      handler: crisis_helplines_search,
    },
    {
      name: "crisis_helplines_query",
      description:
        "RAG-enhanced query using Contextual AI. Best for nuanced, personal questions like " +
        "'I'm an immigrant who only speaks Spanish and needs mental health help in Texas'. " +
        "Requires Contextual AI configuration.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Detailed question about your situation and needs",
          },
          contextual_api_key: {
            type: "string",
            description: "Contextual AI API key (optional if env var set)",
          },
          agent_id: {
            type: "string",
            description: "Contextual AI agent ID (optional if env var set)",
          },
        },
        required: ["query"],
      },
      handler: crisis_helplines_query,
    },
    {
      name: "crisis_helplines_status",
      description:
        "Check database freshness and coverage. Shows which regions have fresh vs stale data, " +
        "total helpline counts, and refresh schedule status.",
      parameters: {
        type: "object",
        properties: {},
        required: [],
      },
      handler: crisis_helplines_status,
    },
    {
      name: "crisis_helplines_schedule",
      description:
        "Set up scheduled weekly refresh for covered regions. Actions: 'enable' (start refresh), " +
        "'disable' (stop refresh), 'status' (check current schedule). " +
        "Returns cron/heartbeat instructions for OpenClaw.",
      parameters: {
        type: "object",
        properties: {
          action: {
            type: "string",
            enum: ["enable", "disable", "status", "add", "remove"],
            description: "Action to perform",
          },
          regions: {
            type: "array",
            items: { type: "string" },
            description: "Specific country codes to add/remove (optional — defaults to all covered regions)",
          },
          interval_days: {
            type: "number",
            description: "Days between refreshes (default: 7)",
          },
        },
        required: [],
      },
      handler: crisis_helplines_schedule,
    },
    {
      name: "crisis_helplines_refresh",
      description:
        "Execute refresh for scheduled regions. Only refreshes stale regions unless force=true. " +
        "Use this in cron jobs or heartbeat checks.",
      parameters: {
        type: "object",
        properties: {
          regions: {
            type: "array",
            items: { type: "string" },
            description: "Specific country codes to refresh (optional — uses scheduled regions)",
          },
          apify_api_key: {
            type: "string",
            description: "Apify API key (optional if APIFY_TOKEN env var set)",
          },
          force: {
            type: "boolean",
            description: "Force refresh even if data is fresh (default: false)",
          },
        },
        required: [],
      },
      handler: crisis_helplines_refresh,
    },
    {
      name: "crisis_helplines_update",
      description:
        "Manual single-country update via Apify scraping. For scheduled updates, use crisis_helplines_schedule instead.",
      parameters: {
        type: "object",
        properties: {
          country: {
            type: "string",
            description: "Country to research (optional — omit for global)",
          },
          apify_api_key: {
            type: "string",
            description: "Apify API key (optional if APIFY_TOKEN env var set)",
          },
        },
        required: [],
      },
      handler: crisis_helplines_update,
    },
  ],
};
