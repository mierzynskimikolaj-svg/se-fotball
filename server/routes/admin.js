const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');
const auth = require('../middleware/auth');
const scraper = require('../scrapers/barScraper');

// POST /api/admin/login
router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Brukernavn og passord er påkrevd' });
  }
  try {
    const result = await pool.query('SELECT * FROM admins WHERE username = $1', [username]);
    const admin = result.rows[0];
    if (!admin) return res.status(401).json({ error: 'Ugyldig brukernavn eller passord' });

    const valid = await bcrypt.compare(password, admin.password_hash);
    if (!valid) return res.status(401).json({ error: 'Ugyldig brukernavn eller passord' });

    const token = jwt.sign({ id: admin.id, username: admin.username }, process.env.JWT_SECRET, {
      expiresIn: '24h',
    });
    res.json({ token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Serverfeil' });
  }
});

// ─── BARS ────────────────────────────────────────────────────────────────────

router.get('/bars', auth, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM bars ORDER BY name ASC');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Databasefeil' });
  }
});

router.post('/bars', auth, async (req, res) => {
  const { name, address, district, website_url } = req.body;
  if (!name || !address || !district) {
    return res.status(400).json({ error: 'name, address og district er påkrevd' });
  }
  try {
    const result = await pool.query(
      'INSERT INTO bars (name, address, district, website_url) VALUES ($1,$2,$3,$4) RETURNING *',
      [name, address, district, website_url || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Databasefeil' });
  }
});

router.put('/bars/:id', auth, async (req, res) => {
  const { id } = req.params;
  const { name, address, district, website_url } = req.body;
  try {
    const result = await pool.query(
      `UPDATE bars SET name=$1, address=$2, district=$3, website_url=$4 WHERE id=$5 RETURNING *`,
      [name, address, district, website_url || null, id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Bar ikke funnet' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Databasefeil' });
  }
});

router.delete('/bars/:id', auth, async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM bars WHERE id = $1', [id]);
    res.json({ message: 'Bar slettet' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Databasefeil' });
  }
});

// ─── MATCHES ─────────────────────────────────────────────────────────────────

router.get('/matches', auth, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM matches ORDER BY match_date ASC, match_time ASC');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Databasefeil' });
  }
});

router.post('/matches', auth, async (req, res) => {
  const { home_team, away_team, league, match_date, match_time } = req.body;
  if (!home_team || !away_team || !league || !match_date || !match_time) {
    return res.status(400).json({ error: 'Alle felt er påkrevd' });
  }
  const validLeagues = ['Premier League', 'Champions League', 'Eliteserien'];
  if (!validLeagues.includes(league)) {
    return res.status(400).json({ error: 'Ugyldig liga' });
  }
  try {
    const result = await pool.query(
      `INSERT INTO matches (home_team, away_team, league, match_date, match_time)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [home_team, away_team, league, match_date, match_time]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Databasefeil' });
  }
});

router.put('/matches/:id', auth, async (req, res) => {
  const { id } = req.params;
  const { home_team, away_team, league, match_date, match_time } = req.body;
  try {
    const result = await pool.query(
      `UPDATE matches SET home_team=$1, away_team=$2, league=$3, match_date=$4, match_time=$5
       WHERE id=$6 RETURNING *`,
      [home_team, away_team, league, match_date, match_time, id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Kamp ikke funnet' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Databasefeil' });
  }
});

router.delete('/matches/:id', auth, async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM matches WHERE id = $1', [id]);
    res.json({ message: 'Kamp slettet' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Databasefeil' });
  }
});

// ─── BAR_MATCHES ─────────────────────────────────────────────────────────────

router.get('/bar-matches', auth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT bm.id, bm.confirmed, bm.created_at,
             b.name AS bar_name, b.district,
             m.home_team, m.away_team, m.league, m.match_date, m.match_time
      FROM bar_matches bm
      JOIN bars b ON b.id = bm.bar_id
      JOIN matches m ON m.id = bm.match_id
      ORDER BY m.match_date ASC, m.match_time ASC, b.name ASC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Databasefeil' });
  }
});

router.post('/bar-matches', auth, async (req, res) => {
  const { bar_id, match_id, confirmed } = req.body;
  if (!bar_id || !match_id) {
    return res.status(400).json({ error: 'bar_id og match_id er påkrevd' });
  }
  try {
    const result = await pool.query(
      `INSERT INTO bar_matches (bar_id, match_id, confirmed)
       VALUES ($1,$2,$3)
       ON CONFLICT (bar_id, match_id) DO UPDATE SET confirmed = EXCLUDED.confirmed
       RETURNING *`,
      [bar_id, match_id, confirmed !== undefined ? confirmed : true]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Databasefeil' });
  }
});

router.patch('/bar-matches/:id/confirm', auth, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      'UPDATE bar_matches SET confirmed = true WHERE id = $1 RETURNING *',
      [id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Kobling ikke funnet' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Databasefeil' });
  }
});

router.delete('/bar-matches/:id', auth, async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM bar_matches WHERE id = $1', [id]);
    res.json({ message: 'Kobling slettet' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Databasefeil' });
  }
});

// ─── SCRAPER ─────────────────────────────────────────────────────────────────

router.post('/scrape/:barId', auth, async (req, res) => {
  const { barId } = req.params;
  try {
    const barResult = await pool.query('SELECT * FROM bars WHERE id = $1', [barId]);
    const bar = barResult.rows[0];
    if (!bar) return res.status(404).json({ error: 'Bar ikke funnet' });
    if (!bar.website_url) {
      return res.status(400).json({ error: 'Denne baren har ingen nettside-URL' });
    }

    const matchesResult = await pool.query('SELECT * FROM matches');
    const allMatches = matchesResult.rows;

    const found = await scraper.scrape(bar.website_url, allMatches);

    if (found.length === 0) {
      return res.json({ message: 'Ingen kamper funnet på nettsiden', inserted: 0 });
    }

    let inserted = 0;
    for (const matchId of found) {
      await pool.query(
        `INSERT INTO bar_matches (bar_id, match_id, confirmed)
         VALUES ($1, $2, false)
         ON CONFLICT (bar_id, match_id) DO NOTHING`,
        [bar.id, matchId]
      );
      inserted++;
    }

    res.json({ message: `Skraping fullført. ${inserted} kamp(er) lagt til som ubekreftet.`, inserted });
  } catch (err) {
    console.error('Scrape error:', err.message);
    res.status(500).json({ error: `Skraping feilet: ${err.message}` });
  }
});

module.exports = router;
