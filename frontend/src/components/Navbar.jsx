import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  
  // Enforce light theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'light');
  }, []);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => setMenuOpen(false), [location]);

  const handleLogout = () => { logout(); navigate('/'); };

  const getInitials = (name) => name ? name.slice(0, 2).toUpperCase() : '??';

  return (
    <nav className={`navbar ${scrolled ? 'navbar--scrolled' : ''}`}>
      <div className="container navbar__inner">
        <Link to="/" className="navbar__logo">
          Inkwell
        </Link>

        <div className={`navbar__links ${menuOpen ? 'navbar__links--open' : ''}`}>
          <Link to="/explore" className="navbar__link small-caps">Explore</Link>
          {user ? (
            <>
              <Link to="/create" className="btn btn-primary small-caps" id="nav-write-btn">
                Write
              </Link>
              <button onClick={handleLogout} className="btn btn-secondary small-caps" id="nav-logout-btn">
                Logout
              </button>
              <div className="navbar__avatar avatar small-caps">
                {getInitials(user.username)}
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="navbar__link small-caps" id="nav-login-link">Login</Link>
              <Link to="/register" className="btn btn-primary small-caps" id="nav-register-btn">
                Register
              </Link>
            </>
          )}
          
        </div>

        <button
          className={`navbar__hamburger ${menuOpen ? 'open' : ''}`}
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
          id="nav-hamburger"
        >
          <span /><span /><span />
        </button>
      </div>
    </nav>
  );
}
