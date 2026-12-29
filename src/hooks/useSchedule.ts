import { useEffect, useMemo, useState } from "react";
import { fleetService } from "../services/supabase/fleetService";

export interface ScheduleConfiguration {
  id: string;
  intervalMinutes: number;
  dayStartTime: string;
  dayEndTime: string;
  timezone: string;
  effectiveFrom: string;
}

export interface ScheduleSlot {
  scheduled_for: string;
}

function getErrorMessage(cause: unknown): string {
  return cause instanceof Error
    ? cause.message
    : "Não foi possível carregar o cronograma.";
}

export function useSchedule() {
  const [configuration, setConfiguration] =
    useState<ScheduleConfiguration | null>(null);
  const [slots, setSlots] = useState<ScheduleSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [versions, daySlots] = await Promise.all([
        fleetService.listScheduleVersions(),
        fleetService.getPublicScheduleSlots(
          new Intl.DateTimeFormat("en-CA", {
            timeZone: "America/Sao_Paulo",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
          }).format(new Date()),
        ),
      ]);
      const current = versions.find((version) => version.effective_to === null);
      setConfiguration(
        current
          ? {
              id: current.id,
              intervalMinutes: current.interval_minutes,
              dayStartTime: current.day_start_time,
              dayEndTime: current.day_end_time,
              timezone: current.timezone,
              effectiveFrom: current.effective_from,
            }
          : null,
      );
      setSlots(daySlots);
    } catch (cause) {
      setConfiguration(null);
      setSlots([]);
      setError(getErrorMessage(cause));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const formattedSlots = useMemo(
    () =>
      slots.map((slot) =>
        new Date(slot.scheduled_for).toLocaleTimeString("pt-BR", {
          timeZone: "America/Sao_Paulo",
          hour: "2-digit",
          minute: "2-digit",
        }),
      ),
    [slots],
  );

  return {
    configuration,
    slots,
    formattedSlots,
    loading,
    error,
    reload: load,
  };
}
