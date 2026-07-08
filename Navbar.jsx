import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isAdmin = user?.role === 'admin';

  return (
    <nav className={`navbar ${isAdmin ? 'navbar-admin' : ''}`}>
      <div className="navbar-brand">
        <Link to="/">Restaurant Reservations</Link>
        {isAdmin && <span className="admin-badge">ADMIN</span>}
      </div>
      <div className="navbar-links">
        {user && !isAdmin && (
          <>
            <Link to="/reservations/new">New Reservation</Link>
            <Link to="/reservations/mine">My Reservations</Link>
          </>
        )}
        {user && isAdmin && (
          <>
            <Link to="/admin/reservations">All Reservations</Link>
            <Link to="/admin/tables">Manage Tables</Link>
          </>
        )}
        {user ? (
          <>
            <span className="navbar-user">{user.name}</span>
            <button type="button" onClick={handleLogout}>
              Log out
            </button>
          </>
        ) : (
          <>
            <Link to="/login">Log in</Link>
            <Link to="/register">Sign up</Link>
          </>
        )}
      </div>
    </nav>
  );
}
