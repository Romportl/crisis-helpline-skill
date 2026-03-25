# Crisis Helplines Database

Build, maintain, and query a comprehensive database of mental health helplines, crisis lines, and support services for any region worldwide.

## Description

This skill enables OpenClaw agents to:
1. **Query** existing helpline data instantly from local JSON database
2. **Research** new helplines for any region using web scraping
3. **Enrich** data with user experiences from social media
4. **Store** structured data in Contextual AI RAG for nuanced queries
5. **Schedule** automatic weekly updates for covered regions
6. **Monitor** database freshness and coverage status

Supported helpline types:
- Mental health crisis lines
- Suicide prevention hotlines
- Domestic violence helplines
- Child abuse reporting lines
- LGBTQ+ crisis support
- Drug/alcohol addiction support
- Human trafficking hotlines
- Veterans crisis lines
- Elder abuse hotlines

## Quick Start

### Basic Lookup (No Setup Required)
The skill includes seed data for 20+ countries. Just ask:
- "What's the suicide hotline in Japan?"
- "Find LGBTQ+ crisis resources in the US"
- "What helplines are available in Czech Republic?"

### Advanced Features (Requires Setup)
For research, enrichment, and RAG capabilities, configure:
- **Apify** - Web scraping for new regions and scheduled refresh
- **Contextual AI** - RAG for nuanced queries

## Available Tools

| Tool | Description |
|------|-------------|
| `crisis_helplines_smart` | 🌟 **Recommended** — Auto-routes queries to best handler |
| `crisis_helplines_lookup` | Fast country-based lookup |
| `crisis_helplines_search` | Keyword search across database |
| `crisis_helplines_query` | RAG-enhanced contextual queries |
| `crisis_helplines_status` | Check database freshness and coverage |
| `crisis_helplines_schedule` | Enable/disable weekly auto-refresh |
| `crisis_helplines_refresh` | Execute scheduled refresh |
| `crisis_helplines_update` | Manual single-country update |

## Prerequisites

### For Basic Lookups
No setup required — uses bundled `data/helplines.json`

### For Research & Updates

#### Apify Account
1. Create account at https://apify.com (free tier available)
2. Get API token from Console → Settings → Integrations
3. Store as `APIFY_TOKEN` environment variable

#### Contextual AI Account (Optional but Recommended)
1. Create account at https://contextual.ai
2. Create a datastore named "Crisis Helplines Database"
3. Create an agent linked to the datastore
4. Note your **Agent ID** and **Datastore ID**
5. Store API key as `CONTEXTUAL_AI_KEY` environment variable

### Configuration

Add to your workspace `TOOLS.md`:

```markdown
### Crisis Helplines Skill

- **Apify Token:** (environment variable APIFY_TOKEN)
- **Contextual AI Key:** (environment variable CONTEXTUAL_AI_KEY)
- **Contextual AI Agent ID:** {your-agent-id}
- **Contextual AI Datastore ID:** {your-datastore-id}
```

## Workflows

### Workflow 1: Instant Lookup

For quick lookups from existing data:

1. Load `data/helplines.json`
2. Search by country, category, population, or language
3. Return formatted results with phone numbers and details

**Example query:** "What's the suicide hotline in Germany?"
**Response:** Returns Telefonseelsorge (0800 111 0 111, 24/7, free)

### Workflow 2: Research New Region

When adding helplines for a new region:

#### Step 1: Web Discovery
```
Use web_search with queries:
- "{region} mental health crisis helpline"
- "{region} suicide prevention hotline"
- "{region} domestic violence helpline"
- Also search in local language
```

#### Step 2: Scrape Details
```
Use web_fetch or apify-slash-rag-web-browser to scrape:
- findahelpline.com/countries/{code}
- Official helpline websites
- Government health department pages
```

#### Step 3: Verify Information
- Confirm phone numbers are current
- Check operating hours
- Note language availability
- Record source URLs

#### Step 4: Add to Database
Add entries to `data/helplines.json` following the schema:

```json
{
  "id": "{country_code}-{identifier}",
  "country": "{ISO_CODE}",
  "country_name": "{Full Name}",
  "region": null,
  "name": "{Helpline Name}",
  "phone": "{number}",
  "sms": "{number or null}",
  "chat_url": "{url or null}",
  "website": "{url}",
  "hours": "24/7",
  "languages": ["en", "es"],
  "categories": ["suicide", "crisis"],
  "populations": ["general"],
  "verified_at": "{ISO datetime}",
  "source": "{source_type}",
  "notes": "{additional info}"
}
```

### Workflow 3: RAG-Enhanced Queries

For nuanced questions like "I'm a Latina woman in San Francisco experiencing domestic violence":

#### Setup: Upload to Contextual AI
1. Create markdown documents using template in `references/document-template.md`
2. Upload to datastore:
```bash
curl -X POST "https://api.contextual.ai/v1/datastores/{datastore_id}/documents" \
  -H "Authorization: Bearer {api_key}" \
  -F "file=@{region}-helplines.md"
```

#### Query: Use RAG Agent
```bash
curl -X POST "https://api.contextual.ai/v1/agents/{agent_id}/query" \
  -H "Authorization: Bearer {api_key}" \
  -H "Content-Type: application/json" \
  -d '{"messages": [{"role": "user", "content": "{user_query}"}]}'
```

The RAG system returns grounded answers with citations, considering cultural needs, language preferences, and specific circumstances.

### Workflow 4: Enrich with User Experiences

To add user experience data:

1. **Search Reddit:**
```
Use call-actor with trudax/reddit-scraper-lite:
- searchQueries: ["{helpline} experience", "{number} review"]
- maxPostCount: 10
```

2. **Summarize Findings:**
- General sentiment
- Wait times
- Counselor quality
- Tips from users

3. **Add to Notes:**
Update the helpline entry's `notes` field or the markdown document's "User Experience Notes" section.

## Data Schema

### JSON Database Schema (`data/helplines.json`)

```json
{
  "id": "us-988",
  "country": "US",
  "country_name": "United States",
  "region": "California",
  "name": "988 Suicide & Crisis Lifeline",
  "phone": "988",
  "sms": "988",
  "chat_url": "https://988lifeline.org/chat/",
  "website": "https://988lifeline.org",
  "hours": "24/7",
  "languages": ["en", "es"],
  "categories": ["suicide", "crisis", "mental_health"],
  "populations": ["general"],
  "verified_at": "2026-03-25T00:00:00Z",
  "source": "official_website",
  "notes": "Call or text 988. Spanish: press 2."
}
```

### Field Definitions

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Unique ID: `{country_code}-{identifier}` |
| `country` | string | ISO 3166-1 alpha-2 code |
| `country_name` | string | Full country name |
| `region` | string/null | State/province if regional |
| `name` | string | Official helpline name |
| `phone` | string/null | Phone number |
| `sms` | string/null | SMS number |
| `chat_url` | string/null | Online chat URL |
| `website` | string | Official website |
| `hours` | string | Operating hours |
| `languages` | array | ISO 639-1 language codes |
| `categories` | array | See categories list below |
| `populations` | array | See populations list below |
| `verified_at` | string | ISO 8601 datetime of last verification |
| `source` | string | Data source type |
| `notes` | string/null | Additional information |

### Categories
- `suicide` - Suicide prevention
- `crisis` - General crisis support
- `mental_health` - Mental health support
- `domestic_violence` - DV/IPV support
- `child_abuse` - Child protection
- `sexual_assault` - Rape/SA crisis
- `lgbtq` - LGBTQ+ specific
- `substance_abuse` - Addiction support
- `trafficking` - Human trafficking
- `elder_abuse` - Senior abuse
- `veterans` - Military/veteran

### Populations
- `general` - All ages/groups
- `youth` - Children/teens/young adults
- `lgbtq` - LGBTQ+ community
- `veterans` - Military/veterans
- `elderly` - Seniors
- `men` - Men-specific
- `women` - Women-specific

## Safety Guidelines

### Critical Rules
1. **Always provide emergency numbers** (911, 112) for immediate danger
2. **Never delay** — provide helpline numbers first, details second
3. **Verify accuracy** — wrong numbers in a crisis can be dangerous
4. **Include alternatives** — text/chat for those who can't speak
5. **Note hours** — not all helplines are 24/7

### Response Template
When someone asks for crisis resources:

```
🆘 If you're in immediate danger, call [emergency number].

[Recommended Helpline Name]
📞 [Phone Number] ([hours])
💬 Text: [SMS number]
🌐 Chat: [URL]

[Additional relevant helplines...]

All calls are free and confidential.
```

## File Structure

```
crisis-helplines/
├── SKILL.md              # This file
├── index.js              # Tool implementation
├── package.json          # Dependencies
├── data/
│   └── helplines.json    # Helpline database
├── references/
│   ├── document-template.md    # Markdown template for RAG
│   ├── contextual-ai-api.md    # Contextual AI API reference
│   └── apify-actors.md         # Apify actors reference
├── examples/
│   ├── czech-helplines.md      # Example: Czech Republic
│   └── california-helplines.md # Example: California
├── scrapers/
│   ├── findahelpline-scraper.js
│   ├── iasp-scraper.js
│   └── verify.js
└── utils/
    └── search.js         # Search utilities
```

## Apify Actors Used

| Actor | Purpose |
|-------|---------|
| `apify/rag-web-browser` | Web scraping and search |
| `trudax/reddit-scraper-lite` | User experiences |
| `apify/google-search-scraper` | Targeted searches |

See `references/apify-actors.md` for detailed usage.

## Contextual AI Integration

The RAG integration enables nuanced queries:
- "I'm an immigrant in Germany who speaks Turkish"
- "LGBTQ+ resources for teens in Texas"
- "Domestic violence help in Czech Republic, English speaking"

See `references/contextual-ai-api.md` for API details.

## Updating the Database

### Manual Update
1. Research using workflow above
2. Add entries to `data/helplines.json`
3. Update `verified_at` timestamp
4. Upload to Contextual AI if using RAG

### Scheduled Weekly Updates

The skill can automatically refresh data for all covered regions on a weekly schedule.

#### Enable Weekly Refresh
Ask Claw: "Enable weekly refresh for crisis helplines"

Or use the tool directly:
```
crisis_helplines_schedule({ action: "enable" })
```

This will:
1. Register all currently covered regions for refresh
2. Generate cron/heartbeat instructions
3. Only refresh regions with data older than 30 days

#### Check Database Status
Ask Claw: "What's the status of the crisis helplines database?"

```
crisis_helplines_status()
```

Returns:
- Total helplines and countries covered
- Which regions have fresh vs stale data
- Current refresh schedule
- Recommendations for updates

#### Run Scheduled Refresh
Ask Claw: "Refresh the crisis helplines data"

```
crisis_helplines_refresh()
```

This will:
1. Check which regions have stale data (>30 days old)
2. Trigger Apify scraping for stale regions
3. Return dataset IDs for review
4. Update the refresh timestamp

#### HEARTBEAT.md Integration

Add to your HEARTBEAT.md for automatic weekly checks:
```markdown
- [ ] Check crisis helplines freshness (weekly): Run `crisis_helplines_status()`, if stale regions exist run `crisis_helplines_refresh()`
```

#### Cron Integration

For automated refresh via OpenClaw cron:
```
# Every 7 days at 3 AM
0 3 */7 * * crisis_helplines_refresh
```

### Automated Verification
Use the `scrapers/verify.js` script to:
- Check if phone numbers are still active
- Verify websites are accessible
- Flag outdated entries

## Version History

- **v1.2** (2026-03-25): Added scheduled refresh
  - Weekly auto-refresh for covered regions
  - Database status and freshness monitoring
  - HEARTBEAT.md and cron integration
  - Stale data detection (>30 days)

- **v1.0** (2026-03-25): Initial release
  - Seed data for 20+ countries
  - Local JSON lookup
  - Apify scraping integration
  - Contextual AI RAG integration
  - Czech Republic and California fully documented

## Credits

Built at OpenClaw Hack Day (March 25, 2026)

## License

MIT
