
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import logo from "../assets/image.png";
import "./Signup.css";

export default function Signup() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    gender: "male",
    role: "patient",
  });

  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const { signup } = useAuth();

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMsg("");

    if (form.password.length < 8) {
      setMsg("Password must contain at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      const result = await signup({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        gender: form.gender,
        role: form.role,
      });

      if (!result.success) {
        setMsg(result.message || "Signup failed. Please try again.");
        return;
      }

      if (form.role === "patient") {
        navigate("/my-appointments", { replace: true });
        return;
      }

      setMsg(
        result.message ||
        "Registration submitted. Your account is waiting for admin approval. You can log in after approval."
      );

    } catch (err) {
      setMsg(err.message || "Unable to create account. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="signup-page">
      <div className="signup-container">

        <img
          src={logo}
          alt="Hospital Logo"
          className="signup-logo"
        />

        <h1 className="signup-title">Create Account</h1>

        <p>
          For demonstration only. Do not enter real medical information.
        </p>

        <form onSubmit={handleSubmit} className="signup-form">

          <input
            name="name"
            type="text"
            placeholder="Full Name"
            value={form.name}
            onChange={handleChange}
            minLength={2}
            autoComplete="name"
            required
          />

          <input
            name="email"
            type="email"
            placeholder="Email Address"
            value={form.email}
            onChange={handleChange}
            autoComplete="email"
            required
          />

          <input
            name="password"
            type="password"
            placeholder="Password (minimum 8 characters)"
            value={form.password}
            onChange={handleChange}
            minLength={8}
            autoComplete="new-password"
            required
          />

          <div className="role-selection">
            <p>Select Account Type</p>

            {["patient", "doctor", "pharmacist"].map((role) => (
              <label key={role}>
                <input
                  type="radio"
                  name="role"
                  value={role}
                  checked={form.role === role}
                  onChange={handleChange}
                />
                {role.charAt(0).toUpperCase() + role.slice(1)}
              </label>
            ))}
          </div>

          <div className="gender-selection">
            <p>Select Gender</p>

            {["male", "female", "other"].map((gender) => (
              <label key={gender}>
                <input
                  type="radio"
                  name="gender"
                  value={gender}
                  checked={form.gender === gender}
                  onChange={handleChange}
                />
                {gender.charAt(0).toUpperCase() + gender.slice(1)}
              </label>
            ))}
          </div>

          {form.role !== "patient" && (
            <p className="approval-notice">
              Your {form.role} account will remain pending until an
              administrator approves your registration.
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="signup-btn"
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>

        </form>

        {msg && (
          <p className="signup-msg" role="alert">
            {msg}
          </p>
        )}

        <p className="back-login-text">
          Already have an account?{" "}
          <Link to="/login">Login</Link>
        </p>

        <button
          type="button"
          className="back-login-btn"
          onClick={() => navigate("/login")}
        >
          Back to Login
        </button>

      </div>
    </div>
  );
}
