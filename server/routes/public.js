const express = require('express');
const router = express.Router();
const pool = require('../db/pool');

// GET /api/districts
router.get('/districts', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT DISTINCT district FROM bars ORDER BY district ASC'
    );
    res.json(result.rows.map((r) => r.district));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Databasefeil' });
  }
});

// GET /api/matches?date=YYYY-MM-DD&league=
router.get('/matches', async (req, res) => {
  const { date, league } = req.query;
  try {
    let query = 'SELECT * FROM matches WHERE 1=1';
    const params = [];
    if (date) {
      params.push(date);
      query += ` AND match_date = $${params.length}`;
    }
    if (league) {
      params.push(league);
      query += ` AND league = $${params.length}`;
    }
    query += ' ORDER BY match_date ASC, match_time ASC';
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Databasefeil' });
  }
});

// GET /api/bars?matchId=&district=
router.get('/bars', async (req, res) => {
  const { matchId, district } = req.query;
  if (!matchId) return res.status(400).json({ error: 'matchId er påkrevd' });

  try {
    let query = `
      SELECT b.id, b.name, b.address, b.district, b.website_url, bm.confirmed
      FROM bars b
      JOIN bar_matches bm ON bm.bar_id = b.id
      WHERE bm.match_id = $1 AND bm.confirmed = true
    `;
    const params = [matchId];
    if (district) {
      params.push(district);
      query += ` AND b.district = $${params.length}`;
    }
    query += ' ORDER BY b.name ASC';
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Databasefeil' });
  }
});

module.exports = router;
