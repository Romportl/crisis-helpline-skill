# Apify Actors Quick Reference

## Authentication

All API calls require your Apify token:
```
?token={your_apify_token}
```

Or header:
```
Authorization: Bearer {your_apify_token}
```

---

## Key Actors for Helpline Research

### 1. RAG Web Browser (`apify/rag-web-browser`)

**Best for:** General web scraping, Google searches, fetching page content

**Via OpenClaw tool:**
```
Use the apify-slash-rag-web-browser tool with:
- query: Search terms or direct URL
- maxResults: Number of results (1-10)
- outputFormats: ["markdown"]
```

**Via API:**
```bash
curl -X POST "https://api.apify.com/v2/acts/apify~rag-web-browser/runs?token={token}" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "Czech Republic mental health helpline",
    "maxResults": 5,
    "outputFormats": ["markdown"]
  }'
```

---

### 2. Reddit Scraper Lite (`trudax/reddit-scraper-lite`)

**Best for:** Finding user experiences and reviews

**Input:**
```json
{
  "searchQueries": ["988 crisis hotline experience"],
  "maxPostCount": 10,
  "maxComments": 5,
  "sort": "relevance"
}
```

**API call:**
```bash
curl -X POST "https://api.apify.com/v2/acts/trudax~reddit-scraper-lite/runs?token={token}" \
  -H "Content-Type: application/json" \
  -d '{
    "searchQueries": ["suicide hotline helped me", "crisis line experience"],
    "maxPostCount": 10,
    "maxComments": 5
  }'
```

**Cost:** ~$0.004 per result

---

### 3. Instagram Profile Scraper (`apify/instagram-profile-scraper`)

**Best for:** Checking helpline social media presence/activity

**Input:**
```json
{
  "usernames": ["988lifeline", "crisissupport"]
}
```

---

### 4. Twitter/X Scraper (`apify/twitter-scraper`)

**Best for:** Real-time mentions and user feedback

**Input:**
```json
{
  "searchTerms": ["#988Lifeline", "crisis hotline experience"],
  "maxTweets": 50,
  "onlyVerifiedUsers": false
}
```

---

### 5. Google Search Scraper (`apify/google-search-scraper`)

**Best for:** Targeted search queries

**Input:**
```json
{
  "queries": "site:findahelpline.com Czech Republic",
  "resultsPerPage": 10,
  "maxPagesPerQuery": 1
}
```

---

## API Workflow

### 1. Start Actor Run
```bash
curl -X POST "https://api.apify.com/v2/acts/{username}~{actor-name}/runs?token={token}" \
  -H "Content-Type: application/json" \
  -d '{input_json}'
```

Response:
```json
{
  "data": {
    "id": "run-id",
    "status": "READY",
    "defaultDatasetId": "dataset-id"
  }
}
```

### 2. Check Run Status
```bash
curl "https://api.apify.com/v2/actor-runs/{run-id}?token={token}"
```

Status values: `READY`, `RUNNING`, `SUCCEEDED`, `FAILED`, `ABORTED`

### 3. Get Results
```bash
curl "https://api.apify.com/v2/datasets/{dataset-id}/items?token={token}&limit=100"
```

---

## Using OpenClaw's Built-in Apify Tools

OpenClaw has native Apify integration with these tools:

| Tool | Purpose |
|------|---------|
| `apify-slash-rag-web-browser` | Quick web scraping and search |
| `call-actor` | Run any Apify actor |
| `fetch-actor-details` | Get actor input schema |
| `get-actor-output` | Retrieve run results |
| `search-actors` | Find actors in Apify Store |

### Example: Using call-actor

```
Use call-actor with:
- actor: "trudax/reddit-scraper-lite"
- input: {"searchQueries": ["988 experience"], "maxPostCount": 10}
```

---

## Cost Estimation

### Pay-Per-Result Actors

| Actor | Cost per Result |
|-------|-----------------|
| `trudax/reddit-scraper-lite` | ~$0.004 |
| `apify/instagram-profile-scraper` | ~$0.01 |
| `apify/twitter-scraper` | ~$0.002 |

### Platform Usage Actors
Some actors charge for compute time:
- ~$0.25 per compute unit
- 1 compute unit ≈ 1GB RAM for 1 hour

### Free Tier
- New accounts get $5 free credits
- Sufficient for initial testing and small projects

---

## Search Query Tips for Helplines

### Effective Patterns

**Country-specific:**
```
"{country} mental health crisis helpline"
"{country} suicide prevention hotline number"
"{country} domestic violence hotline 24/7"
```

**Aggregator sites:**
```
"site:findahelpline.com {country}"
"site:iasp.info {country} crisis center"
```

**Local language (examples):**
```
Czech: "krizová linka pomoc"
German: "Telefonseelsorge"
Spanish: "línea de crisis salud mental"
French: "SOS amitié"
```

**User experiences:**
```
"site:reddit.com {helpline name} experience"
"{crisis number} helped me"
"{helpline} review"
```

---

## Error Handling

| Status | Meaning | Action |
|--------|---------|--------|
| `SUCCEEDED` | Run completed | Fetch dataset |
| `FAILED` | Run failed | Check logs, adjust input |
| `ABORTED` | Manually stopped or timeout | Increase timeout or simplify |
| `TIMED-OUT` | Exceeded time limit | Use smaller input or more memory |

### Common Issues

1. **Empty dataset:** Query returned no results
   - Try broader search terms
   - Check if site is accessible

2. **Rate limited:** Too many requests
   - Add delays between calls
   - Use proxy configuration

3. **Blocked:** Site blocking scraper
   - Try different actor
   - Use residential proxies

---

## Useful Actor Discovery

Search Apify Store for specialized scrapers:

```
Use search-actors with keywords:
- "Reddit" - for Reddit scrapers
- "social media" - for platform scrapers
- "Google" - for search scrapers
- "news" - for news site scrapers
```

Many specialized actors exist for specific sites and use cases. Always check if a dedicated actor exists before building custom scraping logic.
