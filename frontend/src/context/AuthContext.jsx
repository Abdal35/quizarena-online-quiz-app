import { createContext, useContext, useEffect, useState } from "react";

import api from "../api/axios.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // { username } or null
  const [loading, setLoading] = useState(true);

  // On app start: get the CSRF cookie first, then ask who is logged in.
  useEffect(() => {
    async function checkLogin() {
      try {
        await api.get("/csrf/");
        const { data } = await api.get("/me/");
        setUser(data);
      } catch {
        setUser(null); // 401 = not logged in
      } finally {
        setLoading(false);
      }
    }
    checkLogin();
  }, []);

  async function login(username, password) {
    await api.get("/csrf/");
    const { data } = await api.post("/login/", { username, password });
    setUser(data);
    return data;
  }

  async function register(username, email, password) {
    await api.get("/csrf/");
    const { data } = await api.post("/register/", { username, email, password });
    setUser(data); // register also logs the user in on the backend
    return data;
  }

  async function logout() {
    try {
      await api.post("/logout/");
    } finally {
      setUser(null);
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
