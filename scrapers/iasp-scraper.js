/**
 * iasp-scraper.js
 *
 * Apify actor configuration for scraping the International Association
 * for Suicide Prevention (IASP) crisis center directory.
 *
 * This module exports the actor config + input schema. It can be run
 * via the Apify plugin or directly via the Apify REST API.
 *
 * IASP directory: https://www.iasp.info/resources/Crisis_Centres/
 */

export const IASP_ACTOR_ID = "apify~web-scraper";

export const IASP_SCRAPER_INPUT = {
  startUrls: [
    { url: "https://www.iasp.info/resources/Crisis_Centres/" },
  ],
  // Use Apify's built-in web scraper with a custom page function
  pageFunction: `async function pageFunction(context) {
    const { $, request, log } = context;
    const helplines = [];

    // IASP organizes by country with h2/h3 headers and dl/dd lists
    // This is a best-effort scraper — IASP's HTML structure may vary
    let currentCountry = null;

    $('h2, h3, h4').each((i, header) => {
      const countryName = $(header).text().trim();
      if (!countryName || countryName.length > 60) return;

      currentCountry = countryName;

      // Look for content after this header until next header
      let el = $(header).next();
      while (el.length && !el.is('h2, h3, h4')) {
        // Look for phone numbers (common patterns)
        const text = el.text();
        const phoneMatch = text.match(
          /(?:tel|phone|call|hotline|helpline)[:\\s]*([+\\d][\\d\\s\\-().]{6,20})/i
        );
        const nameMatch = el.find('strong, b, a').first().text().trim();

        if (phoneMatch || nameMatch) {
          helplines.push({
            country_name: currentCountry,
            name: nameMatch || 'Unknown',
            phone: phoneMatch ? phoneMatch[1].trim() : null,
            website: el.find('a[href^="http"]').first().attr('href') || null,
            source: 'iasp_directory',
            source_url: request.url,
            scraped_at: new Date().toISOString(),
          });
        }

        el = el.next();
      }
    });

    log.info(\`Found \${helplines.length} helplines on IASP page\`);
    return helplines;
  }`,
  proxyConfiguration: { useApifyProxy: true },
  maxRequestsPerCrawl: 5,
};

/**
 * Run the IASP scraper via Apify REST API.
 * Returns the run ID for later result collection.
 */
export async function runIASPScraper(apiKey) {
  const response = await fetch(
    `https://api.apify.com/v2/acts/${IASP_ACTOR_ID}/runs`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(IASP_SCRAPER_INPUT),
    }
  );

  if (!response.ok) {
    throw new Error(`Apify API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  return {
    runId: data.data?.id,
    datasetId: data.data?.defaultDatasetId,
    status: data.data?.status,
  };
}

/**
 * Collect results from a completed Apify run.
 */
export async function collectResults(datasetId, apiKey) {
  const response = await fetch(
    `https://api.apify.com/v2/datasets/${datasetId}/items?format=json`,
    {
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
    }
  );

  if (!response.ok) {
    throw new Error(`Failed to collect results: ${response.status}`);
  }

  return response.json();
}
