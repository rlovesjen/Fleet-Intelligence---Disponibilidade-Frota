import { useEffect, useMemo, useState, type FormEvent } from "react";
import { STATUS_VISUAL_CONFIG } from "../config/theme";
import {
  fleetService,
  type CustomField,
} from "../services/supabase/fleetService";
import type { Equipment, OperationalStatus } from "../types/fleet";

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
    void Promise.all([
      fleetService.listOperationalStatuses(),
    ]).then(([statusRows]) => {
      setStatuses(statusRows);
      setBulkStatusId(statusRows.find((status) => status.is_active)?.id ?? "");
    });
  }, [isAdmin]);

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return equipments;
    return equipments.filter(
      (equipment) =>
        equipment.id.toLowerCase().includes(normalizedQuery) ||
        equipment.manufacturer.toLowerCase().includes(normalizedQuery) ||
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
        equipment.manufacturer === "Não informado" ? "" : equipment.manufacturer,
      model: equipment.model ?? "",
      equipmentTypeText: equipment.equipmentType ?? "",
      operationalStatusId:
        statuses.find((item) => item.name === equipment.operationalStatus)?.id ?? "",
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
          openedAt: editing?.internalWorkOrderId
            ? new Date().toISOString()
            : new Date().toISOString(),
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
      setError(cause instanceof Error ? cause.message : "Não foi possível renomear.");
    }
  };

  const removeCustomField = async (field: CustomField) => {
    if (!window.confirm(`Remover o campo "${field.name}" e seus valores?`)) return;
    try {
      await fleetService.deleteCustomField(field.id);
      await onRefresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível remover.");
    }
  };

  return (
    <div className="glass-panel rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold">Cadastro e consulta da frota</h3>
          <p className="text-xs text-[var(--text-muted)]">
            {equipments.length} equipamentos carregados do Supabase.
          </p>
        </div>
        <div className="flex gap-2">
          {isAdmin && (
            <button
              type="button"
              onClick={openCreate}
              className="px-3.5 py-2 rounded-xl text-sm font-semibold bg-[#D92735] text-white"
            >
              Cadastrar equipamento
            </button>
          )}
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar por código, fabricante ou status..."
            className="px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] text-sm w-full sm:w-72"
          />
        </div>
      </div>

      {isAdmin && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-subtle)] p-3">
          <span className="text-sm font-semibold">
            {selectedIds.size} selecionado(s)
          </span>
          <select
            value={bulkStatusId}
            onChange={(event) => setBulkStatusId(event.target.value)}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2 text-sm"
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
            className="px-3 py-2 rounded-xl text-sm font-semibold bg-[#D92735] text-white disabled:opacity-40"
          >
            Alterar disponibilidade
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-[#D92735]">
          {error}
        </p>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] text-xs uppercase text-[var(--text-muted)]">
              {isAdmin && (
                <th className="py-2.5 px-3">
                  <input
                    type="checkbox"
                    checked={filtered.length > 0 && selectedIds.size === filtered.length}
                    onChange={toggleAll}
                    aria-label="Selecionar todos"
                  />
                </th>
              )}
              <th className="py-2.5 px-3">Código</th>
              <th className="py-2.5 px-3">Fabricante</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3">Disponibilidade</th>
              <th className="py-2.5 px-3">Nº OS</th>
              <th className="py-2.5 px-3">Previsão</th>
              {isAdmin && <th className="py-2.5 px-3">Ações</th>}
            </tr>
          </thead>
          <tbody className="divide-y border-[var(--border-subtle)]">
            {filtered.map((equipment) => {
              const config = STATUS_VISUAL_CONFIG[equipment.operationalStatus];
              return (
                <tr
                  key={equipment.id}
                  onClick={() => onSelectEquipment(equipment.id)}
                  className="hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer"
                >
                  {isAdmin && (
                    <td className="py-2.5 px-3" onClick={(event) => event.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selectedIds.has(equipment.id)}
                        onChange={() => toggleSelected(equipment.id)}
                        aria-label={`Selecionar ${equipment.id}`}
                      />
                    </td>
                  )}
                  <td className="py-2.5 px-3 font-bold">{equipment.id}</td>
                  <td className="py-2.5 px-3">{equipment.manufacturer}</td>
                  <td className="py-2.5 px-3">
                    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${config.textClass}`}>
                      <span className={`w-2 h-2 rounded-full ${config.dotClass}`} />
                      {equipment.operationalStatus}
                    </span>
                  </td>
                  <td className="py-2.5 px-3">{equipment.availability}</td>
                  <td className="py-2.5 px-3">{equipment.workOrder || "—"}</td>
                  <td className="py-2.5 px-3">{equipment.expectedRelease || "—"}</td>
                  {isAdmin && (
                    <td className="py-2.5 px-3" onClick={(event) => event.stopPropagation()}>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(equipment)}
                          className="text-sm font-semibold text-[#D92735]"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => void inactivateEquipment(equipment)}
                          className="text-sm text-[var(--text-muted)]"
                        >
                          Inativar
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {isAdmin && (
        <div className="border-t border-[var(--border-subtle)] pt-4 space-y-3">
          <h4 className="text-sm font-bold">Campos personalizados</h4>
          <form onSubmit={createCustomField} className="flex gap-2">
            <input
              value={customFieldName}
              onChange={(event) => setCustomFieldName(event.target.value)}
              placeholder="Nome do campo"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={saving}
              className="px-3 py-2 rounded-xl text-sm font-semibold border border-[var(--border-subtle)]"
            >
              Criar campo
            </button>
          </form>
          <div className="flex flex-wrap gap-2">
            {customFields.map((field) => (
              <span
                key={field.id}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-sm"
              >
                {field.name}
                <button type="button" onClick={() => void renameCustomField(field)}>Renomear</button>
                <button type="button" onClick={() => void removeCustomField(field)}>Remover</button>
              </span>
            ))}
          </div>
        </div>
      )}

      {(isCreating || editing) && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm grid place-items-center p-4">
          <form
            onSubmit={saveEquipment}
            className="glass-panel rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <h3 className="text-lg font-bold">
              {isCreating ? "Cadastrar equipamento" : `Editar ${editing?.id}`}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-sm">
                Código original
                <input
                  value={form.originalCode}
                  onChange={(event) => setForm({ ...form, originalCode: event.target.value })}
                  required
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2"
                />
              </label>
              <label className="text-sm">
                Fabricante
                <input
                  value={form.manufacturerText}
                  onChange={(event) => setForm({ ...form, manufacturerText: event.target.value })}
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2"
                  placeholder="Digite o fabricante"
                />
              </label>
              <label className="text-sm">
                Modelo
                <input
                  value={form.model}
                  onChange={(event) => setForm({ ...form, model: event.target.value })}
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2"
                />
              </label>
              <label className="text-sm">
                Tipo
                <input
                  value={form.equipmentTypeText}
                  onChange={(event) => setForm({ ...form, equipmentTypeText: event.target.value })}
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2"
                  placeholder="Digite o tipo"
                />
              </label>
              <label className="text-sm">
                Status operacional
                <select
                  value={form.operationalStatusId}
                  onChange={(event) => setForm({ ...form, operationalStatusId: event.target.value })}
                  required
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2"
                >
                  {statuses.map((item) => (
                    <option key={item.id} value={item.id}>{item.name}</option>
                  ))}
                </select>
              </label>
              <label className="text-sm">
                Nº da OS
                <input
                  value={form.workOrder}
                  onChange={(event) => setForm({ ...form, workOrder: event.target.value })}
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2"
                />
              </label>
              <label className="text-sm">
                Previsão de liberação
                <input
                  value={form.expectedRelease}
                  onChange={(event) => setForm({ ...form, expectedRelease: event.target.value })}
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2"
                  placeholder="Texto ou data"
                />
              </label>
              <label className="text-sm sm:col-span-2">
                Observações
                <textarea
                  value={form.observations}
                  onChange={(event) => setForm({ ...form, observations: event.target.value })}
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2"
                  rows={3}
                />
              </label>
              {customFields.map((field) => (
                <label key={field.id} className="text-sm sm:col-span-2">
                  {field.name}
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
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2"
                  />
                </label>
              ))}
            </div>
            {error && <p role="alert" className="text-sm text-[#D92735]">{error}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setIsCreating(false);
                  setError(null);
                }}
                className="px-4 py-2 rounded-xl border border-[var(--border-subtle)]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-xl bg-[#D92735] text-white font-semibold disabled:opacity-40"
              >
                Salvar
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
