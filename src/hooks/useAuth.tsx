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
  type FleetAccessMode,
} from "../services/supabase/authSessionService";

interface AuthContextValue {
  mode: FleetAccessMode | null;
  loading: boolean;
  error: string | null;
  startSession: (mode: FleetAccessMode, password: string) => Promise<void>;
  endSession: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<FleetAccessMode | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const unsubscribe = authSessionService.subscribe((restoredMode) => {
      if (active) setMode(restoredMode);
    });

    void authSessionService
      .restoreSession()
      .then((restoredMode) => {
        if (active) setMode(restoredMode);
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
      mode,
      loading,
      error,
      clearError: () => setError(null),
      startSession: async (nextMode, password) => {
        setLoading(true);
        setError(null);
        try {
          await authSessionService.startSession(nextMode, password);
          setMode(nextMode);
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
      endSession: async () => {
        setLoading(true);
        setError(null);
        try {
          await authSessionService.endSession();
          setMode(null);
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
    [mode, loading, error],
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
