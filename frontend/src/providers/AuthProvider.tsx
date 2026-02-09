import {
  createContext,
  useEffect,
  useState,
  useCallback,
  ReactNode,
} from "react";
import keycloak from "../config/keycloak";
import api from "../config/api";
import type { User, Role } from "../types";

interface AuthContextType {
  initialized: boolean;
  authenticated: boolean;
  user: User | null;
  role: Role | null;
  token: string | null;
  login: () => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType>({
  initialized: false,
  authenticated: false,
  user: null,
  role: null,
  token: null,
  login: () => {},
  logout: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [initialized, setInitialized] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const syncUser = useCallback(async () => {
    try {
      const { data } = await api.post<User>("/auth/sync");
      setUser(data);
    } catch (err) {
      console.error("Failed to sync user", err);
    }
  }, []);

  useEffect(() => {
    keycloak
      .init({
        onLoad: "login-required",
        checkLoginIframe: false,
        pkceMethod: "S256",
      })
      .then((auth) => {
        setAuthenticated(auth);
        setInitialized(true);
        if (auth) {
          syncUser();
        }
      })
      .catch((err) => {
        console.error("Keycloak init failed", err);
        setInitialized(true);
      });
  }, [syncUser]);

  const login = () => keycloak.login();
  const logout = () => keycloak.logout({ redirectUri: window.location.origin });

  const role = user?.role ?? null;
  const token = keycloak.token ?? null;

  return (
    <AuthContext.Provider
      value={{ initialized, authenticated, user, role, token, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}
