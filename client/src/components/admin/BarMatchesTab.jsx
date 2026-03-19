import { useState, useEffect } from 'react';
import {
  adminGetBarMatches,
  adminGetBars,
  adminGetMatches,
  adminCreateBarMatch,
  adminConfirmBarMatch,
  adminDeleteBarMatch,
} from '../../api';

function leagueBadgeClass(league) {
  if (league === 'Premier League') return 'badge badge-pl';
  if (league === 'Champions League') return 'badge badge-cl';
  return 'badge badge-el';
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('nb-NO', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export default function BarMatchesTab() {
  const [barMatches, setBarMatches] = useState([]);
  const [bars, setBars] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ bar_id: '', match_id: '', confirmed: true });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState('all'); // 'all' | 'confirmed' | 'unconfirmed'

  const load = () => {
    setLoading(true);
    Promise.all([adminGetBarMatches(), adminGetBars(), adminGetMatches()])
      .then(([bm, b, m]) => { setBarMatches(bm); setBars(b); setMatches(m); })
      .catch(() => setError('Lasting feilet'))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await adminCreateBarMatch(form);
      load();
      setShowModal(false);
    } catch (err) {
      setError(err.response?.data?.error || 'Lagring feilet');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirm = async (id) => {
    try {
      await adminConfirmBarMatch(id);
      load();
    } catch {
      alert('Bekreftelse feilet');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Slett denne koblingen?')) return;
    try {
      await adminDeleteBarMatch(id);
      load();
    } catch {
      alert('Sletting feilet');
    }
  };

  const filtered = barMatches.filter((bm) => {
    if (filter === 'confirmed') return bm.confirmed;
    if (filter === 'unconfirmed') return !bm.confirmed;
    return true;
  });

  return (
    <div>
      <div className="tab-header">
        <h1 className="tab-title">Kampvisninger</h1>
        <button className="btn btn-primary" onClick={() => { setForm({ bar_id: '', match_id: '', confirmed: true }); setError(''); setShowModal(true); }}>
          + Koble bar til kamp
        </button>
      </div>

      {/* Filter buttons */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {[['all', 'Alle'], ['confirmed', 'Bekreftet'], ['unconfirmed', 'Ubekreftet']].map(([val, label]) => (
          <button
            key={val}
            className={`btn btn-sm ${filter === val ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilter(val)}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <p style={{ color: 'var(--gray-400)' }}>Laster…</p>
      ) : (
        <div className="admin-table-card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Bar</th>
                  <th>Bydel</th>
                  <th>Kamp</th>
                  <th>Liga</th>
                  <th>Dato · Tid</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--gray-400)', padding: 32 }}>Ingen koblinger funnet</td></tr>
                ) : filtered.map((bm) => (
                  <tr key={bm.id}>
                    <td><strong>{bm.bar_name}</strong></td>
                    <td><span className="badge badge-confirmed">{bm.district}</span></td>
                    <td>{bm.home_team} vs {bm.away_team}</td>
                    <td><span className={leagueBadgeClass(bm.league)}>{bm.league}</span></td>
                    <td style={{ color: 'var(--gray-500)', whiteSpace: 'nowrap' }}>
                      {formatDate(bm.match_date)} · {bm.match_time?.slice(0, 5)}
                    </td>
                    <td>
                      <span className={bm.confirmed ? 'badge badge-confirmed' : 'badge badge-unconfirmed'}>
                        {bm.confirmed ? 'Bekreftet' : 'Ubekreftet'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        {!bm.confirmed && (
                          <button className="btn btn-primary btn-sm" onClick={() => handleConfirm(bm.id)}>✓ Bekreft</button>
                        )}
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(bm.id)}>Slett</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Koble bar til kamp</h2>
            {error && <p className="error-msg">{error}</p>}
            <form onSubmit={handleSave}>
              <div className="form-group">
                <label>Bar *</label>
                <select required value={form.bar_id} onChange={(e) => setForm({ ...form, bar_id: e.target.value })}>
                  <option value="">Velg bar…</option>
                  {bars.map((b) => <option key={b.id} value={b.id}>{b.name} ({b.district})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Kamp *</label>
                <select required value={form.match_id} onChange={(e) => setForm({ ...form, match_id: e.target.value })}>
                  <option value="">Velg kamp…</option>
                  {matches.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.home_team} vs {m.away_team} – {formatDate(m.match_date)} {m.match_time?.slice(0, 5)} ({m.league})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Status</label>
                <select value={form.confirmed} onChange={(e) => setForm({ ...form, confirmed: e.target.value === 'true' })}>
                  <option value="true">Bekreftet</option>
                  <option value="false">Ubekreftet</option>
                </select>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Avbryt</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Lagrer…' : 'Lagre'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
