import type { ThemeMode } from "../types/navigation";
import type {
  AvailabilityStatus,
  OperationalStatus as FleetStatus,
} from "../types/fleet";

export const THEME_STORAGE_KEY = "fleet_intel_theme_mode";

export const BRAND_TOKENS = {
  red: "#D92735",
  orange: "#F07824",
  white: "#FFFFFF",
  offWhite: "#F5F4F2",
  graphite: "#252329",
  gray: "#77777F",
  emerald: "#16A34A",
  amber: "#D97706",
  sky: "#0284C7",
} as const;

export const STATUS_VISUAL_CONFIG: Record<
  FleetStatus,
  {
    label: FleetStatus;
    color: string;
    bgClass: string;
    textClass: string;
    dotClass: string;
  }
> = {
  Liberado: {
    label: "Liberado",
    color: "#16A34A",
    bgClass: "bg-emerald-500/15 border-emerald-500/30",
    textClass: "text-emerald-700 dark:text-emerald-300",
    dotClass: "bg-emerald-500",
  },
  "Em preventiva": {
    label: "Em preventiva",
    color: "#F07824",
    bgClass: "bg-[#F07824]/15 border-[#F07824]/35",
    textClass: "text-[#C85A10] dark:text-[#F59A58]",
    dotClass: "bg-[#F07824]",
  },
  "Em corretiva": {
    label: "Em corretiva",
    color: "#D92735",
    bgClass: "bg-[#D92735]/15 border-[#D92735]/35",
    textClass: "text-[#B51D2A] dark:text-[#F26B76]",
    dotClass: "bg-[#D92735]",
  },
  "No lavador": {
    label: "No lavador",
    color: "#0284C7",
    bgClass: "bg-sky-500/15 border-sky-500/30",
    textClass: "text-sky-700 dark:text-sky-300",
    dotClass: "bg-sky-500",
  },
  "Aguardando peça": {
    label: "Aguardando peça",
    color: "#D97706",
    bgClass: "bg-amber-500/15 border-amber-500/30",
    textClass: "text-amber-700 dark:text-amber-300",
    dotClass: "bg-amber-500",
  },
  "Sem status": {
    label: "Sem status",
    color: "#77777F",
    bgClass: "bg-[#77777F]/15 border-[#77777F]/30",
    textClass: "text-[#5C5C63] dark:text-zinc-300",
    dotClass: "bg-[#77777F]",
  },
};

export function getStatusVisualConfig(
  status: string,
  availability?: AvailabilityStatus,
) {
  const known = STATUS_VISUAL_CONFIG[status as FleetStatus];
  if (known) return known;

  if (availability === "Disponível") {
    return {
      label: status as FleetStatus,
      color: "#16A34A",
      bgClass: "bg-emerald-500/15 border-emerald-500/30",
      textClass: "text-emerald-700 dark:text-emerald-300",
      dotClass: "bg-emerald-500",
    };
  }
  if (availability === "Indisponível") {
    return {
      label: status as FleetStatus,
      color: "#F07824",
      bgClass: "bg-[#F07824]/15 border-[#F07824]/35",
      textClass: "text-[#C85A10] dark:text-[#F59A58]",
      dotClass: "bg-[#F07824]",
    };
  }
  return {
    label: status as FleetStatus,
    color: "#77777F",
    bgClass: "bg-[#77777F]/15 border-[#77777F]/30",
    textClass: "text-[#5C5C63] dark:text-zinc-300",
    dotClass: "bg-[#77777F]",
  };
}

export const DEFAULT_THEME: ThemeMode = "light";
