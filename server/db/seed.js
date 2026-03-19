require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const pool = require('./pool');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

async function seed() {
  const client = await pool.connect();
  try {
    console.log('Running schema...');
    const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    await client.query(schema);

    // Seed bars
    console.log('Seeding bars...');
    const bars = [
      { name: 'Internasjonalen', address: 'Youngs gate 2, 0181 Oslo', district: 'Sentrum', website_url: 'https://internasjonalen.no' },
      { name: 'Crow Bar', address: 'Thorvald Meyers gate 34, 0555 Oslo', district: 'Grünerløkka', website_url: 'https://crowbar.no' },
      { name: 'The Scotsman', address: 'Karl Johans gate 17, 0159 Oslo', district: 'Sentrum', website_url: 'https://thescotsman.no' },
      { name: 'Ryes Pub', address: 'Møllerveien 4, 0182 Oslo', district: 'Grünerløkka', website_url: 'https://ryespub.no' },
      { name: 'Lorry', address: 'Parkveien 12, 0350 Oslo', district: 'Frogner', website_url: 'https://lorry.no' },
    ];

    const barIds = [];
    for (const bar of bars) {
      const res = await client.query(
        `INSERT INTO bars (name, address, district, website_url)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT DO NOTHING
         RETURNING id`,
        [bar.name, bar.address, bar.district, bar.website_url]
      );
      if (res.rows[0]) barIds.push(res.rows[0].id);
    }

    // Seed matches
    console.log('Seeding matches...');
    const today = new Date();
    const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
    const dayAfter = new Date(today); dayAfter.setDate(today.getDate() + 2);

    const fmt = (d) => d.toISOString().split('T')[0];

    const matches = [
      { home_team: 'Arsenal', away_team: 'Liverpool', league: 'Premier League', match_date: fmt(today), match_time: '17:30' },
      { home_team: 'Real Madrid', away_team: 'Manchester City', league: 'Champions League', match_date: fmt(tomorrow), match_time: '21:00' },
      { home_team: 'Vålerenga', away_team: 'Rosenborg', league: 'Eliteserien', match_date: fmt(dayAfter), match_time: '18:00' },
    ];

    const matchIds = [];
    for (const match of matches) {
      const res = await client.query(
        `INSERT INTO matches (home_team, away_team, league, match_date, match_time)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT DO NOTHING
         RETURNING id`,
        [match.home_team, match.away_team, match.league, match.match_date, match.match_time]
      );
      if (res.rows[0]) matchIds.push(res.rows[0].id);
    }

    // Seed bar_matches
    if (barIds.length > 0 && matchIds.length > 0) {
      console.log('Seeding bar_matches...');
      const links = [
        [barIds[0], matchIds[0], true],
        [barIds[0], matchIds[1], true],
        [barIds[1], matchIds[0], true],
        [barIds[2], matchIds[2], true],
        [barIds[3], matchIds[1], false],
      ];
      for (const [bar_id, match_id, confirmed] of links) {
        await client.query(
          `INSERT INTO bar_matches (bar_id, match_id, confirmed)
           VALUES ($1, $2, $3)
           ON CONFLICT DO NOTHING`,
          [bar_id, match_id, confirmed]
        );
      }
    }

    // Seed admin user
    console.log('Seeding admin user...');
    const passwordHash = await bcrypt.hash(process.env.ADMIN_SEED_PASSWORD || 'admin123', 10);
    await client.query(
      `INSERT INTO admins (username, password_hash)
       VALUES ($1, $2)
       ON CONFLICT (username) DO NOTHING`,
      ['admin', passwordHash]
    );

    console.log('Seed complete!');
    console.log(`Admin login: admin / ${process.env.ADMIN_SEED_PASSWORD || 'admin123'}`);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
