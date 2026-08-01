export type PlanId = "annual" | "forever";

// Valor de `orders.plano` no Supabase — não é o mesmo texto do PlanId interno.
export type PlanDbValue = "1-ano" | "para-sempre";

export interface Plan {
  id: PlanId;
  dbValue: PlanDbValue;
  label: string;
  price: string;
  priceCents: number;
  abacatepayProductId: string;
  duration: string;
  photoSlots: string[];
  features: string[];
  hasMusic: boolean;
}

export const PLANS: Record<PlanId, Plan> = {
  annual: {
    id: "annual",
    dbValue: "1-ano",
    label: "1 ano",
    price: "R$ 29",
    priceCents: 2900,
    abacatepayProductId: "prod_WQ2GwmnMEPKK1sETJJFpeDaN",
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
    dbValue: "para-sempre",
    label: "Para sempre",
    price: "R$ 49",
    priceCents: 4900,
    abacatepayProductId: "prod_Uy6jbTLsUSrMrjfbE5pEmkAA",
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

export function planByDbValue(value: string): Plan | undefined {
  return Object.values(PLANS).find((p) => p.dbValue === value);
}
