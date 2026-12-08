import { PrismaClient } from "@prisma/client";
import { seedCatalogCombosAndPromotions } from "../src/services/catalogSeedExtrasService";

const prisma = new PrismaClient();

async function main() {
  console.log("⚡ [Pop Shake] Aplicando combos e promoções adicionais (idempotente)...");
  const summary = await seedCatalogCombosAndPromotions(prisma);

  console.log("✅ Execução concluída:");
  console.log(`   - Combos criados: ${summary.combosCreated} (ignorados: ${summary.combosSkipped})`);
  console.log(
    `   - Promoções criadas: ${summary.promotionsCreated} (ignoradas: ${summary.promotionsSkipped})`
  );

  if (summary.missingDependencies.length > 0) {
    console.warn("⚠️ Dependências não encontradas:", summary.missingDependencies);
  }
}

main()
  .catch((err) => {
    console.error("❌ Erro ao aplicar combos e promoções:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
