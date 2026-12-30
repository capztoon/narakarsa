import { prisma } from "../src/db/prisma";

async function main() {
  try {
    await prisma.roles.upsert({
      where: { name: "CUSTOMER" },
      update: {},
      create: {
        name: "CUSTOMER",
        description: "Customer account",
      },
    });
    await prisma.roles.upsert({
      where: { name: "VENDOR" },
      update: {},
      create: {
        name: "VENDOR",
        description: "Vendor account",
      },
    });
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error("Failed to seed required roles", error);
  process.exitCode = 1;
});
