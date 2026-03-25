/**
 * verify.js — Verify that helpline data is still current
 *
 * Checks:
 * - Website URLs return 200
 * - Chat URLs are reachable
 * - Phone number format is valid
 * - Data freshness (verified_at age)
 */

const STALE_DAYS = 30;

/**
 * Check if a URL is reachable (returns 2xx or 3xx).
 */
async function checkUrl(url, timeoutMs = 5000) {
  if (!url) return { reachable: null, reason: "no_url" };
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const res = await fetch(url, {
      method: "HEAD",
      signal: controller.signal,
      redirect: "follow",
    });
    clearTimeout(timer);
    return { reachable: res.ok, status: res.status };
  } catch (err) {
    return { reachable: false, reason: err.message };
  }
}

/**
 * Validate phone number format (basic check).
 */
function validatePhone(phone) {
  if (!phone) return { valid: null, reason: "no_phone" };
  // Accept: digits, spaces, dashes, parens, plus, and short codes (3-5 digits)
  const cleaned = phone.replace(/[\s\-().]/g, "");
  if (/^\+?\d{3,15}$/.test(cleaned)) {
    return { valid: true };
  }
  // Short codes like "988", "116 123"
  if (/^\d{3,6}$/.test(cleaned)) {
    return { valid: true, note: "short_code" };
  }
  return { valid: false, reason: "invalid_format" };
}

/**
 * Check data freshness.
 */
function checkFreshness(verifiedAt) {
  if (!verifiedAt) return { fresh: false, reason: "never_verified" };
  const age = Date.now() - new Date(verifiedAt).getTime();
  const days = age / (1000 * 60 * 60 * 24);
  return {
    fresh: days < STALE_DAYS,
    days_old: Math.round(days),
    stale_threshold: STALE_DAYS,
  };
}

/**
 * Verify a single helpline entry.
 * Returns a report object.
 */
export async function verifyHelpline(helpline) {
  const [websiteCheck, chatCheck] = await Promise.all([
    checkUrl(helpline.website),
    checkUrl(helpline.chat_url),
  ]);

  return {
    id: helpline.id,
    name: helpline.name,
    country: helpline.country,
    phone: validatePhone(helpline.phone),
    website: websiteCheck,
    chat_url: chatCheck,
    freshness: checkFreshness(helpline.verified_at),
  };
}

/**
 * Verify all helplines (or a filtered subset).
 * Returns an array of verification reports.
 */
export async function verifyAll(helplines, { concurrency = 5 } = {}) {
  const results = [];

  // Process in batches to avoid overwhelming targets
  for (let i = 0; i < helplines.length; i += concurrency) {
    const batch = helplines.slice(i, i + concurrency);
    const batchResults = await Promise.all(batch.map(verifyHelpline));
    results.push(...batchResults);
  }

  // Summary
  const issues = results.filter(
    (r) =>
      r.phone.valid === false ||
      r.website.reachable === false ||
      r.chat_url.reachable === false ||
      !r.freshness.fresh
  );

  return {
    total: results.length,
    issues_count: issues.length,
    results,
    issues,
  };
}
