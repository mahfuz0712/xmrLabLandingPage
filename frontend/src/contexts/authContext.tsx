import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  fetchMe,
  logOut as apiLogOut,
  logOutAllDevices as apiLogOutAllDevices,
  restoreSession,
} from "@/services/authService";
import type { UserDataType } from "@/types/userDataType";
type AuthState = {
  user: UserDataType | null;
  loading: boolean;
  /** Pages that just completed a login/signup/2FA step call this with the
   * `user` object the API handed back, instead of triggering another
   * network round-trip. */
  setUser: (user: UserDataType | null) => void;
  signOut: () => Promise<void>;
  signOutAllDevices: () => Promise<void>;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserDataType | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      setUser(await fetchMe());
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    (async () => {
      // Tries to turn the httpOnly refresh-token cookie (if any) into an
      // access token before the rest of the app renders, so a page reload
      // doesn't flash a "signed out" state for someone who is signed in.
      const restored = await restoreSession();
      if (restored) await refresh();
      setLoading(false);
    })();
  }, [refresh]);

  const signOut = useCallback(async () => {
    try {
      await apiLogOut();
    } finally {
      setUser(null);
    }
  }, []);

  const signOutAllDevices = useCallback(async () => {
    try {
      await apiLogOutAllDevices();
    } finally {
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, setUser, signOut, signOutAllDevices, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
