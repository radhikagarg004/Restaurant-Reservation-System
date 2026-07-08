import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import PrivateRoute from './components/PrivateRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import NewReservation from './pages/NewReservation';
import MyReservations from './pages/MyReservations';
import AdminReservations from './pages/AdminReservations';
import AdminTables from './pages/AdminTables';

function Home() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return user.role === 'admin' ? (
    <Navigate to="/admin/reservations" replace />
  ) : (
    <Navigate to="/reservations/new" replace />
  );
}

export default function App() {
  return (
    <>
      <Navbar />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route
            path="/reservations/new"
            element={
              <PrivateRoute role="customer">
                <NewReservation />
              </PrivateRoute>
            }
          />
          <Route
            path="/reservations/mine"
            element={
              <PrivateRoute role="customer">
                <MyReservations />
              </PrivateRoute>
            }
          />

          <Route
            path="/admin/reservations"
            element={
              <PrivateRoute role="admin">
                <AdminReservations />
              </PrivateRoute>
            }
          />
          <Route
            path="/admin/tables"
            element={
              <PrivateRoute role="admin">
                <AdminTables />
              </PrivateRoute>
            }
          />

          <Route path="*" element={<p className="page-status">Page not found.</p>} />
        </Routes>
      </main>
    </>
  );
}
