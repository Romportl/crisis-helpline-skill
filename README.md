# crisis-helplines

A global database of mental health and crisis intervention helplines for OpenClaw.

## What it does

- **Instant lookup**: Ask for helplines in any country by name or ISO code
- **Smart search**: Find helplines by category (suicide, crisis), population (youth, veterans, LGBTQ+), or language
- **Auto-update**: Trigger Apify scrapers to refresh and verify helpline data from authoritative sources (IASP, findahelpline.com, government sites)

## Why it matters

When someone asks an AI agent for crisis resources, the answer needs to be correct. Wrong numbers or outdated information in a crisis can be dangerous. This skill maintains a verified, timestamped database with source tracking — so the agent always knows how fresh the data is and can tell the user.

## Usage examples

```
"What's the suicide hotline in Japan?"
→ Returns Yorisoi Hotline (0120-279-338, 24/7) and TELL Lifeline (English)

"Find me LGBTQ+ crisis resources in the US"
→ Returns The Trevor Project (1-866-488-7386, 24/7)

"What helplines are available in Czech Republic?"
→ Returns Linka bezpečí (116 111), Linka důvěry (116 123), NÚDZ crisis line

"Update helpline data for Germany"
→ Triggers Apify scraper to verify and refresh German helplines
```

## Data coverage

Seed data includes 20+ helplines across US, UK, Czech Republic, Germany, Japan, Australia, Canada, India, Brazil, South Africa, South Korea, and international directories. The Apify update tool can extend coverage to any country.

## Requirements

- OpenClaw with the Apify plugin installed (for the update tool)
- `APIFY_API_KEY` env var or passed as parameter

## Author

Built at the OpenClaw Hack Day (March 25, 2026) by Jan from [Elin.ai](https://elin.ai) — building AI-powered protection for mental health.

## License

MIT
