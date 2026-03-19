import { useState, useEffect } from 'react';
import { adminGetMatches, adminCreateMatch, adminUpdateMatch, adminDeleteMatch } from '../../api';

const LEAGUES = ['Premier League', 'Champions League', 'Eliteserien'];
const EMPTY_FORM = { home_team: '', away_team: '', league: '', match_date: '', match_time: '' };

function leagueBadgeClass(league) {
  if (league === 'Premier League') return 'badge badge-pl';
  if (league === 'Champions League') return 'badge badge-cl';
  return 'badge badge-el';
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('nb-NO', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export default function MatchesTab() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editMatch, setEditMatch] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    adminGetMatches().then(setMatches).catch(() => setError('Kunne ikke hente kamper')).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const openAdd = () => { setEditMatch(null); setForm(EMPTY_FORM); setError(''); setShowModal(true); };
  const openEdit = (m) => {
    setEditMatch(m);
    setForm({
      home_team: m.home_team,
      away_team: m.away_team,
      league: m.league,
      match_date: m.match_date?.split('T')[0] ?? '',
      match_time: m.match_time?.slice(0, 5) ?? '',
    });
    setError('');
    setShowModal(true);
  };
  const closeModal = () => setShowModal(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editMatch) {
        await adminUpdateMatch(editMatch.id, form);
      } else {
        await adminCreateMatch(form);
      }
      load();
      closeModal();
    } catch (err) {
      setError(err.response?.data?.error || 'Lagring feilet');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, label) => {
    if (!window.confirm(`Slett kampen "${label}"? Dette kan ikke angres.`)) return;
    try {
      await adminDeleteMatch(id);
      load();
    } catch {
      alert('Sletting feilet');
    }
  };

  return (
    <div>
      <div className="tab-header">
        <h1 className="tab-title">Kamper</h1>
        <button className="btn btn-primary" onClick={openAdd}>+ Legg til kamp</button>
      </div>

      {loading ? (
        <p style={{ color: 'var(--gray-400)' }}>Laster…</p>
      ) : (
        <div className="admin-table-card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Hjemmelag</th>
                  <th>Bortelag</th>
                  <th>Liga</th>
                  <th>Dato</th>
                  <th>Tid</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {matches.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--gray-400)', padding: 32 }}>Ingen kamper registrert</td></tr>
                ) : matches.map((m) => (
                  <tr key={m.id}>
                    <td><strong>{m.home_team}</strong></td>
                    <td>{m.away_team}</td>
                    <td><span className={leagueBadgeClass(m.league)}>{m.league}</span></td>
                    <td style={{ color: 'var(--gray-500)' }}>{formatDate(m.match_date)}</td>
                    <td style={{ color: 'var(--gray-500)' }}>{m.match_time?.slice(0, 5)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => openEdit(m)}>Rediger</button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(m.id, `${m.home_team} vs ${m.away_team}`)}>Slett</button>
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
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{editMatch ? 'Rediger kamp' : 'Legg til ny kamp'}</h2>
            {error && <p className="error-msg">{error}</p>}
            <form onSubmit={handleSave}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
                <div className="form-group">
                  <label>Hjemmelag *</label>
                  <input required value={form.home_team} onChange={(e) => setForm({ ...form, home_team: e.target.value })} placeholder="Arsenal" />
                </div>
                <div className="form-group">
                  <label>Bortelag *</label>
                  <input required value={form.away_team} onChange={(e) => setForm({ ...form, away_team: e.target.value })} placeholder="Liverpool" />
                </div>
              </div>
              <div className="form-group">
                <label>Liga *</label>
                <select required value={form.league} onChange={(e) => setForm({ ...form, league: e.target.value })}>
                  <option value="">Velg liga…</option>
                  {LEAGUES.map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
                <div className="form-group">
                  <label>Dato *</label>
                  <input required type="date" value={form.match_date} onChange={(e) => setForm({ ...form, match_date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Avspark *</label>
                  <input required type="time" value={form.match_time} onChange={(e) => setForm({ ...form, match_time: e.target.value })} />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>Avbryt</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Lagrer…' : 'Lagre'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
