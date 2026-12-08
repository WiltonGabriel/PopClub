/**
 * Definições canônicas de Combos e Promoções adicionais baseados nos produtos
 * já existentes do cardápio Pop Shake.
 *
 * Mantém-se na camada de domínio (sem dependências de Prisma/HTTP) para ser
 * reutilizado pelo seed inicial, pelo script idempotente de atualização e
 * pelos testes automatizados.
 */

export const CUTLERY_ITEM_NAME = "Colher reforçada descartável";
export const CUTLERY_UNIT_PRICE = 0.98;
export const MILLISECONDS_PER_DAY = 86_400_000;

export interface ComboComponentSpec {
  productName: string;
  quantity: number;
}

export interface ComboCutleryGroupSpec {
  groupName: string;
  description: string;
  maxQuantity: number;
}

export interface DefaultComboDefinition {
  name: string;
  description: string;
  price: number;
  servesText: string;
  imageUrl: string;
  isHighlight: boolean;
  badgeKey: "destaque" | "mais_vendido" | "promo" | null;
  items: readonly ComboComponentSpec[];
  cutleryGroup?: ComboCutleryGroupSpec;
}

export interface DefaultPromotionDefinition {
  productName: string;
  title: string;
  badge: string;
  description: string;
  gradientStart: string;
  gradientEnd: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  offsetStartDays: number;
  durationDays: number;
  showDuration: boolean;
  urgencyType: "date" | "day" | "session";
  durationDisplay: string[];
  autoBanner: boolean;
  showScarcity: boolean;
  showProgressBar: boolean;
  scarcityInitial?: number;
  scarcitySold?: number;
  scarcityUnits?: number;
}

export interface ComboSavingsSummary {
  individualTotal: number;
  comboPrice: number;
  savingsAmount: number;
  savingsPercent: number;
  isDiscounted: boolean;
}

export const DEFAULT_EXTRA_COMBOS: readonly DefaultComboDefinition[] = [
  {
    name: "Combo Dupla de Shakes (Ovomaltine + Oreo)",
    description:
      "Dois Milk Shakes artesanais de 300ml: 1 Ovomaltine Crocante + 1 Oreo & Cookies com desconto especial de dupla!",
    price: 36.9,
    servesText: "Serve 2 pessoas",
    imageUrl:
      "https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=600&q=80",
    isHighlight: false,
    badgeKey: "promo",
    items: [
      { productName: "Milk Shake Ovomaltine Crocante", quantity: 1 },
      { productName: "Milk Shake Oreo & Cookies", quantity: 1 },
    ],
  },
  {
    name: "Combo Trio Pop (3 Copos de 300ml)",
    description:
      "Três copos de 300ml com montagens totalmente independentes! Ideal para dividir com os amigos escolhendo até 4 adicionais grátis em cada.",
    price: 56.9,
    servesText: "Serve 3 pessoas",
    imageUrl:
      "https://images.unsplash.com/photo-1590080875515-8a3a8dc5735e?auto=format&fit=crop&w=600&q=80",
    isHighlight: false,
    badgeKey: "mais_vendido",
    items: [{ productName: "Copo 300ml Tradicional", quantity: 3 }],
    cutleryGroup: {
      groupName: "Talheres do Combo Trio Pop (0 a 3 colheres)",
      description:
        "Selecione quantas colheres reforçadas precisa para o trio (R$ 0,98 cada)",
      maxQuantity: 3,
    },
  },
  {
    name: "Combo Noite Gourmet (1 Roleta M + 2 Casquinhas)",
    description:
      "1 Roleta Gourmet M (G800ml) com divisórias recheadas + 2 Casquinhas Simples (1 Bola) para completar a sobremesa da família.",
    price: 71.9,
    servesText: "Serve 3 a 4 pessoas",
    imageUrl:
      "https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=600&q=80",
    isHighlight: true,
    badgeKey: "destaque",
    items: [
      { productName: "Roleta Gourmet M (G800ml)", quantity: 1 },
      { productName: "Casquinha Simples (1 Bola)", quantity: 2 },
    ],
    cutleryGroup: {
      groupName: "Talheres do Combo Noite Gourmet (0 a 3 colheres)",
      description:
        "Selecione quantas colheres reforçadas precisa para a roleta (R$ 0,98 cada)",
      maxQuantity: 3,
    },
  },
  {
    name: "Combo Garrafa & Shake (1 Garrafa 500ml + 1 Shake Morango)",
    description:
      "Praticidade e cremosidade: 1 Garrafa de Açaí 500ml batido na hora + 1 Milk Shake Morango Silvestre.",
    price: 47.9,
    servesText: "Serve 2 pessoas",
    imageUrl:
      "https://images.unsplash.com/photo-1579954115545-a95591f28bfc?auto=format&fit=crop&w=600&q=80",
    isHighlight: false,
    badgeKey: "promo",
    items: [
      { productName: "Garrafa 500ml", quantity: 1 },
      { productName: "Milk Shake Morango Silvestre", quantity: 1 },
    ],
  },
];

export const DEFAULT_EXTRA_PROMOTIONS: readonly DefaultPromotionDefinition[] = [
  {
    productName: "Marmita 1000ml (1 Litro)",
    title: "Marmita 1 Litro em Super Oferta!",
    badge: "20% OFF",
    description:
      "Garanta 20% de desconto na Marmita 1000ml com até 6 adicionais tradicionais grátis.",
    gradientStart: "#7C3AED",
    gradientEnd: "#4C1D95",
    discountType: "percentage",
    discountValue: 20,
    offsetStartDays: 1,
    durationDays: 25,
    showDuration: true,
    urgencyType: "date",
    durationDisplay: [
      "Data e Hora Limite Claras",
      "Contador de Estoque Limitado",
    ],
    autoBanner: true,
    showScarcity: true,
    showProgressBar: true,
    scarcityInitial: 15,
    scarcitySold: 4,
    scarcityUnits: 11,
  },
  {
    productName: "Pote 1 Litro Puro",
    title: "Festival Pote 1 Litro Açaí Puro",
    badge: "OFERTA PURO",
    description:
      "1 Litro de açaí artesanal puro de R$ 47,90 por apenas R$ 39,90 por tempo limitado!",
    gradientStart: "#9333EA",
    gradientEnd: "#581C87",
    discountType: "fixed",
    discountValue: 39.9,
    offsetStartDays: 1,
    durationDays: 20,
    showDuration: true,
    urgencyType: "date",
    durationDisplay: ["Data e Hora Limite Claras"],
    autoBanner: true,
    showScarcity: false,
    showProgressBar: false,
  },
  {
    productName: "Milk Shake Paçoca com Caramelo",
    title: "Semana do Shake Paçoca & Caramelo",
    badge: "15% OFF",
    description:
      "Aproveite 15% de desconto no Milk Shake de Paçoca com cobertura de caramelo toffee.",
    gradientStart: "#C026D3",
    gradientEnd: "#86198F",
    discountType: "percentage",
    discountValue: 15,
    offsetStartDays: 1,
    durationDays: 15,
    showDuration: true,
    urgencyType: "date",
    durationDisplay: [
      "Data e Hora Limite Claras",
      "Contador de Estoque Limitado",
    ],
    autoBanner: true,
    showScarcity: true,
    showProgressBar: true,
    scarcityInitial: 20,
    scarcitySold: 7,
    scarcityUnits: 13,
  },
  {
    productName: "Cascão Trufado (2 Bolas)",
    title: "Cascão Trufado com Preço Especial",
    badge: "TRUFADO OFF",
    description:
      "Cascão artesanal com borda trufada e 2 bolas de sorvete de R$ 16,90 por R$ 13,90!",
    gradientStart: "#DB2777",
    gradientEnd: "#9D174D",
    discountType: "fixed",
    discountValue: 13.9,
    offsetStartDays: 1,
    durationDays: 18,
    showDuration: true,
    urgencyType: "date",
    durationDisplay: ["Data e Hora Limite Claras"],
    autoBanner: true,
    showScarcity: false,
    showProgressBar: false,
  },
  {
    productName: "Copo 700ml (Giga)",
    title: "Copo Giga 700ml com Desconto Imperdível",
    badge: "GIGA OFF",
    description:
      "O gigante de 700ml com 5 adicionais grátis de R$ 46,90 por apenas R$ 38,90!",
    gradientStart: "#6D28D9",
    gradientEnd: "#3B0764",
    discountType: "fixed",
    discountValue: 38.9,
    offsetStartDays: 1,
    durationDays: 14,
    showDuration: true,
    urgencyType: "date",
    durationDisplay: [
      "Data e Hora Limite Claras",
      "Contador de Estoque Limitado",
    ],
    autoBanner: true,
    showScarcity: true,
    showProgressBar: true,
    scarcityInitial: 10,
    scarcitySold: 3,
    scarcityUnits: 7,
  },
];

function roundCurrency(value: number): number {
  return Number(Math.max(0, value).toFixed(2));
}

/**
 * Calcula a economia real de um combo em relação à soma avulsa dos itens que o compõem.
 */
export function calculateComboSavings(
  comboPrice: number,
  components: ReadonlyArray<{ price: number; quantity: number }>
): ComboSavingsSummary {
  const individualTotal = roundCurrency(
    components.reduce((sum, item) => sum + item.price * item.quantity, 0)
  );
  const safeComboPrice = roundCurrency(comboPrice);
  const savingsAmount = roundCurrency(
    Math.max(0, individualTotal - safeComboPrice)
  );
  const savingsPercent =
    individualTotal > 0
      ? Math.round((savingsAmount / individualTotal) * 100)
      : 0;

  return {
    individualTotal,
    comboPrice: safeComboPrice,
    savingsAmount,
    savingsPercent,
    isDiscounted: safeComboPrice > 0 && safeComboPrice < individualTotal,
  };
}

/**
 * Constrói janela temporal (startsAt / expiresAt) relativa a uma data de referência.
 */
export function buildPromotionWindow(
  referenceDate: Date,
  offsetStartDays: number,
  durationDays: number
): { startsAt: Date; expiresAt: Date } {
  const baseMs = referenceDate.getTime();
  return {
    startsAt: new Date(baseMs - offsetStartDays * MILLISECONDS_PER_DAY),
    expiresAt: new Date(baseMs + durationDays * MILLISECONDS_PER_DAY),
  };
}
