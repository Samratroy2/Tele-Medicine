
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import "./Navbar.css";

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const hiddenPaths = [
    "/login",
    "/signup",
    "/forgot-password",
    "/reset-password",
  ];

  if (hiddenPaths.some((path) => location.pathname.startsWith(path))) {
    return null;
  }

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">
        Telemedicine
      </Link>

      <div className="navbar-links">
        <Link to="/doctors">Doctors</Link>
        <Link to="/patients">Patients</Link>
        <Link to="/pharmacists">Pharmacists</Link>
        <Link to="/search-medicine">🔍 Search Medicine</Link>

        {user?.role === "patient" && (
          <Link to="/my-appointments">My Appointments</Link>
        )}

        {user?.role === "doctor" && (
          <Link to="/doctor/appointments">Appointment Requests</Link>
        )}

        {user && (
          <>
            <Link to="/profile">{user.name}</Link>

            {user.role === "admin" && (
              <Link to="/admin">Admin Panel</Link>
            )}

            <button onClick={handleLogout} className="logout-btn">
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
}
