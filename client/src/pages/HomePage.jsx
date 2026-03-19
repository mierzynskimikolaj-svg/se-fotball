import { useState, useEffect } from 'react';
import Header from '../components/Header';
import { getDistricts, getMatches, getBarsForMatch } from '../api';
import './HomePage.css';

const LEAGUES = ['Premier League', 'Champions League', 'Eliteserien'];

function leagueBadgeClass(league) {
  if (league === 'Premier League') return 'badge badge-pl';
  if (league === 'Champions League') return 'badge badge-cl';
  return 'badge badge-el';
}

function leagueEmoji(league) {
  if (league === 'Premier League') return '🏴󠁧󠁢󠁥󠁮󠁧󠁿';
  if (league === 'Champions League') return '⭐';
  return '🇳🇴';
}

function formatMatchTime(timeStr) {
  return timeStr ? timeStr.slice(0, 5) : '';
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('nb-NO', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

export default function HomePage() {
  const today = new Date().toISOString().split('T')[0];

  const [districts, setDistricts] = useState([]);
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [selectedDate, setSelectedDate] = useState(today);
  const [matches, setMatches] = useState([]);
  const [selectedMatch, setSelectedMatch] = useState('');
  const [bars, setBars] = useState([]);
  const [loadingMatches, setLoadingMatches] = useState(false);
  const [loadingBars, setLoadingBars] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getDistricts().then(setDistricts).catch(console.error);
  }, []);

  useEffect(() => {
    if (!selectedDate) return;
    setLoadingMatches(true);
    setSelectedMatch('');
    setBars([]);
    setSearched(false);
    getMatches({ date: selectedDate })
      .then(setMatches)
      .catch(() => setError('Kunne ikke hente kamper'))
      .finally(() => setLoadingMatches(false));
  }, [selectedDate]);

  const handleSearch = async () => {
    if (!selectedMatch) return;
    setLoadingBars(true);
    setError('');
    try {
      const params = { matchId: selectedMatch };
      if (selectedDistrict) params.district = selectedDistrict;
      const result = await getBarsForMatch(params);
      setBars(result);
      setSearched(true);
    } catch {
      setError('Kunne ikke hente barer');
    } finally {
      setLoadingBars(false);
    }
  };

  const selectedMatchObj = matches.find((m) => String(m.id) === String(selectedMatch));

  return (
    <div className="home-page">
      <Header />

      <section className="hero">
        <div className="container">
          <h1 className="hero-title">Hvor kan du se kampen?</h1>
          <p className="hero-sub">Finn barer i Oslo som viser din favorittmatch</p>
        </div>
      </section>

      <main className="container home-main">
        <div className="search-card card">
          <div className="search-steps">
            {/* Step 1 — District */}
            <div className="step">
              <div className="step-number">1</div>
              <div className="step-content">
                <label className="step-label">Velg bydel i Oslo</label>
                <select
                  value={selectedDistrict}
                  onChange={(e) => setSelectedDistrict(e.target.value)}
                  className="step-select"
                >
                  <option value="">Alle bydeler</option>
                  {districts.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Step 2 — Date */}
            <div className="step">
              <div className="step-number">2</div>
              <div className="step-content">
                <label className="step-label">Velg dato</label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="step-select"
                />
              </div>
            </div>

            {/* Step 3 — Match */}
            <div className="step">
              <div className="step-number">3</div>
              <div className="step-content">
                <label className="step-label">Velg kamp</label>
                {loadingMatches ? (
                  <p className="loading-text">Laster kamper…</p>
                ) : matches.length === 0 ? (
                  <p className="no-matches-text">Ingen kamper funnet på valgt dato</p>
                ) : (
                  <select
                    value={selectedMatch}
                    onChange={(e) => { setSelectedMatch(e.target.value); setSearched(false); setBars([]); }}
                    className="step-select"
                  >
                    <option value="">Velg en kamp…</option>
                    {LEAGUES.map((league) => {
                      const leagueMatches = matches.filter((m) => m.league === league);
                      if (!leagueMatches.length) return null;
                      return (
                        <optgroup key={league} label={`${leagueEmoji(league)} ${league}`}>
                          {leagueMatches.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.home_team} vs {m.away_team} — {formatMatchTime(m.match_time)}
                            </option>
                          ))}
                        </optgroup>
                      );
                    })}
                  </select>
                )}
              </div>
            </div>
          </div>

          {error && <p className="error-msg">{error}</p>}

          <button
            className="btn btn-primary search-btn"
            onClick={handleSearch}
            disabled={!selectedMatch || loadingBars}
          >
            {loadingBars ? 'Søker…' : '🔍 Finn barer'}
          </button>
        </div>

        {/* Results */}
        {searched && (
          <div className="results-section">
            {selectedMatchObj && (
              <div className="results-header">
                <span className={leagueBadgeClass(selectedMatchObj.league)}>
                  {leagueEmoji(selectedMatchObj.league)} {selectedMatchObj.league}
                </span>
                <h2 className="results-match-title">
                  {selectedMatchObj.home_team} vs {selectedMatchObj.away_team}
                </h2>
                <p className="results-meta">
                  {formatDate(selectedMatchObj.match_date)} · kl. {formatMatchTime(selectedMatchObj.match_time)}
                  {selectedDistrict && ` · ${selectedDistrict}`}
                </p>
              </div>
            )}

            {bars.length === 0 ? (
              <div className="no-results card">
                <p className="no-results-icon">😕</p>
                <p className="no-results-text">Ingen barer funnet som viser denne kampen{selectedDistrict ? ` i ${selectedDistrict}` : ''}.</p>
                <p className="no-results-hint">Prøv å velge en annen bydel, eller sjekk en annen dato.</p>
              </div>
            ) : (
              <div className="bars-grid">
                {bars.map((bar) => (
                  <div key={bar.id} className="bar-card card">
                    <div className="bar-card-top">
                      <h3 className="bar-name">{bar.name}</h3>
                      <span className="bar-district">{bar.district}</span>
                    </div>
                    <p className="bar-address">📍 {bar.address}</p>
                    {bar.website_url && (
                      <a
                        href={bar.website_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary btn-sm bar-link"
                      >
                        Besøk nettside ↗
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="site-footer">
        <div className="container">
          <p>© {new Date().getFullYear()} SeFotball.no – Finn barer med fotball i Oslo</p>
        </div>
      </footer>
    </div>
  );
}
