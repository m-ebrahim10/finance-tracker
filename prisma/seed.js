const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const DEFAULT_CATEGORIES = [
  { name: "Going Out", color: "#e11d48", isDefault: true },
  { name: "Groceries", color: "#16a34a", isDefault: true },
  { name: "Transport", color: "#2563eb", isDefault: true },
  { name: "Rent/Housing", color: "#9333ea", isDefault: true },
  { name: "Subscriptions", color: "#ea580c", isDefault: true },
  { name: "Income", color: "#0d9488", isDefault: true },
  { name: "Uncategorized", color: "#64748b", isDefault: true },
];

async function main() {
  for (const category of DEFAULT_CATEGORIES) {
    await prisma.category.upsert({
      where: { name: category.name },
      update: {},
      create: category,
    });
  }

  await prisma.settings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      classificationMode: "hybrid",
    },
  });

  console.log("Seeded default categories and settings.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
