import { useState, useEffect } from 'react';
import { adminGetBars, adminScrapeBar } from '../../api';

export default function ScraperTab() {
  const [bars, setBars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scrapeState, setScrapeState] = useState({}); // barId → { status, message }

  useEffect(() => {
    adminGetBars()
      .then(setBars)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleScrape = async (bar) => {
    if (!bar.website_url) return;
    setScrapeState((prev) => ({ ...prev, [bar.id]: { status: 'loading', message: 'Skraper…' } }));
    try {
      const result = await adminScrapeBar(bar.id);
      setScrapeState((prev) => ({
        ...prev,
        [bar.id]: { status: 'success', message: result.message },
      }));
    } catch (err) {
      const msg = err.response?.data?.error || 'Ukjent feil';
      setScrapeState((prev) => ({
        ...prev,
        [bar.id]: { status: 'error', message: msg },
      }));
    }
  };

  return (
    <div>
      <div className="tab-header">
        <h1 className="tab-title">Skraping</h1>
      </div>

      <p style={{ color: 'var(--gray-500)', marginBottom: 24, maxWidth: 600, fontSize: 14 }}>
        Trykk «Skrap nettside» for å automatisk hente kampinformasjon fra en bars nettside.
        Eventuelle funn legges til som <strong>ubekreftede</strong> kampvisninger og må bekreftes manuelt.
      </p>

      {loading ? (
        <p style={{ color: 'var(--gray-400)' }}>Laster barer…</p>
      ) : (
        <div className="admin-table-card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Bar</th>
                  <th>Bydel</th>
                  <th>Nettside</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {bars.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--gray-400)', padding: 32 }}>Ingen barer registrert</td></tr>
                ) : bars.map((bar) => {
                  const state = scrapeState[bar.id];
                  return (
                    <tr key={bar.id}>
                      <td><strong>{bar.name}</strong></td>
                      <td><span className="badge badge-confirmed">{bar.district}</span></td>
                      <td>
                        {bar.website_url
                          ? <a href={bar.website_url} target="_blank" rel="noopener noreferrer">{bar.website_url}</a>
                          : <span style={{ color: 'var(--gray-300)' }}>Ingen URL</span>}
                      </td>
                      <td>
                        {state ? (
                          <span className={state.status === 'success' ? 'success-msg' : state.status === 'error' ? 'error-msg' : ''}
                            style={{ display: 'inline-block', padding: '4px 8px', marginBottom: 0 }}>
                            {state.message}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--gray-300)', fontSize: 13 }}>Ikke skrapet</span>
                        )}
                      </td>
                      <td>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleScrape(bar)}
                          disabled={!bar.website_url || state?.status === 'loading'}
                          title={!bar.website_url ? 'Ingen URL registrert for denne baren' : ''}
                        >
                          {state?.status === 'loading' ? '⏳ Skraper…' : '🤖 Skrap nettside'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
