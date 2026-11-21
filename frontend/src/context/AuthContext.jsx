import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

const AuthContext = createContext();

export function AuthProvider({
  children,
}) {
  const [token, setToken] =
    useState(null);

  useEffect(() => {
    const savedToken =
      localStorage.getItem(
        "access_token"
      );

    if (savedToken) {
      setToken(savedToken);
    }
  }, []);

  function login(newToken) {
    localStorage.setItem(
      "access_token",
      newToken
    );

    setToken(newToken);
  }

  function logout() {
    localStorage.removeItem(
      "access_token"
    );

    setToken(null);
  }

  return (
    <AuthContext.Provider
      value={{
        token,
        login,
        logout,
        isAuthenticated:
          !!token,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(
    AuthContext
  );
}