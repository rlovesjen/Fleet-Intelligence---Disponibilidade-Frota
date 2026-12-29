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
    id: "schedule",
    label: "Cronograma",
    description: "Configuração dos horários de avaliações",
  },
  {
    id: "analytics",
    label: "Análises",
    description: "Comparativos por fabricante e tendências",
  },
  {
    id: "updates-reports",
    label: "Atualizações e relatórios",
    description: "Histórico de cargas e exportações futuras",
    badge: "Em breve",
  },
  {
    id: "settings",
    label: "Configurações",
    description: "Regras de disponibilidade e mapeamento Excel",
  },
];
