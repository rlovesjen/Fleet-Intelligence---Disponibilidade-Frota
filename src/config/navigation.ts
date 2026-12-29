import type { NavItemConfig } from "../types/navigation";

export const NAVIGATION_ITEMS: NavItemConfig[] = [
  {
    id: "overview",
    label: "Visão geral",
    description: "Disponibilidade em tempo real e Fleet Map",
  },
  {
    id: "fleet",
    label: "Frota",
    description: "Cadastro e inspeção individual de equipamentos",
  },
  {
    id: "analytics",
    label: "Análises",
    description: "Indicadores, comparativos e relatórios gerenciais em PDF e Excel",
  },
  {
    id: "updates-reports",
    label: "Atualizações e relatórios",
    description: "Histórico de alterações de status dos equipamentos",
  },
  {
    id: "settings",
    label: "Configurações",
    description: "Regras de disponibilidade e mapeamento Excel",
  },
];
