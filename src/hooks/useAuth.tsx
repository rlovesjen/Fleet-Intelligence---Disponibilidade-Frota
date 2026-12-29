import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  authSessionService,
} from "../services/supabase/authSessionService";

interface AuthContextValue {
  isAdmin: boolean;
  loading: boolean;
  error: string | null;
  startAdminSession: (password: string) => Promise<void>;
  endAdminSession: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const unsubscribe = authSessionService.subscribe((restoredMode) => {
      if (active) setIsAdmin(restoredMode === "admin");
    });

    void authSessionService
      .restoreSession()
      .then((restoredMode) => {
        if (active) setIsAdmin(restoredMode === "admin");
      })
      .catch((cause) => {
        if (active) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Não foi possível restaurar a sessão.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      isAdmin,
      loading,
      error,
      clearError: () => setError(null),
      startAdminSession: async (password) => {
        setLoading(true);
        setError(null);
        try {
          await authSessionService.startAdminSession(password);
          setIsAdmin(true);
        } catch (cause) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Não foi possível iniciar a sessão.",
          );
          throw cause;
        } finally {
          setLoading(false);
        }
      },
      endAdminSession: async () => {
        setLoading(true);
        setError(null);
        try {
          await authSessionService.endSession();
          setIsAdmin(false);
        } catch (cause) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Não foi possível encerrar a sessão.",
          );
          throw cause;
        } finally {
          setLoading(false);
        }
      },
    }),
    [isAdmin, loading, error],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth deve ser usado dentro de AuthProvider.");
  }
  return context;
}
