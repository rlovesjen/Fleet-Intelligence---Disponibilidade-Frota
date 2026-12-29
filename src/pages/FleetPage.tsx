import { useEffect, useMemo, useState, type FormEvent } from "react";
import { getStatusVisualConfig } from "../config/theme";
import { exportFleetSnapshotExcel } from "../services/reports/fleetReportExportService";
import {
  fleetService,
  type CustomField,
} from "../services/supabase/fleetService";
import type { Equipment } from "../types/fleet";
import {
  DownloadIcon,
  PlusIcon,
  SearchIcon,
  XIcon,
} from "../components/ui/Icons";

interface FleetPageProps {
  equipments: Equipment[];
  isAdmin: boolean;
  customFields: CustomField[];
  onSelectEquipment: (id: string) => void;
  onRefresh: () => Promise<void>;
}

interface CatalogOption {
  id: string;
  name: string;
  is_active: boolean;
  sort_order: number;
}

interface EquipmentForm {
  originalCode: string;
  manufacturerText: string;
  model: string;
  equipmentTypeText: string;
  operationalStatusId: string;
  observations: string;
  workOrder: string;
  expectedRelease: string;
  customValues: Record<string, string>;
}

function emptyForm(statusId: string): EquipmentForm {
  return {
    originalCode: "",
    manufacturerText: "",
    model: "",
    equipmentTypeText: "",
    operationalStatusId: statusId,
    observations: "",
    workOrder: "",
    expectedRelease: "",
    customValues: {},
  };
}

export function FleetPage({
  equipments,
  isAdmin,
  customFields,
  onSelectEquipment,
  onRefresh,
}: FleetPageProps) {
  const [query, setQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkStatusId, setBulkStatusId] = useState("");
  const [editing, setEditing] = useState<Equipment | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [form, setForm] = useState<EquipmentForm>(emptyForm(""));
  const [statuses, setStatuses] = useState<CatalogOption[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [customFieldName, setCustomFieldName] = useState("");

  useEffect(() => {
    if (!isAdmin) return;
    void Promise.all([fleetService.listOperationalStatuses()]).then(
      ([statusRows]) => {
        setStatuses(statusRows);
        setBulkStatusId(
          statusRows.find((status) => status.is_active)?.id ?? "",
        );
      },
    );
  }, [isAdmin]);

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return equipments;
    return equipments.filter(
      (equipment) =>
        equipment.id.toLowerCase().includes(normalizedQuery) ||
        equipment.manufacturer.toLowerCase().includes(normalizedQuery) ||
        (equipment.model ?? "").toLowerCase().includes(normalizedQuery) ||
        equipment.operationalStatus.toLowerCase().includes(normalizedQuery),
    );
  }, [equipments, query]);

  const toggleSelected = (id: string) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    setSelectedIds((current) =>
      current.size === filtered.length
        ? new Set()
        : new Set(filtered.map((equipment) => equipment.id)),
    );
  };

  const applyBulkStatus = async () => {
    if (
      selectedIds.size === 0 ||
      !bulkStatusId ||
      !window.confirm(
        `Alterar a disponibilidade de ${selectedIds.size} equipamento(s)?`,
      )
    ) {
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const selectedEquipments = equipments.filter((equipment) =>
        selectedIds.has(equipment.id),
      );
      await fleetService.applyOperationalUpdates(
        selectedEquipments.map((equipment) => ({
          equipment_id: equipment.internalId!,
          operational_status_id: bulkStatusId,
          status_effective_at: new Date().toISOString(),
          work_order_code: equipment.workOrder ?? null,
          expected_release: equipment.expectedRelease ?? null,
          observations: equipment.observations ?? null,
        })),
      );
      setSelectedIds(new Set());
      await onRefresh();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Não foi possível alterar a disponibilidade.",
      );
    } finally {
      setSaving(false);
    }
  };

  const openCreate = () => {
    setEditing(null);
    setIsCreating(true);
    setForm(emptyForm(statuses[0]?.id ?? ""));
    setError(null);
  };

  const openEdit = (equipment: Equipment) => {
    setEditing(equipment);
    setIsCreating(false);
    setForm({
      originalCode: equipment.id,
      manufacturerText:
        equipment.manufacturer === "Não informado"
          ? ""
          : equipment.manufacturer,
      model: equipment.model ?? "",
      equipmentTypeText: equipment.equipmentType ?? "",
      operationalStatusId:
        statuses.find((item) => item.name === equipment.operationalStatus)
          ?.id ?? "",
      observations: equipment.observations ?? "",
      workOrder: equipment.workOrder ?? "",
      expectedRelease: equipment.expectedRelease ?? "",
      customValues: equipment.customFields ?? {},
    });
    setError(null);
  };

  const saveEquipment = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.operationalStatusId) {
      setError("Selecione um status operacional.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const equipmentId = await fleetService.upsertEquipmentWithFreeText({
        id: isCreating ? null : editing?.internalId,
        originalCode: form.originalCode,
        manufacturerText: form.manufacturerText || null,
        model: form.model || null,
        equipmentTypeText: form.equipmentTypeText || null,
        operationalStatusId: form.operationalStatusId,
        statusEffectiveAt: new Date().toISOString(),
        observations: form.observations || null,
        isActive: true,
      });

      if (form.workOrder) {
        await fleetService.upsertWorkOrder({
          id: editing?.internalWorkOrderId ?? null,
          equipmentId: String(equipmentId),
          code: form.workOrder,
          status: "open",
          openedAt: new Date().toISOString(),
          expectedReleaseAt: null,
          expectedReleaseNote: form.expectedRelease || null,
          observations: form.observations || null,
        });
      } else if (editing?.internalWorkOrderId) {
        await fleetService.clearWorkOrder(editing.internalWorkOrderId);
      }

      await Promise.all(
        customFields.map((field) =>
          fleetService.upsertCustomFieldValue(
            String(equipmentId),
            field.id,
            form.customValues[field.id] ?? "",
          ),
        ),
      );

      setEditing(null);
      setIsCreating(false);
      await onRefresh();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Não foi possível salvar o equipamento.",
      );
    } finally {
      setSaving(false);
    }
  };

  const inactivateEquipment = async (equipment: Equipment) => {
    if (
      !window.confirm(
        `Inativar o equipamento ${equipment.id}? O histórico será preservado.`,
      )
    ) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await fleetService.setEquipmentActive(equipment.internalId!, false);
      await onRefresh();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Não foi possível inativar o equipamento.",
      );
    } finally {
      setSaving(false);
    }
  };

  const createCustomField = async (event: FormEvent) => {
    event.preventDefault();
    if (!customFieldName.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await fleetService.upsertCustomField({
        name: customFieldName,
        isActive: true,
        sortOrder: customFields.length,
      });
      setCustomFieldName("");
      await onRefresh();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Não foi possível criar o campo.",
      );
    } finally {
      setSaving(false);
    }
  };

  const renameCustomField = async (field: CustomField) => {
    const name = window.prompt("Novo nome do campo", field.name);
    if (!name || name.trim() === field.name) return;
    try {
      await fleetService.upsertCustomField({
        id: field.id,
        name,
        isActive: field.is_active,
        sortOrder: field.sort_order,
      });
      await onRefresh();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Não foi possível renomear.",
      );
    }
  };

  const removeCustomField = async (field: CustomField) => {
    if (!window.confirm(`Remover o campo "${field.name}" e seus valores?`)) {
      return;
    }
    try {
      await fleetService.deleteCustomField(field.id);
      await onRefresh();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Não foi possível remover.",
      );
    }
  };

  return (
    <div className="space-y-5">
      <div className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold">
              Cadastro e consulta da frota
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5 tabular-nums">
              Exibindo {filtered.length} de {equipments.length} equipamentos
              ativos no Supabase.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:flex-none">
              <SearchIcon className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar código, fabricante, modelo ou status..."
                className="fi-input pl-9 w-full sm:w-72"
              />
            </div>
            <button
              type="button"
              disabled={filtered.length === 0}
              onClick={() => exportFleetSnapshotExcel(filtered, customFields)}
              className="fi-btn-secondary"
              title="Exporta a fotografia atual dos equipamentos exibidos na tabela"
            >
              <DownloadIcon className="w-3.5 h-3.5" />
              Exportar frota
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={openCreate}
                className="fi-btn-primary"
              >
                <PlusIcon className="w-3.5 h-3.5" />
                Cadastrar equipamento
              </button>
            )}
          </div>
        </div>

        {isAdmin && (
          <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3">
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[var(--surface-card)] border border-[var(--border-subtle)] tabular-nums">
              {selectedIds.size} selecionado(s)
            </span>
            <select
              value={bulkStatusId}
              onChange={(event) => setBulkStatusId(event.target.value)}
              className="fi-input bg-[var(--surface-card)] py-1.5 text-xs"
            >
              {statuses.map((status) => (
                <option key={status.id} value={status.id}>
                  {status.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={selectedIds.size === 0 || saving}
              onClick={() => void applyBulkStatus()}
              className="fi-btn-primary py-1.5 text-xs"
            >
              Alterar disponibilidade
            </button>
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="text-xs font-medium rounded-xl border border-[#D92735]/30 bg-[#D92735]/8 text-[#B51D2A] dark:text-[#F26B76] px-3.5 py-2.5"
          >
            {error}
          </p>
        )}

        <div className="overflow-x-auto rounded-2xl border border-[var(--border-subtle)]">
          <table className="w-full text-sm text-left">
            <thead className="bg-[var(--surface-muted)]">
              <tr className="border-b border-[var(--border-subtle)] text-[11px] uppercase tracking-wider font-semibold text-[var(--text-muted)]">
                {isAdmin && (
                  <th className="py-3 px-3 w-10">
                    <input
                      type="checkbox"
                      checked={
                        filtered.length > 0 &&
                        selectedIds.size === filtered.length
                      }
                      onChange={toggleAll}
                      aria-label="Selecionar todos"
                      className="rounded"
                    />
                  </th>
                )}
                <th className="py-3 px-3">Código</th>
                <th className="py-3 px-3">Fabricante</th>
                <th className="py-3 px-3">Modelo</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Disponibilidade</th>
                <th className="py-3 px-3">Nº OS</th>
                <th className="py-3 px-3">Previsão</th>
                {isAdmin && <th className="py-3 px-3 text-right">Ações</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] bg-[var(--surface-card)]">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={isAdmin ? 9 : 7}
                    className="py-8 px-4 text-center text-sm text-[var(--text-muted)]"
                  >
                    Nenhum equipamento encontrado para a busca informada.
                  </td>
                </tr>
              ) : (
                filtered.map((equipment) => {
                  const config = getStatusVisualConfig(
                    equipment.operationalStatus,
                    equipment.availability,
                  );
                  return (
                    <tr
                      key={equipment.id}
                      onClick={() => onSelectEquipment(equipment.id)}
                      className="hover:bg-[var(--surface-muted)]/75 cursor-pointer transition"
                    >
                      {isAdmin && (
                        <td
                          className="py-3 px-3"
                          onClick={(event) => event.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            checked={selectedIds.has(equipment.id)}
                            onChange={() => toggleSelected(equipment.id)}
                            aria-label={`Selecionar ${equipment.id}`}
                            className="rounded"
                          />
                        </td>
                      )}
                      <td className="py-3 px-3 font-extrabold whitespace-nowrap">
                        {equipment.id}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {equipment.manufacturer}
                      </td>
                      <td className="py-3 px-3 text-[var(--text-muted)] whitespace-nowrap">
                        {equipment.model || "—"}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${config.bgClass} ${config.textClass}`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${config.dotClass}`}
                          />
                          {equipment.operationalStatus}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-xs font-medium whitespace-nowrap">
                        {equipment.availability}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {equipment.workOrder || "—"}
                      </td>
                      <td className="py-3 px-3 text-xs text-[var(--text-muted)] whitespace-nowrap">
                        {equipment.expectedRelease || "—"}
                      </td>
                      {isAdmin && (
                        <td
                          className="py-3 px-3 whitespace-nowrap text-right"
                          onClick={(event) => event.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEdit(equipment)}
                              className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-[#D92735]/10 text-[#B51D2A] dark:text-[#F26B76] hover:bg-[#D92735]/18 transition"
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => void inactivateEquipment(equipment)}
                              className="text-xs font-medium px-2.5 py-1 rounded-lg border border-[var(--border-subtle)] text-[var(--text-muted)] hover:bg-[var(--surface-muted)] transition"
                            >
                              Inativar
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isAdmin && (
        <div className="glass-panel rounded-2xl p-5 space-y-3">
          <div>
            <h4 className="text-sm font-bold">Campos personalizados</h4>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Adicione atributos extras exibidos no cadastro de equipamentos e
              nas exportações Excel.
            </p>
          </div>
          <form onSubmit={createCustomField} className="flex flex-wrap gap-2">
            <input
              value={customFieldName}
              onChange={(event) => setCustomFieldName(event.target.value)}
              placeholder="Nome do novo campo"
              className="fi-input flex-1 min-w-52 max-w-sm"
            />
            <button
              type="submit"
              disabled={saving || !customFieldName.trim()}
              className="fi-btn-secondary"
            >
              <PlusIcon className="w-3.5 h-3.5" />
              Criar campo
            </button>
          </form>
          {customFields.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {customFields.map((field) => (
                <span
                  key={field.id}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-1.5 text-xs"
                >
                  <strong className="font-semibold">{field.name}</strong>
                  <button
                    type="button"
                    onClick={() => void renameCustomField(field)}
                    className="text-[var(--text-muted)] hover:text-[var(--text-primary)] underline-offset-2 hover:underline"
                  >
                    Renomear
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeCustomField(field)}
                    className="text-[#D92735] hover:underline underline-offset-2"
                  >
                    Remover
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {(isCreating || editing) && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs grid place-items-center p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setEditing(null);
              setIsCreating(false);
              setError(null);
            }
          }}
        >
          <form
            onSubmit={saveEquipment}
            className="glass-panel rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
              <div>
                <p className="text-[11px] uppercase tracking-wider font-bold text-[#F07824]">
                  Gestão da frota
                </p>
                <h3 className="text-lg font-extrabold mt-0.5">
                  {isCreating
                    ? "Cadastrar equipamento"
                    : `Editar equipamento ${editing?.id}`}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Fechar"
                onClick={() => {
                  setEditing(null);
                  setIsCreating(false);
                  setError(null);
                }}
                className="p-1.5 rounded-xl border border-[var(--border-subtle)] text-[var(--text-muted)] hover:bg-[var(--surface-muted)] transition"
              >
                <XIcon className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="space-y-1">
                <span className="fi-label">Código original</span>
                <input
                  value={form.originalCode}
                  onChange={(event) =>
                    setForm({ ...form, originalCode: event.target.value })
                  }
                  required
                  className="fi-input w-full"
                />
              </label>
              <label className="space-y-1">
                <span className="fi-label">Fabricante</span>
                <input
                  value={form.manufacturerText}
                  onChange={(event) =>
                    setForm({ ...form, manufacturerText: event.target.value })
                  }
                  className="fi-input w-full"
                  placeholder="Digite o fabricante"
                />
              </label>
              <label className="space-y-1">
                <span className="fi-label">Modelo</span>
                <input
                  value={form.model}
                  onChange={(event) =>
                    setForm({ ...form, model: event.target.value })
                  }
                  className="fi-input w-full"
                />
              </label>
              <label className="space-y-1">
                <span className="fi-label">Tipo</span>
                <input
                  value={form.equipmentTypeText}
                  onChange={(event) =>
                    setForm({ ...form, equipmentTypeText: event.target.value })
                  }
                  className="fi-input w-full"
                  placeholder="Digite o tipo"
                />
              </label>
              <label className="space-y-1">
                <span className="fi-label">Status operacional</span>
                <select
                  value={form.operationalStatusId}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      operationalStatusId: event.target.value,
                    })
                  }
                  required
                  className="fi-input w-full"
                >
                  {statuses.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="fi-label">Nº da OS</span>
                <input
                  value={form.workOrder}
                  onChange={(event) =>
                    setForm({ ...form, workOrder: event.target.value })
                  }
                  className="fi-input w-full"
                />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="fi-label">Previsão de liberação</span>
                <input
                  value={form.expectedRelease}
                  onChange={(event) =>
                    setForm({ ...form, expectedRelease: event.target.value })
                  }
                  className="fi-input w-full"
                  placeholder="Texto ou data"
                />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="fi-label">Observações</span>
                <textarea
                  value={form.observations}
                  onChange={(event) =>
                    setForm({ ...form, observations: event.target.value })
                  }
                  className="fi-input w-full resize-none"
                  rows={3}
                />
              </label>
              {customFields.map((field) => (
                <label key={field.id} className="space-y-1 sm:col-span-2">
                  <span className="fi-label">{field.name}</span>
                  <input
                    value={form.customValues[field.id] ?? ""}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        customValues: {
                          ...form.customValues,
                          [field.id]: event.target.value,
                        },
                      })
                    }
                    className="fi-input w-full"
                  />
                </label>
              ))}
            </div>

            {error && (
              <p
                role="alert"
                className="text-xs font-medium rounded-xl border border-[#D92735]/30 bg-[#D92735]/8 text-[#B51D2A] dark:text-[#F26B76] px-3 py-2"
              >
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setIsCreating(false);
                  setError(null);
                }}
                className="fi-btn-secondary"
              >
                Cancelar
              </button>
              <button type="submit" disabled={saving} className="fi-btn-primary">
                {saving ? "Salvando..." : "Salvar"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default FleetPage;
