import { Link } from 'react-router-dom';
import './Header.css';

export default function Header() {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link to="/" className="logo">
          <span className="logo-icon">⚽</span>
          <span className="logo-text">SeFotball<span className="logo-domain">.no</span></span>
        </Link>
        <nav className="header-nav">
          <Link to="/" className="nav-link">Finn kamp</Link>
          <Link to="/admin/logg-inn" className="nav-link nav-admin">Admin</Link>
        </nav>
      </div>
    </header>
  );
}
