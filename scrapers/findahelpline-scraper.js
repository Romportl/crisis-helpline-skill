/**
 * findahelpline-scraper.js
 *
 * Apify actor configuration for scraping findahelpline.com —
 * a comprehensive global directory of mental health helplines.
 *
 * findahelpline.com provides structured data per country,
 * including phone, SMS, chat, hours, and categories.
 */

export const FINDAHELPLINE_ACTOR_ID = "apify~web-scraper";

/**
 * Build the Apify input for scraping a specific country's helplines.
 *
 * @param {string} countryCode - ISO 3166-1 alpha-2 country code (e.g., "US", "CZ")
 *                               or null/undefined for all countries
 */
export function buildInput(countryCode) {
  const startUrls = countryCode
    ? [{ url: `https://findahelpline.com/countries/${countryCode.toLowerCase()}` }]
    : [{ url: "https://findahelpline.com/" }];

  return {
    startUrls,
    pageFunction: `async function pageFunction(context) {
      const { $, request, log, enqueueLinks } = context;
      const helplines = [];

      // If we're on the main page, enqueue country pages
      if (request.url === 'https://findahelpline.com/') {
        await enqueueLinks({
          selector: 'a[href*="/countries/"]',
          label: 'COUNTRY',
        });
        return [];
      }

      // On a country page, extract helpline cards
      const countryName = $('h1').first().text().replace(/helplines?/i, '').trim();

      $('.helpline-card, [data-helpline], .resource-card').each((i, card) => {
        const $card = $(card);
        const name = $card.find('.helpline-name, h2, h3, .name').first().text().trim();
        const phone = $card.find('a[href^="tel:"]').first().attr('href')?.replace('tel:', '');
        const sms = $card.find('[data-sms], .sms-number').first().text().trim() || null;
        const chatUrl = $card.find('a[href*="chat"], a:contains("Chat")').first().attr('href') || null;
        const website = $card.find('a[href^="http"]:not([href*="tel:"])').first().attr('href') || null;
        const hours = $card.find('.hours, .availability, [data-hours]').first().text().trim() || null;
        const categories = [];

        $card.find('.tag, .category, .badge').each((j, tag) => {
          categories.push($(tag).text().trim().toLowerCase());
        });

        if (name) {
          helplines.push({
            country_name: countryName,
            country_code: request.url.split('/countries/')[1]?.toUpperCase() || null,
            name,
            phone: phone || null,
            sms,
            chat_url: chatUrl,
            website,
            hours,
            categories,
            source: 'findahelpline',
            source_url: request.url,
            scraped_at: new Date().toISOString(),
          });
        }
      });

      log.info(\`Found \${helplines.length} helplines for \${countryName}\`);
      return helplines;
    }`,
    proxyConfiguration: { useApifyProxy: true },
    maxRequestsPerCrawl: countryCode ? 3 : 300,
    maxConcurrency: 5,
  };
}

/**
 * Transform raw scraped data into our standard helpline schema.
 */
export function transformToSchema(scrapedItems) {
  return scrapedItems.map((item, i) => ({
    id: `fah-${item.country_code?.toLowerCase() || "xx"}-${i}`,
    country: item.country_code || "XX",
    country_name: item.country_name,
    region: null,
    name: item.name,
    phone: item.phone,
    sms: item.sms,
    chat_url: item.chat_url,
    website: item.website,
    hours: item.hours || "Unknown",
    languages: [], // Would need additional scraping
    categories: item.categories?.length
      ? item.categories
      : ["crisis", "mental_health"],
    populations: ["general"],
    verified_at: item.scraped_at,
    source: "findahelpline",
    notes: null,
  }));
}
