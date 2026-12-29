import {
  DEFAULT_EXCEL_COLUMN_MAPPING,
  OPERATIONAL_STATUS_ORDER,
} from "../config/excelMapping";
import { getStatusVisualConfig } from "../config/theme";
import { BrandMark } from "../components/ui/BrandMark";
import { SettingsIcon } from "../components/ui/Icons";

export function SettingsPage() {
  return (
    <div className="space-y-5">
      <div className="glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-2xl bg-[var(--surface-muted)] flex items-center justify-center text-[var(--text-primary)]">
            <SettingsIcon className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold">
              Configurações e parâmetros operacionais
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Referência das regras de classificação e mapeamento de planilhas.
            </p>
          </div>
        </div>
        <div className="bg-white rounded-xl px-3 py-1.5 border border-black/8 shadow-xs">
          <BrandMark variant="logo" className="h-6" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-panel rounded-2xl p-5 space-y-4">
          <div>
            <h3 className="text-base font-bold">Regras de disponibilidade</h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Classificação aplicada aos status operacionais cadastrados.
            </p>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="rounded-xl bg-emerald-500/8 border border-emerald-500/20 p-3">
              <p className="font-bold text-emerald-700 dark:text-emerald-300 text-xs uppercase tracking-wider">
                Disponível
              </p>
              <p className="text-xs mt-1 text-[var(--text-primary)]">
                Liberado
              </p>
            </div>
            <div className="rounded-xl bg-[#F07824]/10 border border-[#F07824]/25 p-3">
              <p className="font-bold text-[#C85A10] dark:text-[#F59A58] text-xs uppercase tracking-wider">
                Indisponível
              </p>
              <p className="text-xs mt-1 text-[var(--text-primary)]">
                Em preventiva, Em corretiva, No lavador, Aguardando peça
              </p>
            </div>
            <div className="rounded-xl bg-[var(--surface-muted)] border border-[var(--border-subtle)] p-3">
              <p className="font-bold text-[var(--text-muted)] text-xs uppercase tracking-wider">
                Sem status
              </p>
              <p className="text-xs mt-1 text-[var(--text-primary)]">
                Sem status / vazio (não contabilizado como disponível nem
                indisponível confirmado)
              </p>
            </div>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5 space-y-4">
          <div>
            <h3 className="text-base font-bold">
              Mapeamento de colunas Excel (compatibilidade)
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Configuração preservada para importação legada de planilhas.
            </p>
          </div>

          <div className="rounded-xl bg-[var(--surface-muted)] border border-[var(--border-subtle)] p-3.5 text-xs space-y-2">
            <p className="text-[var(--text-muted)]">
              Aliases configurados para o campo interno{" "}
              <code className="px-1.5 py-0.5 rounded bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--text-primary)]">
                id
              </code>
              :{" "}
              <strong className="text-[var(--text-primary)]">
                {DEFAULT_EXCEL_COLUMN_MAPPING.columnMap.id ?? "nenhum"}
              </strong>
            </p>
            <p className="text-[var(--text-muted)]">
              Fuso horário oficial:{" "}
              <strong className="text-[var(--text-primary)]">
                America/Sao_Paulo
              </strong>
            </p>
          </div>

          <div className="space-y-2">
            <p className="fi-label">Status operacionais padrão</p>
            <div className="flex flex-wrap gap-1.5">
              {OPERATIONAL_STATUS_ORDER.map((status) => {
                const cfg = getStatusVisualConfig(status);
                return (
                  <span
                    key={status}
                    className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full border ${cfg.bgClass} ${cfg.textClass}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${cfg.dotClass}`} />
                    {status}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SettingsPage;
