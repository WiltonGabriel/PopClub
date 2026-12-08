import { describe, expect, it, vi } from "vitest";
import {
  buildPromotionWindow,
  calculateComboSavings,
  DEFAULT_EXTRA_COMBOS,
  DEFAULT_EXTRA_PROMOTIONS,
} from "@/domain/catalog/defaultCombosAndPromotions";
import { PromotionDomainService } from "@/domain/services/PromotionDomainService";
import { createPromotionSchema } from "@/lib/validations/promotion";
import { seedCatalogCombosAndPromotions } from "@/services/catalogSeedExtrasService";

const BASE_CATALOG_PRICES: Record<string, number> = {
  "Copo 300ml Tradicional": 21.9,
  "Copo 400ml Tradicional": 25.9,
  "Copo Pop 500ml Turbinado": 39.99,
  "Copo 700ml (Giga)": 46.9,
  "Marmita 500ml (P)": 42.0,
  "Marmita 750ml (M)": 55.0,
  "Marmita 1000ml (1 Litro)": 69.9,
  "Roleta Gourmet P (G540ml)": 50.0,
  "Roleta Gourmet M (G800ml)": 68.0,
  "Garrafinha 300ml": 30.99,
  "Garrafa 500ml": 36.0,
  "Milk Shake Ovomaltine Crocante": 21.0,
  "Milk Shake Ninho com Nutella 500ml": 29.9,
  "Milk Shake Morango Silvestre": 20.0,
  "Milk Shake Paçoca com Caramelo": 21.0,
  "Milk Shake Oreo & Cookies": 22.0,
  "Casquinha Simples (1 Bola)": 7.5,
  "Cascão Trufado (2 Bolas)": 16.9,
  "Cascão Especial (3 Bolas)": 22.0,
  "Pote de Sorvete Artesanal 500ml": 26.0,
  "Pote de Sorvete Artesanal 1 Litro": 44.9,
  "Pote 500ml Puro": 28.9,
  "Pote 1 Litro Puro": 47.9,
  "Balde 2 Litros Puro": 85.0,
};

describe("Catálogo: Combos e Promoções Adicionais (Domínio)", () => {
  it("todos os combos extras referenciam produtos existentes e oferecem desconto real", () => {
    expect(DEFAULT_EXTRA_COMBOS.length).toBeGreaterThanOrEqual(4);

    for (const combo of DEFAULT_EXTRA_COMBOS) {
      const totalUnits = combo.items.reduce((acc, item) => acc + item.quantity, 0);
      expect(totalUnits).toBeGreaterThanOrEqual(2);

      const components = combo.items.map((item) => {
        const unitPrice = BASE_CATALOG_PRICES[item.productName];
        expect(unitPrice, `Produto ausente no catálogo: ${item.productName}`).toBeDefined();
        return { price: unitPrice, quantity: item.quantity };
      });

      const savings = calculateComboSavings(combo.price, components);
      expect(savings.isDiscounted).toBe(true);
      expect(savings.savingsAmount).toBeGreaterThan(0);
      expect(savings.savingsPercent).toBeGreaterThanOrEqual(10);

      if (combo.cutleryGroup) {
        expect(combo.cutleryGroup.maxQuantity).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it("todas as promoções extras referenciam produtos distintos e produzem preço promocional válido", () => {
    const fixedNow = new Date("2026-12-08T18:00:00.000Z");
    const targetNames = new Set<string>();

    expect(DEFAULT_EXTRA_PROMOTIONS.length).toBeGreaterThanOrEqual(5);

    for (const promo of DEFAULT_EXTRA_PROMOTIONS) {
      expect(targetNames.has(promo.productName)).toBe(false);
      targetNames.add(promo.productName);

      const basePrice = BASE_CATALOG_PRICES[promo.productName];
      expect(basePrice, `Produto ausente no catálogo: ${promo.productName}`).toBeDefined();

      const pricing = PromotionDomainService.calculatePromotionPricing(
        basePrice,
        promo.discountType,
        promo.discountValue
      );
      expect(pricing.isPromotional).toBe(true);
      expect(pricing.finalPrice).toBeLessThan(pricing.originalPrice);
      expect(pricing.discountAmount).toBeGreaterThan(0);

      const { startsAt, expiresAt } = buildPromotionWindow(
        fixedNow,
        promo.offsetStartDays,
        promo.durationDays
      );

      const visibility = PromotionDomainService.getPromotionVisibilityStatus(
        {
          isActive: true,
          startsAt,
          expiresAt,
          scarcityType: "strategic",
          scarcityUnits: promo.scarcityUnits ?? null,
          product: { isAvailable: true, stock: 10, deletedAt: null },
        },
        fixedNow
      );
      expect(visibility.isVisiblePublicly).toBe(true);
      expect(visibility.status).toBe("active");

      const schemaResult = createPromotionSchema.safeParse({
        title: promo.title,
        badge: promo.badge,
        description: promo.description,
        gradientStart: promo.gradientStart,
        gradientEnd: promo.gradientEnd,
        discountType: promo.discountType,
        discountValue: promo.discountValue,
        isActive: true,
        startsAt,
        expiresAt,
        showDuration: promo.showDuration,
        durationDisplay: promo.durationDisplay,
        productId: "prod-mock-id",
        autoBanner: promo.autoBanner,
        showScarcity: promo.showScarcity,
        scarcityUnits: promo.scarcityUnits ?? null,
        scarcityInitial: promo.scarcityInitial ?? null,
        scarcitySold: promo.scarcitySold ?? 0,
        showProgressBar: promo.showProgressBar,
        urgencyType: promo.urgencyType,
      });
      expect(schemaResult.success).toBe(true);
    }
  });
});

describe("seedCatalogCombosAndPromotions (Idempotência e Orquestração)", () => {
  function createMockPrisma(options?: {
    existingCombos?: string[];
    existingPromoTitles?: string[];
    hasComboCategory?: boolean;
  }) {
    const existingProducts = Object.keys(BASE_CATALOG_PRICES).map((name, idx) => ({
      id: `prod-${idx + 1}`,
      name,
    }));

    for (const comboName of options?.existingCombos ?? []) {
      existingProducts.push({ id: `combo-existing-${comboName}`, name: comboName });
    }

    const existingPromotions = (options?.existingPromoTitles ?? []).map((title, idx) => ({
      title,
      productId: `other-prod-${idx}`,
      isActive: true,
    }));

    let createdCount = 0;

    const tx = {
      product: {
        create: vi.fn(async ({ data }: { data: { name: string } }) => {
          createdCount++;
          return { id: `created-combo-${createdCount}`, name: data.name };
        }),
      },
      comboItem: {
        createMany: vi.fn(async () => ({ count: 1 })),
      },
      addonGroup: {
        create: vi.fn(async () => ({ id: `addon-group-${createdCount}` })),
      },
      productAddonGroup: {
        create: vi.fn(async () => ({ id: `prod-addon-${createdCount}` })),
      },
    };

    return {
      category: {
        findFirst: vi.fn(async () =>
          options?.hasComboCategory === false
            ? null
            : { id: "cat-combos", name: "⚡ Combos PopClub" }
        ),
      },
      cardBadge: {
        findMany: vi.fn(async () => [
          { id: "badge-1", text: "Destaque" },
          { id: "badge-2", text: "Mais Pedido" },
          { id: "badge-3", text: "Super Promoção" },
        ]),
      },
      product: {
        findMany: vi.fn(async () => existingProducts),
      },
      promotion: {
        findMany: vi.fn(async () => existingPromotions),
        create: vi.fn(async ({ data }: { data: { title: string } }) => ({
          id: `promo-${data.title}`,
        })),
      },
      $transaction: vi.fn(async (cb: (client: typeof tx) => Promise<void>) => cb(tx)),
      _tx: tx,
    };
  }

  it("cria todos os combos e promoções extras quando ainda não existem", async () => {
    const mockPrisma = createMockPrisma();
    const summary = await seedCatalogCombosAndPromotions(
      mockPrisma as never,
      new Date("2026-12-08T18:00:00.000Z")
    );

    expect(summary.combosCreated).toBe(DEFAULT_EXTRA_COMBOS.length);
    expect(summary.combosSkipped).toBe(0);
    expect(summary.promotionsCreated).toBe(DEFAULT_EXTRA_PROMOTIONS.length);
    expect(summary.promotionsSkipped).toBe(0);
    expect(summary.missingDependencies).toEqual([]);
    expect(mockPrisma.promotion.create).toHaveBeenCalledTimes(DEFAULT_EXTRA_PROMOTIONS.length);
  });

  it("ignora combos e promoções já existentes para garantir idempotência", async () => {
    const mockPrisma = createMockPrisma({
      existingCombos: DEFAULT_EXTRA_COMBOS.map((c) => c.name),
      existingPromoTitles: DEFAULT_EXTRA_PROMOTIONS.map((p) => p.title),
    });

    const summary = await seedCatalogCombosAndPromotions(mockPrisma as never);

    expect(summary.combosCreated).toBe(0);
    expect(summary.combosSkipped).toBe(DEFAULT_EXTRA_COMBOS.length);
    expect(summary.promotionsCreated).toBe(0);
    expect(summary.promotionsSkipped).toBe(DEFAULT_EXTRA_PROMOTIONS.length);
    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    expect(mockPrisma.promotion.create).not.toHaveBeenCalled();
  });

  it("retorna dependência ausente quando categoria de combos não existe", async () => {
    const mockPrisma = createMockPrisma({ hasComboCategory: false });

    const summary = await seedCatalogCombosAndPromotions(mockPrisma as never);

    expect(summary.combosCreated).toBe(0);
    expect(summary.promotionsCreated).toBe(0);
    expect(summary.missingDependencies).toContain("Categoria combos-popclub");
  });
});
