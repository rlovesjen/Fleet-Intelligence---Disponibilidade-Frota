import { DEFAULT_EXCEL_COLUMN_MAPPING, OPERATIONAL_STATUS_ORDER } from "../config/excelMapping";

export function SettingsPage() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div className="glass-panel rounded-2xl p-5 space-y-3">
        <h3 className="text-base font-bold">Regras de disponibilidade</h3>
        <ul className="text-sm space-y-1.5 text-[var(--text-muted)]">
          <li>• Liberado → Disponível</li>
          <li>• Em preventiva, Em corretiva, No lavador, Aguardando peça → Indisponível</li>
          <li>• Sem status / vazio → Sem status</li>
        </ul>
      </div>

      <div className="glass-panel rounded-2xl p-5 space-y-3">
        <h3 className="text-base font-bold">Mapeamento de colunas Excel (preparação)</h3>
        <p className="text-xs text-[var(--text-muted)]">
          Aliases configurados para o campo interno <code>id</code>:{" "}
          {DEFAULT_EXCEL_COLUMN_MAPPING.columnMap.id ?? "nenhum"}.
        </p>
        <p className="text-xs text-[var(--text-muted)]">
          Status suportados: {OPERATIONAL_STATUS_ORDER.join(" · ")}.
        </p>
      </div>
    </div>
  );
}
