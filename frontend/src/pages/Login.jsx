import { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import "./Login.css";
import logo from "../assets/image.png";

export default function Login() {
  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const getDashboard = (role) => {
    switch (role) {
      case "admin":
        return "/admin";
      case "doctor":
        return "/doctor/appointments";
      case "patient":
        return "/my-appointments";
      case "pharmacist":
        return "/search-medicine";
      default:
        return "/doctors";
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMsg("");
    setLoading(true);

    try {
      const result = await login(
        form.email.trim().toLowerCase(),
        form.password
      );

      if (!result.success) {
        setMsg(result.message || "Invalid email or password.");
        return;
      }

      const user = result.user;

      // Restore requested page when appropriate.
      const requestedPath = location.state?.from?.pathname;

      if (requestedPath && requestedPath !== "/login") {
        navigate(requestedPath, { replace: true });
      } else {
        navigate(getDashboard(user.role), { replace: true });
      }
    } catch (error) {
      setMsg("Unable to login. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-container">
        <img src={logo} alt="Hospital Logo" className="login-logo" />

        <h1 className="login-title">Demo Login</h1>

        <p>
          For demonstration only. Do not enter real medical information.
        </p>

        <form onSubmit={handleSubmit} className="login-form">
          <input
            name="email"
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={handleChange}
            autoComplete="username"
            required
          />

          <input
            name="password"
            type="password"
            placeholder="Password"
            value={form.password}
            onChange={handleChange}
            autoComplete="current-password"
            required
          />

          <button type="submit" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <div className="login-links">
          <Link to="/forgot-password" className="forgot-password">
            Forgot Password?
          </Link>

          <p className="create-account">
            Don't have an account?{" "}
            <Link to="/signup" className="create-account-link">
              Create Account
            </Link>
          </p>
        </div>

        {msg && (
          <p className="login-error" role="alert">
            {msg}
          </p>
        )}
      </div>
    </div>
  );
}