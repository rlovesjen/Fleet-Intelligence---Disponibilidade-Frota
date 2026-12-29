import type { AvailabilityStatus, OperationalStatus } from "../../types/fleet";

export function deriveAvailabilityFromStatus(
  status: OperationalStatus | string | undefined | null
): AvailabilityStatus {
  switch (status) {
    case "Liberado":
      return "Disponível";
    case "Em preventiva":
    case "Em corretiva":
    case "No lavador":
    case "Aguardando peça":
      return "Indisponível";
    case "Sem status":
    case "":
    case undefined:
    case null:
    default:
      return "Sem status";
  }
}

export function calculateAvailabilityRate(availableCount: number, totalFleet: number): number {
  if (totalFleet <= 0) return 0;
  return (availableCount / totalFleet) * 100;
}
