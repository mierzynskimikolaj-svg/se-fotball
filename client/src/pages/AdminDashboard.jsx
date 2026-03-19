import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BarsTab from '../components/admin/BarsTab';
import MatchesTab from '../components/admin/MatchesTab';
import BarMatchesTab from '../components/admin/BarMatchesTab';
import ScraperTab from '../components/admin/ScraperTab';
import './AdminDashboard.css';

const TABS = [
  { id: 'bars', label: '🍺 Barer' },
  { id: 'matches', label: '⚽ Kamper' },
  { id: 'bar-matches', label: '🔗 Kampvisninger' },
  { id: 'scraper', label: '🤖 Skraping' },
];

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('bars');
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('sf_token');
    navigate('/admin/logg-inn');
  };

  return (
    <div className="admin-layout">
      {/* Sidebar */}
      <aside className="admin-sidebar">
        <div className="sidebar-logo">
          <span>⚽</span>
          <span>SeFotball<span style={{ color: 'var(--green)' }}>.no</span></span>
        </div>

        <nav className="sidebar-nav">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              className={`sidebar-link ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <a href="/" className="sidebar-home-link">← Forside</a>
          <button className="btn btn-secondary btn-sm" onClick={handleLogout}>
            Logg ut
          </button>
        </div>
      </aside>

      {/* Content */}
      <main className="admin-content">
        {activeTab === 'bars' && <BarsTab />}
        {activeTab === 'matches' && <MatchesTab />}
        {activeTab === 'bar-matches' && <BarMatchesTab />}
        {activeTab === 'scraper' && <ScraperTab />}
      </main>
    </div>
  );
}
