
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function PrivateRoute({ children, allowedRoles = [] }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <p>Loading...</p>;
  }

  // Require login
  if (!user) {
    return (
      <Navigate
        to="/login"
        state={{ from: location }}
        replace
      />
    );
  }

  // Redirect users who do not have permission
  if (
    allowedRoles.length > 0 &&
    !allowedRoles.includes(user.role)
  ) {
    const roleHome = {
      admin: "/admin",
      doctor: "/doctor/appointments",
      patient: "/my-appointments",
      pharmacist: "/search-medicine",
    };

    return (
      <Navigate
        to={roleHome[user.role] || "/login"}
        replace
      />
    );
  }

  return children;
}
