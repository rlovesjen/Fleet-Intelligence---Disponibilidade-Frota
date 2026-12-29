import { useState, type FormEvent } from "react";
import { useAuth } from "../../hooks/useAuth";

interface AdminAccessDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AdminAccessDialog({
  isOpen,
  onClose,
}: AdminAccessDialogProps) {
  const { startAdminSession, error, clearError } = useAuth();
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    clearError();
    try {
      await startAdminSession(password);
      setPassword("");
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    clearError();
    setPassword("");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm grid place-items-center p-4"
      role="presentation"
    >
      <form
        onSubmit={handleSubmit}
        className="glass-panel rounded-2xl w-full max-w-md p-6 space-y-5"
      >
        <div>
          <p className="text-xs uppercase tracking-wider text-[#F07824] font-semibold">
            Fleet Intelligence
          </p>
          <h1 className="text-xl font-bold mt-1">Acesso administrador</h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Informe a senha administrativa para habilitar alterações.
          </p>
        </div>

        <label className="block text-sm">
          <span className="font-semibold">Senha administrativa</span>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
            autoFocus
            className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2"
          />
        </label>

        {error && (
          <p className="text-sm text-[#D92735]" role="alert">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 rounded-xl text-sm border border-[var(--border-subtle)]"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={submitting || password.length === 0}
            className="px-4 py-2 rounded-xl bg-[#D92735] text-white text-sm font-semibold disabled:opacity-40"
          >
            {submitting ? "Validando..." : "Entrar"}
          </button>
        </div>
      </form>
    </div>
  );
}
