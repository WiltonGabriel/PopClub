import { PrismaClient } from "@prisma/client";
import {
  buildPromotionWindow,
  CUTLERY_ITEM_NAME,
  CUTLERY_UNIT_PRICE,
  DEFAULT_EXTRA_COMBOS,
  DEFAULT_EXTRA_PROMOTIONS,
  DefaultComboDefinition,
} from "@/domain/catalog/defaultCombosAndPromotions";

export interface CatalogExtrasSeedSummary {
  combosCreated: number;
  combosSkipped: number;
  promotionsCreated: number;
  promotionsSkipped: number;
  missingDependencies: string[];
}

const COMBO_CATEGORY_SLUG = "combos-popclub";
const CUTLERY_SORT_ORDER = 99;

async function resolveBadgeMap(prisma: PrismaClient): Promise<Record<string, string>> {
  const badges = await prisma.cardBadge.findMany({
    select: { id: true, text: true },
  });

  const badgeMap: Record<string, string> = {};
  for (const badge of badges) {
    const normalized = badge.text.toLowerCase();
    if (normalized.includes("destaque")) badgeMap.destaque = badge.id;
    if (normalized.includes("mais pedido")) badgeMap.mais_vendido = badge.id;
    if (normalized.includes("promo")) badgeMap.promo = badge.id;
  }
  return badgeMap;
}

async function createSingleCombo(
  prisma: PrismaClient,
  comboDef: DefaultComboDefinition,
  productByName: Map<string, { id: string }>,
  comboCategory: { id: string; name: string },
  badgeMap: Record<string, string>
): Promise<boolean> {
  const resolvedItems = comboDef.items.map((item) => ({
    product: productByName.get(item.productName),
    productName: item.productName,
    quantity: item.quantity,
  }));

  if (resolvedItems.some((item) => !item.product)) {
    return false;
  }

  const cardBadgeId = comboDef.badgeKey ? badgeMap[comboDef.badgeKey] ?? null : null;

  await prisma.$transaction(async (tx) => {
    const createdCombo = await tx.product.create({
      data: {
        name: comboDef.name,
        description: comboDef.description,
        price: comboDef.price,
        isHighlight: comboDef.isHighlight,
        isCombo: true,
        servesText: comboDef.servesText,
        categoryId: comboCategory.id,
        category: comboCategory.name,
        imageUrl: comboDef.imageUrl,
        cardBadgeId,
      },
    });

    await tx.comboItem.createMany({
      data: resolvedItems.map((item) => ({
        comboId: createdCombo.id,
        productId: item.product!.id,
        quantity: item.quantity,
      })),
    });

    if (comboDef.cutleryGroup) {
      const cutleryGroup = await tx.addonGroup.create({
        data: {
          name: comboDef.cutleryGroup.groupName,
          description: comboDef.cutleryGroup.description,
          minQuantity: 0,
          maxQuantity: comboDef.cutleryGroup.maxQuantity,
          freeQuantity: 0,
          isRequired: false,
          allowItemQuantity: true,
          sortOrder: CUTLERY_SORT_ORDER,
          items: {
            create: [
              {
                name: CUTLERY_ITEM_NAME,
                price: CUTLERY_UNIT_PRICE,
                sortOrder: 1,
              },
            ],
          },
        },
      });

      await tx.productAddonGroup.create({
        data: {
          productId: createdCombo.id,
          groupId: cutleryGroup.id,
          sortOrder: CUTLERY_SORT_ORDER,
        },
      });
    }

    productByName.set(createdCombo.name, { id: createdCombo.id });
  });

  return true;
}

/**
 * Aplica de forma idempotente os combos e promoções adicionais baseados nos
 * produtos já existentes no catálogo.
 */
export async function seedCatalogCombosAndPromotions(
  prisma: PrismaClient,
  referenceDate: Date = new Date()
): Promise<CatalogExtrasSeedSummary> {
  const summary: CatalogExtrasSeedSummary = {
    combosCreated: 0,
    combosSkipped: 0,
    promotionsCreated: 0,
    promotionsSkipped: 0,
    missingDependencies: [],
  };

  const comboCategory = await prisma.category.findFirst({
    where: {
      OR: [
        { slug: COMBO_CATEGORY_SLUG },
        { name: { contains: "Combos", mode: "insensitive" } },
      ],
    },
    select: { id: true, name: true },
  });

  if (!comboCategory) {
    summary.missingDependencies.push(`Categoria ${COMBO_CATEGORY_SLUG}`);
    return summary;
  }

  const existingProducts = await prisma.product.findMany({
    where: { deletedAt: null },
    select: { id: true, name: true },
  });
  const productByName = new Map(existingProducts.map((p) => [p.name, { id: p.id }]));
  const badgeMap = await resolveBadgeMap(prisma);

  for (const comboDef of DEFAULT_EXTRA_COMBOS) {
    if (productByName.has(comboDef.name)) {
      summary.combosSkipped++;
      continue;
    }

    const created = await createSingleCombo(
      prisma,
      comboDef,
      productByName,
      comboCategory,
      badgeMap
    );

    if (created) {
      summary.combosCreated++;
    } else {
      summary.combosSkipped++;
      summary.missingDependencies.push(`Itens do combo: ${comboDef.name}`);
    }
  }

  const existingPromotions = await prisma.promotion.findMany({
    select: { title: true, productId: true, isActive: true },
  });
  const existingTitles = new Set(existingPromotions.map((p) => p.title));
  const activeProductIds = new Set(
    existingPromotions.filter((p) => p.isActive).map((p) => p.productId)
  );

  for (const promoDef of DEFAULT_EXTRA_PROMOTIONS) {
    const targetProduct = productByName.get(promoDef.productName);
    if (!targetProduct) {
      summary.promotionsSkipped++;
      summary.missingDependencies.push(`Produto da promoção: ${promoDef.productName}`);
      continue;
    }

    if (existingTitles.has(promoDef.title) || activeProductIds.has(targetProduct.id)) {
      summary.promotionsSkipped++;
      continue;
    }

    const { startsAt, expiresAt } = buildPromotionWindow(
      referenceDate,
      promoDef.offsetStartDays,
      promoDef.durationDays
    );

    await prisma.promotion.create({
      data: {
        productId: targetProduct.id,
        title: promoDef.title,
        badge: promoDef.badge,
        description: promoDef.description,
        gradientStart: promoDef.gradientStart,
        gradientEnd: promoDef.gradientEnd,
        discountType: promoDef.discountType,
        discountValue: promoDef.discountValue,
        startsAt,
        expiresAt,
        showDuration: promoDef.showDuration,
        urgencyType: promoDef.urgencyType,
        durationDisplay: promoDef.durationDisplay,
        isActive: true,
        autoBanner: promoDef.autoBanner,
        showScarcity: promoDef.showScarcity,
        showProgressBar: promoDef.showProgressBar,
        ...(promoDef.scarcityInitial !== undefined && {
          scarcityInitial: promoDef.scarcityInitial,
        }),
        ...(promoDef.scarcitySold !== undefined && {
          scarcitySold: promoDef.scarcitySold,
        }),
        ...(promoDef.scarcityUnits !== undefined && {
          scarcityUnits: promoDef.scarcityUnits,
        }),
      },
    });

    existingTitles.add(promoDef.title);
    activeProductIds.add(targetProduct.id);
    summary.promotionsCreated++;
  }

  return summary;
}
