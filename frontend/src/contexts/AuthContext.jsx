
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import axios from "axios";
import API_URL from "../config";

const AuthContext = createContext();

// JWT Bearer Token authentication.
// Restore the token from localStorage when the application loads.
const getStoredToken = () => {
  return localStorage.getItem("token");
};

const setAuthToken = (token) => {
  if (token) {
    localStorage.setItem("token", token);

    axios.defaults.headers.common["Authorization"] =
      `Bearer ${token}`;
  } else {
    localStorage.removeItem("token");

    delete axios.defaults.headers.common["Authorization"];
  }
};

// Remove old authentication data.
const clearLegacyStorage = () => {
  localStorage.removeItem("user");
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(getStoredToken);
  const [loading, setLoading] = useState(true);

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

  // Apply the saved token to Axios.
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common["Authorization"] =
        `Bearer ${token}`;
    } else {
      delete axios.defaults.headers.common["Authorization"];
    }
  }, [token]);

  // Fetch currently authenticated user.
  const fetchCurrentUser = async () => {
    try {
      const savedToken = localStorage.getItem("token");

      if (!savedToken) {
        setUser(null);
        setToken(null);
        return null;
      }

      const res = await axios.get(
        `${API_URL}/api/users/me`,
        {
          headers: {
            Authorization: `Bearer ${savedToken}`,
          },
        }
      );

      const userData = res.data?.user || res.data;

      if (!userData) {
        setUser(null);
        return null;
      }

      setUser(userData);
      setToken(savedToken);

      return userData;
    } catch (err) {
      if (
        err?.response?.status === 401 ||
        err?.response?.status === 403
      ) {
        setAuthToken(null);
        setToken(null);
      }

      setUser(null);

      console.error(
        "Fetch current user error:",
        getErrorMessage(err)
      );

      return null;
    }
  };

  // Restore login session when application starts.
  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      clearLegacyStorage();

      const savedToken = getStoredToken();

      if (!savedToken) {
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        axios.defaults.headers.common["Authorization"] =
          `Bearer ${savedToken}`;

        const res = await axios.get(
          `${API_URL}/api/users/me`,
          {
            headers: {
              Authorization: `Bearer ${savedToken}`,
            },
          }
        );

        if (active) {
          const userData = res.data?.user || res.data;

          setUser(userData || null);
          setToken(savedToken);
        }
      } catch (err) {
        if (active) {
          setUser(null);
          setToken(null);
          setAuthToken(null);
        }

        if (err?.response?.status !== 401) {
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

  // LOGIN.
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
      const receivedToken = res.data?.token;

      if (!userData || !receivedToken) {
        throw new Error(
          "Invalid login response. Token or user information is missing."
        );
      }

      setAuthToken(receivedToken);
      setToken(receivedToken);
      setUser(userData);

      return {
        success: true,
        user: userData,
        token: receivedToken,
      };
    } catch (err) {
      return {
        success: false,
        message: getErrorMessage(err, "Login failed"),
        status: err?.response?.data?.status,
      };
    }
  };

  // SIGNUP.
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
        token: receivedToken,
      } = res.data;

      if (!userData) {
        throw new Error(
          "Invalid signup response from server"
        );
      }

      const accountStatus = status || userData.status;

      // Patients are automatically approved and logged in.
      // Doctors and pharmacists wait for admin approval.
      const isApprovedPatient =
        userData.role === "patient" &&
        accountStatus === "approved";

      if (isApprovedPatient) {
        if (!receivedToken) {
          throw new Error(
            "Signup successful, but authentication token was not received."
          );
        }

        setAuthToken(receivedToken);
        setToken(receivedToken);
        setUser(userData);
      }

      return {
        success: true,
        user: userData,
        token: receivedToken || null,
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

  // LOGOUT.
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
      setAuthToken(null);
      setToken(null);
      setUser(null);
    }
  };

  // FORGOT PASSWORD.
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

  // RESET PASSWORD.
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
        token,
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
