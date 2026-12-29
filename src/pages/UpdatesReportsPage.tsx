import type { ImportHistoryEntry } from "../types/integration";

interface UpdatesReportsPageProps {
  history: ImportHistoryEntry[];
  isDemoDataset: boolean;
}

export function UpdatesReportsPage({ history, isDemoDataset }: UpdatesReportsPageProps) {
  return (
    <div className="glass-panel rounded-2xl p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold">Histórico de importações</h3>
          <p className="text-xs text-[var(--text-muted)]">
            Fonte atual: {isDemoDataset ? "Dados demonstrativos" : "Base real importada (IndexedDB)"}
          </p>
        </div>
      </div>

      {history.length === 0 ? (
        <p className="text-sm text-[var(--text-muted)]">
          Nenhuma importação realizada ainda nesta sessão/navegador.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-xs uppercase text-[var(--text-muted)]">
                <th className="py-2.5 px-3">Data / Hora</th>
                <th className="py-2.5 px-3">Arquivo</th>
                <th className="py-2.5 px-3">Aba</th>
                <th className="py-2.5 px-3">Registros</th>
                <th className="py-2.5 px-3">Validação</th>
                <th className="py-2.5 px-3">Resultado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {history.map((item) => (
                <tr key={item.id}>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    {new Date(item.importedAt).toLocaleString("pt-BR")}
                  </td>
                  <td className="py-2.5 px-3 font-semibold">{item.fileName}</td>
                  <td className="py-2.5 px-3">{item.sheetName}</td>
                  <td className="py-2.5 px-3 tabular-nums">{item.recordCount}</td>
                  <td className="py-2.5 px-3">
                    {item.validationResult === "valid"
                      ? "Válida"
                      : item.validationResult === "valid_with_warnings"
                        ? `Válida (${item.warningCount} avisos)`
                        : `Inválida (${item.errorCount} erros)`}
                  </td>
                  <td className="py-2.5 px-3">
                    {item.importResult === "applied" ? "Aplicada" : "Rejeitada"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
