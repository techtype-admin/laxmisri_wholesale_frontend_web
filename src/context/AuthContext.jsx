import React, { createContext, useState, useEffect, useContext } from "react";
import API from "../services/api"; // Adjust path to your axios instance

const AuthContext = createContext(null);

const setAuthHeader = (token) => {
  if (token) {
    API.defaults.headers.common["Authorization"] = `Bearer ${token}`;
  } else {
    delete API.defaults.headers.common["Authorization"];
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initializeAuth = () => {
      try {
        const storedUser = localStorage.getItem("user");
        const storedToken = localStorage.getItem("token");

        if (storedUser && storedToken) {
          setUser(JSON.parse(storedUser));
          setToken(storedToken);
          setAuthHeader(storedToken);
        } else {
          setAuthHeader(null);
        }
      } catch (error) {
        console.error("Failed to parse user from localStorage:", error);
        localStorage.removeItem("user");
        localStorage.removeItem("token");
        localStorage.removeItem("employeeId");
        localStorage.removeItem("employeeRole");
        setAuthHeader(null);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();
  }, []);

  const login = async (identifier, password) => {
    try {
      const trimmed = String(identifier).trim();
      const payload = trimmed.includes("@")
        ? { email: trimmed.toLowerCase(), password }
        : { mobile: trimmed, password };

      const response = await API.post("/auth/login", payload);

      const receivedToken = response.data?.token;
      const loggedInUser = response.data?.data || response.data?.user;

      if (!receivedToken || !loggedInUser) {
        return {
          success: false,
          message: "Invalid server response during login.",
        };
      }

      localStorage.setItem("token", receivedToken);
      localStorage.setItem("user", JSON.stringify(loggedInUser));

      const userId = loggedInUser._id || loggedInUser.id;
      if (userId) {
        localStorage.setItem("employeeId", userId);
      }
      if (loggedInUser.role) {
        localStorage.setItem(
          "employeeRole",
          String(loggedInUser.role).toUpperCase()
        );
      }

      setAuthHeader(receivedToken);
      setToken(receivedToken);
      setUser(loggedInUser);

      return { success: true, user: loggedInUser };
    } catch (err) {
      return {
        success: false,
        message:
          err.response?.data?.message ||
          err.response?.data?.error ||
          "Login failed. Please check your credentials.",
      };
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("employeeId");
    localStorage.removeItem("employeeRole");
    setAuthHeader(null);
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
};