import { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import {
  fleetService,
  type FleetUpdateBatch,
  type FleetUpdateBatchItem,
} from "../services/supabase/fleetService";

interface HistoryRow extends FleetUpdateBatchItem {
  updated_at: string;
  actor_email: string | null;
}

const BRAZIL_TIME_ZONE = "America/Sao_Paulo";

function formatBrazilDateTime(value: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: BRAZIL_TIME_ZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function getBrazilDateKey(value: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: BRAZIL_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(value));
  const part = (type: string) =>
    parts.find((entry) => entry.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function UpdatesReportsPage() {
  const [batches, setBatches] = useState<FleetUpdateBatch[]>([]);
  const [items, setItems] = useState<FleetUpdateBatchItem[]>([]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [onlyUnavailable, setOnlyUnavailable] = useState(true);
  const [expandedBatchIds, setExpandedBatchIds] = useState<Set<string>>(
    new Set(),
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [batchRows, itemRows] = await Promise.all([
        fleetService.listUpdateBatches(),
        fleetService.listUpdateBatchItems(),
      ]);
      setBatches(batchRows);
      setItems(itemRows);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Não foi possível carregar o histórico.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const rows = useMemo<HistoryRow[]>(() => {
    const batchMap = new Map(batches.map((batch) => [batch.id, batch]));
    return items
      .map((item) => {
        const batch = batchMap.get(item.batch_id);
        if (!batch) return null;
        return {
          ...item,
          updated_at: batch.updated_at,
          actor_email: batch.actor_email,
        };
      })
      .filter((item): item is HistoryRow => item !== null)
      .filter((item) => {
        const date = getBrazilDateKey(item.updated_at);
        if (startDate && date < startDate) return false;
        if (endDate && date > endDate) return false;
        if (selectedBatchId && item.batch_id !== selectedBatchId) return false;
        if (onlyUnavailable && item.new_status_name === "Liberado") return false;
        return true;
      })
      .sort(
        (left, right) =>
          new Date(right.updated_at).getTime() -
          new Date(left.updated_at).getTime(),
      );
  }, [batches, items, startDate, endDate, selectedBatchId, onlyUnavailable]);

  const groupedBatches = useMemo(
    () =>
      batches
        .filter((batch) => rows.some((item) => item.batch_id === batch.id))
        .filter((batch) => {
          const date = getBrazilDateKey(batch.updated_at);
          if (startDate && date < startDate) return false;
          if (endDate && date > endDate) return false;
          if (selectedBatchId && batch.id !== selectedBatchId) return false;
          return true;
        })
        .sort(
          (left, right) =>
            new Date(right.updated_at).getTime() -
            new Date(left.updated_at).getTime(),
        ),
    [batches, rows, startDate, endDate, selectedBatchId],
  );

  const toggleBatch = (batchId: string) => {
    setExpandedBatchIds((current) => {
      const next = new Set(current);
      if (next.has(batchId)) next.delete(batchId);
      else next.add(batchId);
      return next;
    });
  };

  const exportHistory = () => {
    const worksheet = XLSX.utils.json_to_sheet(
      rows.map((item) => ({
        "Data/hora": formatBrazilDateTime(item.updated_at),
        Atualização: item.batch_id,
        Equipamento: item.original_code,
        "Status anterior": item.previous_status_name ?? "—",
        "Novo status": item.new_status_name,
        "Nº OS": item.work_order_code ?? "",
        "Previsão de liberação": item.expected_release ?? "",
        Observações: item.observations ?? "",
        Responsável: item.actor_email ?? "",
      })),
    );
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Histórico");
    XLSX.writeFile(workbook, "historico-operacional.xlsx");
  };

  return (
    <div className="glass-panel rounded-2xl p-5 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold">Histórico e relatórios operacionais</h3>
          <p className="text-xs text-[var(--text-muted)]">
            Atualizações persistidas no Supabase.
          </p>
        </div>
        <button
          type="button"
          onClick={exportHistory}
          disabled={rows.length === 0}
          className="px-4 py-2 rounded-xl bg-[#D92735] text-white text-sm font-semibold disabled:opacity-40"
        >
          EXPORTAR HISTÓRICO
        </button>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm">
          Data inicial
          <input
            type="date"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
            className="mt-1 block rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2"
          />
        </label>
        <label className="text-sm">
          Data final
          <input
            type="date"
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
            className="mt-1 block rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2"
          />
        </label>
        <label className="text-sm">
          Atualização
          <select
            value={selectedBatchId}
            onChange={(event) => setSelectedBatchId(event.target.value)}
            className="mt-1 block min-w-64 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2"
          >
            <option value="">Todas as atualizações</option>
            {batches.map((batch) => (
              <option key={batch.id} value={batch.id}>
                {formatBrazilDateTime(batch.updated_at)} · {batch.equipment_count} equipamento(s)
              </option>
            ))}
          </select>
        </label>
        <label className="inline-flex items-center gap-2 text-sm py-2">
          <input
            type="checkbox"
            checked={onlyUnavailable}
            onChange={(event) => setOnlyUnavailable(event.target.checked)}
          />
          Apenas equipamentos não liberados
        </label>
      </div>

      {loading ? (
        <p className="text-sm text-[var(--text-muted)]">Carregando histórico...</p>
      ) : error ? (
        <p role="alert" className="text-sm text-[#D92735]">
          Não foi possível consultar o histórico: {error}
        </p>
      ) : groupedBatches.length === 0 ? (
        <p className="text-sm text-[var(--text-muted)]">
          Nenhuma atualização encontrada para os filtros selecionados.
        </p>
      ) : (
        <div className="space-y-3">
          {groupedBatches.map((batch) => {
            const batchRows = rows.filter((item) => item.batch_id === batch.id);
            const expanded = expandedBatchIds.has(batch.id);
            return (
              <section
                key={batch.id}
                className="rounded-xl border border-[var(--border-subtle)] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggleBatch(batch.id)}
                  className="w-full flex flex-wrap items-center justify-between gap-3 p-4 text-left hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                  aria-expanded={expanded}
                >
                  <div>
                    <p className="font-semibold">
                      Atualização {batch.id.slice(0, 8)}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      {formatBrazilDateTime(batch.updated_at)}
                      {batch.actor_email ? ` · ${batch.actor_email}` : ""}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[var(--text-muted)]">
                    {batchRows.length} equipamento(s) · {expanded ? "Recolher" : "Detalhes"}
                  </span>
                </button>

                {expanded && (
                  <div className="border-t border-[var(--border-subtle)] overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead>
                        <tr className="border-b border-[var(--border-subtle)] text-xs uppercase text-[var(--text-muted)]">
                          <th className="py-2.5 px-3">Equipamento</th>
                          <th className="py-2.5 px-3">Status anterior</th>
                          <th className="py-2.5 px-3">Novo status</th>
                          <th className="py-2.5 px-3">OS</th>
                          <th className="py-2.5 px-3">Previsão</th>
                          <th className="py-2.5 px-3">Observações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-subtle)]">
                        {batchRows.map((item) => (
                          <tr key={item.id}>
                            <td className="py-2.5 px-3 font-semibold">{item.original_code}</td>
                            <td className="py-2.5 px-3">{item.previous_status_name ?? "—"}</td>
                            <td className="py-2.5 px-3">{item.new_status_name}</td>
                            <td className="py-2.5 px-3">{item.work_order_code || "—"}</td>
                            <td className="py-2.5 px-3">{item.expected_release || "—"}</td>
                            <td className="py-2.5 px-3">{item.observations || "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
