import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminLogin } from '../api';
import './AdminLoginPage.css';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { token } = await adminLogin({ username, password });
      localStorage.setItem('sf_token', token);
      navigate('/admin');
    } catch (err) {
      setError(err.response?.data?.error || 'Innlogging feilet');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-logo">
        <span>⚽</span>
        <span className="login-logo-text">SeFotball<span style={{ color: 'var(--green)' }}>.no</span></span>
      </div>

      <div className="login-card card">
        <h1 className="login-title">Admin-innlogging</h1>
        <p className="login-sub">Logg inn for å administrere barer og kamper</p>

        <form onSubmit={handleSubmit}>
          {error && <p className="error-msg">{error}</p>}

          <div className="form-group">
            <label>Brukernavn</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              required
            />
          </div>

          <div className="form-group">
            <label>Passord</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>

          <button type="submit" className="btn btn-primary login-btn" disabled={loading}>
            {loading ? 'Logger inn…' : 'Logg inn'}
          </button>
        </form>
      </div>

      <a href="/" className="login-back">← Tilbake til forsiden</a>
    </div>
  );
}
