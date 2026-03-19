import { useState, useEffect } from 'react';
import { adminGetBars, adminCreateBar, adminUpdateBar, adminDeleteBar } from '../../api';

const DISTRICTS = [
  'Sentrum', 'Grünerløkka', 'Frogner', 'Majorstuen', 'St. Hanshaugen',
  'Sagene', 'Gamle Oslo', 'Søndre Nordstrand', 'Nordstrand', 'Østensjø',
  'Alna', 'Stovner', 'Grorud', 'Bjerke', 'Nordre Aker', 'Ullern', 'Vestre Aker',
];

const EMPTY_FORM = { name: '', address: '', district: '', website_url: '' };

export default function BarsTab() {
  const [bars, setBars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editBar, setEditBar] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    adminGetBars().then(setBars).catch(() => setError('Kunne ikke hente barer')).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const openAdd = () => { setEditBar(null); setForm(EMPTY_FORM); setError(''); setShowModal(true); };
  const openEdit = (bar) => { setEditBar(bar); setForm({ name: bar.name, address: bar.address, district: bar.district, website_url: bar.website_url || '' }); setError(''); setShowModal(true); };
  const closeModal = () => setShowModal(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editBar) {
        await adminUpdateBar(editBar.id, form);
      } else {
        await adminCreateBar(form);
      }
      load();
      closeModal();
    } catch (err) {
      setError(err.response?.data?.error || 'Lagring feilet');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Slett "${name}"? Dette kan ikke angres.`)) return;
    try {
      await adminDeleteBar(id);
      load();
    } catch {
      alert('Sletting feilet');
    }
  };

  return (
    <div>
      <div className="tab-header">
        <h1 className="tab-title">Barer</h1>
        <button className="btn btn-primary" onClick={openAdd}>+ Legg til bar</button>
      </div>

      {loading ? (
        <p style={{ color: 'var(--gray-400)' }}>Laster…</p>
      ) : (
        <div className="admin-table-card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Navn</th>
                  <th>Adresse</th>
                  <th>Bydel</th>
                  <th>Nettside</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {bars.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--gray-400)', padding: 32 }}>Ingen barer registrert</td></tr>
                ) : bars.map((bar) => (
                  <tr key={bar.id}>
                    <td><strong>{bar.name}</strong></td>
                    <td style={{ color: 'var(--gray-500)' }}>{bar.address}</td>
                    <td><span className="badge badge-confirmed">{bar.district}</span></td>
                    <td>
                      {bar.website_url
                        ? <a href={bar.website_url} target="_blank" rel="noopener noreferrer">Åpne ↗</a>
                        : <span style={{ color: 'var(--gray-300)' }}>—</span>}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => openEdit(bar)}>Rediger</button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(bar.id, bar.name)}>Slett</button>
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
            <h2>{editBar ? 'Rediger bar' : 'Legg til ny bar'}</h2>
            {error && <p className="error-msg">{error}</p>}
            <form onSubmit={handleSave}>
              <div className="form-group">
                <label>Navn *</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="The Scotsman" />
              </div>
              <div className="form-group">
                <label>Adresse *</label>
                <input required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Karl Johans gate 17, 0159 Oslo" />
              </div>
              <div className="form-group">
                <label>Bydel *</label>
                <select required value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })}>
                  <option value="">Velg bydel…</option>
                  {DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Nettside-URL</label>
                <input type="url" value={form.website_url} onChange={(e) => setForm({ ...form, website_url: e.target.value })} placeholder="https://example.no" />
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
