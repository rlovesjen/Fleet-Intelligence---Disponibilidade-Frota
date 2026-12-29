import { useState, type FormEvent, type ReactNode } from "react";
import { useAuth } from "../../hooks/useAuth";
import type { FleetAccessMode } from "../../services/supabase/authSessionService";

interface AuthGateProps {
  children: ReactNode;
}

export function AuthGate({ children }: AuthGateProps) {
  const { mode, loading, error, startSession, clearError } = useAuth();
  const [selectedMode, setSelectedMode] =
    useState<FleetAccessMode>("operational");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center bg-[var(--surface-canvas)] text-[var(--text-primary)]">
        <div className="glass-panel rounded-2xl px-6 py-5 text-sm">
          Restaurando sessão...
        </div>
      </div>
    );
  }

  if (mode) return children;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    clearError();
    try {
      await startSession(selectedMode, password);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid place-items-center bg-[var(--surface-canvas)] text-[var(--text-primary)] p-4">
      <form
        onSubmit={handleSubmit}
        className="glass-panel rounded-2xl w-full max-w-md p-6 space-y-5"
      >
        <div>
          <p className="text-xs uppercase tracking-wider text-[#F07824] font-semibold">
            Fleet Intelligence
          </p>
          <h1 className="text-xl font-bold mt-1">Acesso ao sistema</h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Utilize o acesso compartilhado autorizado.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {(["operational", "admin"] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setSelectedMode(option)}
              className={`px-3 py-2 rounded-xl border text-sm font-semibold transition ${
                selectedMode === option
                  ? "bg-[#D92735] text-white border-[#D92735]"
                  : "border-[var(--border-subtle)]"
              }`}
            >
              {option === "operational" ? "Operacional" : "Administrador"}
            </button>
          ))}
        </div>

        <label className="block text-sm">
          <span className="font-semibold">Senha compartilhada</span>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
            className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2"
          />
        </label>

        {error && (
          <p className="text-sm text-[#D92735]" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting || password.length === 0}
          className="w-full px-4 py-2 rounded-xl bg-[#D92735] text-white font-semibold disabled:opacity-40"
        >
          {submitting ? "Autenticando..." : "Entrar"}
        </button>
      </form>
    </div>
  );
}
