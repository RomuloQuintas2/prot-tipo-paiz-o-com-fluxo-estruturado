export type PlanId = "annual" | "forever";

export interface Plan {
  id: PlanId;
  label: string;
  price: string;
  duration: string;
  photoSlots: string[];
  features: string[];
  hasMusic: boolean;
}

export const PLANS: Record<PlanId, Plan> = {
  annual: {
    id: "annual",
    label: "1 ano",
    price: "R$ 29",
    duration: "Página ativa por 1 ano",
    photoSlots: ["Foto"],
    features: [
      "Contador desde o nascimento dele(a)",
      "1 foto",
      "Mensagem livre de agradecimento",
      "Sem música",
    ],
    hasMusic: false,
  },
  forever: {
    id: "forever",
    label: "Para sempre",
    price: "R$ 49",
    duration: "Página vitalícia",
    photoSlots: ["Criança", "Adolescente", "Adulto"],
    features: [
      "Contador desde o nascimento dele(a)",
      "3 fotos: criança, adolescente e adulto",
      "Mensagem livre de agradecimento",
      "1 música do YouTube",
    ],
    hasMusic: true,
  },
};
