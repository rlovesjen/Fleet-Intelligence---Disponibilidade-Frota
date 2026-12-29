import { useState, type FormEvent } from "react";
import { APP_NAME } from "../../config/brandAssets";
import { useAuth } from "../../hooks/useAuth";
import { BrandMark } from "../ui/BrandMark";
import { LockIcon, XIcon } from "../ui/Icons";

interface AdminAccessDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AdminAccessDialog({ isOpen, onClose }: AdminAccessDialogProps) {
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
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs grid place-items-center p-4"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="glass-panel rounded-3xl w-full max-w-md p-6 sm:p-7 space-y-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-2.5">
            <div className="bg-white rounded-xl inline-flex items-center px-3 py-1.5 border border-black/8 shadow-xs">
              <BrandMark variant="logo" className="h-7" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#F07824] font-bold">
                {APP_NAME}
              </p>
              <h2 className="text-xl font-extrabold mt-0.5">
                Acesso administrador
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                Informe a senha administrativa para habilitar edições da frota,
                campos personalizados e consulta ao histórico.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Fechar janela"
            className="p-1.5 rounded-xl border border-[var(--border-subtle)] text-[var(--text-muted)] hover:bg-[var(--surface-muted)] transition"
          >
            <XIcon className="w-4 h-4" />
          </button>
        </div>

        <label className="block space-y-1.5">
          <span className="fi-label">Senha administrativa</span>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            placeholder="Digite a senha de administrador"
            required
            autoFocus
            className="fi-input w-full"
          />
        </label>

        {error && (
          <p
            className="text-xs font-medium rounded-xl border border-[#D92735]/30 bg-[#D92735]/8 text-[#B51D2A] dark:text-[#F26B76] px-3 py-2"
            role="alert"
          >
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={handleClose} className="fi-btn-secondary">
            Cancelar
          </button>
          <button
            type="submit"
            disabled={submitting || password.length === 0}
            className="fi-btn-primary"
          >
            <LockIcon className="w-3.5 h-3.5" />
            {submitting ? "Validando..." : "Entrar"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default AdminAccessDialog;
