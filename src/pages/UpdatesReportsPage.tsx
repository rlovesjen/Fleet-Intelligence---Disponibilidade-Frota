import { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import { getStatusVisualConfig } from "../config/theme";
import {
  formatBrazilDate,
  formatBrazilTime,
  getBrazilDateKey,
} from "../services/reports/dateFormat";
import { fleetService } from "../services/supabase/fleetService";
import { DownloadIcon, LockIcon } from "../components/ui/Icons";

interface UpdatesReportsPageProps {
  isAdmin: boolean;
}

interface StatusHistoryEntry {
  id: string;
  equipmentCode: string;
  changedAt: string;
  dateKey: string;
  dateLabel: string;
  timeLabel: string;
  previousStatus: string;
  newStatus: string;
}

interface ParsedDateFilter {
  key: string | null;
  invalid: boolean;
}

function maskBrazilianDate(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

function parseBrazilianDateToKey(value: string): ParsedDateFilter {
  const trimmed = value.trim();
  if (!trimmed) return { key: null, invalid: false };

  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (!match) return { key: null, invalid: true };

  const [, dayText, monthText, yearText] = match;
  const day = Number(dayText);
  const month = Number(monthText);
  const year = Number(yearText);
  const check = new Date(Date.UTC(year, month - 1, day));

  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return { key: null, invalid: true };
  }

  return { key: `${yearText}-${monthText}-${dayText}`, invalid: false };
}

export function UpdatesReportsPage({ isAdmin }: UpdatesReportsPageProps) {
  const [entries, setEntries] = useState<StatusHistoryEntry[]>([]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAdmin) {
      setEntries([]);
      setError(null);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    void Promise.all([
      fleetService.listEquipmentStatusHistory(),
      fleetService.listEquipment(),
      fleetService.listOperationalStatuses(),
    ])
      .then(([historyRows, equipmentRows, statusRows]) => {
        if (!active) return;

        const equipmentCodeById = new Map(
          equipmentRows.map((item) => [item.id, item.original_code]),
        );
        const statusNameById = new Map(
          statusRows.map((item) => [item.id, item.name]),
        );

        const mapped = historyRows
          .filter(
            (item) =>
              item.previous_status_id !== null &&
              item.previous_status_id !== item.new_status_id,
          )
          .map<StatusHistoryEntry>((item) => ({
            id: item.id,
            equipmentCode:
              equipmentCodeById.get(item.equipment_id) ??
              "Equipamento não identificado",
            changedAt: item.changed_at,
            dateKey: getBrazilDateKey(item.changed_at),
            dateLabel: formatBrazilDate(item.changed_at),
            timeLabel: formatBrazilTime(item.changed_at),
            previousStatus:
              (item.previous_status_id
                ? statusNameById.get(item.previous_status_id)
                : undefined) ?? "—",
            newStatus: statusNameById.get(item.new_status_id) ?? "—",
          }))
          .sort(
            (left, right) =>
              new Date(right.changedAt).getTime() -
              new Date(left.changedAt).getTime(),
          );

        setEntries(mapped);
      })
      .catch((cause) => {
        if (!active) return;
        setEntries([]);
        setError(
          cause instanceof Error
            ? cause.message
            : "Não foi possível carregar o histórico.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAdmin]);

  const startFilter = useMemo(
    () => parseBrazilianDateToKey(startDate),
    [startDate],
  );
  const endFilter = useMemo(() => parseBrazilianDateToKey(endDate), [endDate]);

  const filterError = useMemo(() => {
    if (startFilter.invalid || endFilter.invalid) {
      return "Informe datas válidas no formato dd/MM/aaaa.";
    }
    if (startFilter.key && endFilter.key && startFilter.key > endFilter.key) {
      return "A data inicial não pode ser maior que a data final.";
    }
    return null;
  }, [startFilter, endFilter]);

  const rows = useMemo(() => {
    if (filterError) return [];
    return entries.filter((entry) => {
      if (startFilter.key && entry.dateKey < startFilter.key) return false;
      if (endFilter.key && entry.dateKey > endFilter.key) return false;
      return true;
    });
  }, [entries, startFilter.key, endFilter.key, filterError]);

  const exportHistory = () => {
    if (rows.length === 0) return;
    const worksheet = XLSX.utils.json_to_sheet(
      rows.map((entry) => ({
        Equipamento: entry.equipmentCode,
        Data: entry.dateLabel,
        Horário: entry.timeLabel,
        "Status anterior": entry.previousStatus,
        "Status atual": entry.newStatus,
      })),
    );
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Histórico");
    XLSX.writeFile(workbook, "historico-alteracoes-status.xlsx");
  };

  if (!isAdmin) {
    return (
      <div className="glass-panel rounded-2xl p-8 flex flex-col items-center text-center gap-3 max-w-lg mx-auto my-8">
        <div className="h-12 w-12 rounded-2xl bg-[#D92735]/10 text-[#D92735] flex items-center justify-center">
          <LockIcon className="w-5 h-5" />
        </div>
        <h3 className="text-base font-bold">
          Histórico de alterações de status
        </h3>
        <p className="text-sm text-[var(--text-muted)] leading-relaxed">
          Este histórico é restrito ao modo administrador. Faça login como
          administrador para consultar e exportar os registros.
        </p>
      </div>
    );
  }

  return (
    <div className="glass-panel rounded-2xl p-5 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold">
            Histórico de alterações de status
          </h3>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Registro de mudanças efetivas de status dos equipamentos.
          </p>
        </div>
        <button
          type="button"
          onClick={exportHistory}
          disabled={
            loading || Boolean(error) || Boolean(filterError) || rows.length === 0
          }
          className="fi-btn-primary"
        >
          <DownloadIcon className="w-3.5 h-3.5" />
          Exportar histórico
        </button>
      </div>

      <div className="flex flex-wrap items-end gap-3 rounded-xl bg-[var(--surface-muted)] border border-[var(--border-subtle)] p-3.5">
        <label className="space-y-1">
          <span className="fi-label">Data inicial</span>
          <input
            type="text"
            inputMode="numeric"
            placeholder="dd/MM/aaaa"
            maxLength={10}
            value={startDate}
            onChange={(event) =>
              setStartDate(maskBrazilianDate(event.target.value))
            }
            className="fi-input bg-[var(--surface-card)] block w-40 tabular-nums"
          />
        </label>
        <label className="space-y-1">
          <span className="fi-label">Data final</span>
          <input
            type="text"
            inputMode="numeric"
            placeholder="dd/MM/aaaa"
            maxLength={10}
            value={endDate}
            onChange={(event) =>
              setEndDate(maskBrazilianDate(event.target.value))
            }
            className="fi-input bg-[var(--surface-card)] block w-40 tabular-nums"
          />
        </label>
      </div>

      {filterError && (
        <p
          role="alert"
          className="text-xs font-medium rounded-xl border border-[#D92735]/30 bg-[#D92735]/8 text-[#B51D2A] dark:text-[#F26B76] px-3.5 py-2.5"
        >
          {filterError}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-[var(--text-muted)] py-4">
          Carregando histórico...
        </p>
      ) : error ? (
        <p
          role="alert"
          className="text-xs font-medium rounded-xl border border-[#D92735]/30 bg-[#D92735]/8 text-[#B51D2A] dark:text-[#F26B76] px-3.5 py-2.5"
        >
          Não foi possível consultar o histórico: {error}
        </p>
      ) : filterError ? null : rows.length === 0 ? (
        <div className="rounded-xl bg-[var(--surface-muted)] p-6 text-center text-sm text-[var(--text-muted)]">
          Nenhuma alteração de status encontrada para o período selecionado.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[var(--border-subtle)]">
          <table className="w-full text-sm text-left">
            <thead className="bg-[var(--surface-muted)]">
              <tr className="border-b border-[var(--border-subtle)] text-[11px] uppercase tracking-wider font-semibold text-[var(--text-muted)]">
                <th className="py-3 px-4">Equipamento</th>
                <th className="py-3 px-4">Data</th>
                <th className="py-3 px-4">Horário</th>
                <th className="py-3 px-4">Status anterior</th>
                <th className="py-3 px-4">Status atual</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] bg-[var(--surface-card)]">
              {rows.map((entry) => {
                const prevCfg = getStatusVisualConfig(entry.previousStatus);
                const nextCfg = getStatusVisualConfig(entry.newStatus);
                return (
                  <tr
                    key={entry.id}
                    className="hover:bg-[var(--surface-muted)]/60 transition"
                  >
                    <td className="py-3 px-4 font-extrabold whitespace-nowrap">
                      {entry.equipmentCode}
                    </td>
                    <td className="py-3 px-4 tabular-nums whitespace-nowrap">
                      {entry.dateLabel}
                    </td>
                    <td className="py-3 px-4 tabular-nums text-[var(--text-muted)] whitespace-nowrap">
                      {entry.timeLabel}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${prevCfg.bgClass} ${prevCfg.textClass}`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${prevCfg.dotClass}`}
                        />
                        {entry.previousStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${nextCfg.bgClass} ${nextCfg.textClass}`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${nextCfg.dotClass}`}
                        />
                        {entry.newStatus}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default UpdatesReportsPage;
