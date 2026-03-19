const axios = require('axios');
const cheerio = require('cheerio');

/**
 * Scrapes a bar's website and attempts to find mentions of known matches.
 * Returns an array of match IDs (from the DB) that appear to be mentioned.
 */
async function scrape(url, allMatches) {
  let html;
  try {
    const response = await axios.get(url, {
      timeout: 10000,
      headers: {
        'User-Agent': 'SeFotball-bot/1.0 (+https://sefotball.no)',
      },
    });
    html = response.data;
  } catch (err) {
    throw new Error(`Kunne ikke hente siden: ${err.message}`);
  }

  const $ = cheerio.load(html);
  // Extract all visible text from the page
  const pageText = $('body').text().toLowerCase();

  const foundMatchIds = [];

  for (const match of allMatches) {
    const homeTeam = match.home_team.toLowerCase();
    const awayTeam = match.away_team.toLowerCase();
    const league = match.league.toLowerCase();

    // Check if either team name appears in page text
    const mentionsHome = pageText.includes(homeTeam);
    const mentionsAway = pageText.includes(awayTeam);
    const mentionsLeague = pageText.includes(league);

    // Also check for date mentions (DD.MM.YYYY or YYYY-MM-DD)
    const matchDate = new Date(match.match_date);
    const day = String(matchDate.getDate()).padStart(2, '0');
    const month = String(matchDate.getMonth() + 1).padStart(2, '0');
    const year = matchDate.getFullYear();
    const dateNorwegian = `${day}.${month}.${year}`;
    const dateISO = `${year}-${month}-${day}`;
    const mentionsDate = pageText.includes(dateNorwegian) || pageText.includes(dateISO);

    // Score-based matching: require at least 2 signals
    const score =
      (mentionsHome ? 1 : 0) +
      (mentionsAway ? 1 : 0) +
      (mentionsLeague ? 1 : 0) +
      (mentionsDate ? 1 : 0);

    if (score >= 2) {
      foundMatchIds.push(match.id);
    }
  }

  return foundMatchIds;
}

module.exports = { scrape };
