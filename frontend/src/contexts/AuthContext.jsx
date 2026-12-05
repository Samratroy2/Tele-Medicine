
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import axios from "axios";
import API_URL from "../config";

const AuthContext = createContext();

// Automatically include HttpOnly cookies in API requests.
axios.defaults.withCredentials = true;

// Remove old authentication data saved by the previous version.
const clearLegacyStorage = () => {
  localStorage.removeItem("user");
  localStorage.removeItem("token");

  delete axios.defaults.headers.common["Authorization"];
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // COMMON ERROR MESSAGE HANDLER
  const getErrorMessage = (
    err,
    fallback = "Something went wrong"
  ) => {
    return (
      err?.response?.data?.message ||
      err?.message ||
      fallback
    );
  };

  // FETCH CURRENT USER USING HTTPONLY COOKIE
  const fetchCurrentUser = async () => {
    try {
      const res = await axios.get(
        `${API_URL}/api/users/me`
      );

      const userData = res.data?.user || res.data;

      if (!userData) {
        setUser(null);
        return null;
      }

      setUser(userData);
      return userData;
    } catch (err) {
      setUser(null);

      console.error(
        "Fetch current user error:",
        getErrorMessage(err)
      );

      return null;
    }
  };

  // RESTORE LOGIN SESSION
  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      clearLegacyStorage();

      try {
        const res = await axios.get(
          `${API_URL}/api/users/me`
        );

        if (active) {
          const userData = res.data?.user || res.data;
          setUser(userData || null);
        }
      } catch (err) {
        if (active) {
          setUser(null);
        }

        // A 401 simply means there is no active login session.
        if (err.response?.status !== 401) {
          console.error(
            "Unable to restore login session:",
            getErrorMessage(err)
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    restoreSession();

    return () => {
      active = false;
    };
  }, []);

  // LOGIN
  const login = async (email, password) => {
    try {
      const res = await axios.post(
        `${API_URL}/api/auth/login`,
        {
          email: email.trim().toLowerCase(),
          password,
        }
      );

      const userData = res.data?.user;

      if (!userData) {
        throw new Error("Invalid login response from server");
      }

      // The backend sets the HttpOnly cookie.
      // No JWT is stored in JavaScript or localStorage.
      setUser(userData);

      return {
        success: true,
        user: userData,
      };
    } catch (err) {
      return {
        success: false,
        message: getErrorMessage(err, "Login failed"),
        status: err?.response?.data?.status,
      };
    }
  };

  // SIGNUP
  const signup = async ({
    name,
    email,
    password,
    gender,
    role,
  }) => {
    try {
      const res = await axios.post(
        `${API_URL}/api/auth/signup`,
        {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          gender,
          role,
        }
      );

      const {
        user: userData,
        status,
        message,
      } = res.data;

      if (!userData) {
        throw new Error("Invalid signup response from server");
      }

      const accountStatus = status || userData.status;

      // Patients are automatically approved and logged in.
      // Doctors and pharmacists remain pending until admin approval.
      const isApprovedPatient =
        userData.role === "patient" &&
        accountStatus === "approved";

      if (isApprovedPatient) {
        setUser(userData);
      }

      return {
        success: true,
        user: userData,
        status: accountStatus,
        message:
          message ||
          (isApprovedPatient
            ? "Patient account created successfully."
            : "Registration submitted. Awaiting admin approval."),
        pending: !isApprovedPatient,
      };
    } catch (err) {
      return {
        success: false,
        message: getErrorMessage(err, "Signup failed"),
        status: err?.response?.data?.status,
      };
    }
  };

  // LOGOUT
  const logout = async () => {
    try {
      await axios.post(
        `${API_URL}/api/auth/logout`
      );
    } catch (err) {
      console.error(
        "Logout request error:",
        getErrorMessage(err)
      );
    } finally {
      setUser(null);
      clearLegacyStorage();
    }
  };

  // FORGOT PASSWORD
  const sendForgotPassword = async (email) => {
    try {
      const res = await axios.post(
        `${API_URL}/api/auth/forgot-password`,
        {
          email: email.trim().toLowerCase(),
        }
      );

      return {
        success: true,
        message: res.data.message,
      };
    } catch (err) {
      return {
        success: false,
        message: getErrorMessage(
          err,
          "Failed to send OTP"
        ),
      };
    }
  };

  // RESET PASSWORD
  const resetPassword = async (
    email,
    otp,
    newPassword
  ) => {
    try {
      const res = await axios.post(
        `${API_URL}/api/auth/reset-password`,
        {
          email: email.trim().toLowerCase(),
          otp: otp.toString().trim(),
          newPassword,
        }
      );

      return {
        success: true,
        message: res.data.message,
      };
    } catch (err) {
      return {
        success: false,
        message: getErrorMessage(
          err,
          "Failed to reset password"
        ),
      };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token: null,
        loading,
        login,
        signup,
        logout,
        setUser,
        fetchCurrentUser,
        sendForgotPassword,
        resetPassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
