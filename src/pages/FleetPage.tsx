import { useMemo, useState } from "react";
import { STATUS_VISUAL_CONFIG } from "../config/theme";
import type { Equipment } from "../types/fleet";

interface FleetPageProps {
  equipments: Equipment[];
  onSelectEquipment: (id: string) => void;
}

export function FleetPage({ equipments, onSelectEquipment }: FleetPageProps) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return equipments;
    return equipments.filter(
      (e) =>
        e.id.toLowerCase().includes(q) ||
        e.manufacturer.toLowerCase().includes(q) ||
        e.operationalStatus.toLowerCase().includes(q)
    );
  }, [equipments, query]);

  return (
    <div className="glass-panel rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold">Cadastro e consulta da frota</h3>
          <p className="text-xs text-[var(--text-muted)]">
            Base demonstrativa com {equipments.length} equipamentos.
          </p>
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar por placa, fabricante ou status..."
          className="px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] text-sm w-full sm:w-72"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] text-xs uppercase text-[var(--text-muted)]">
              <th className="py-2.5 px-3">ID / Placa</th>
              <th className="py-2.5 px-3">Fabricante</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3">Disponibilidade</th>
              <th className="py-2.5 px-3">Nº OS</th>
              <th className="py-2.5 px-3">Previsão</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {filtered.map((eq) => {
              const cfg = STATUS_VISUAL_CONFIG[eq.operationalStatus];
              return (
                <tr
                  key={eq.id}
                  onClick={() => onSelectEquipment(eq.id)}
                  className="hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer"
                >
                  <td className="py-2.5 px-3 font-bold">{eq.id}</td>
                  <td className="py-2.5 px-3">{eq.manufacturer}</td>
                  <td className="py-2.5 px-3">
                    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${cfg.textClass}`}>
                      <span className={`w-2 h-2 rounded-full ${cfg.dotClass}`} />
                      {eq.operationalStatus}
                    </span>
                  </td>
                  <td className="py-2.5 px-3">{eq.availability}</td>
                  <td className="py-2.5 px-3">{eq.workOrder || "—"}</td>
                  <td className="py-2.5 px-3">{eq.expectedRelease || "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
