import { db, devicesTable, repairTypesTable } from "./index";

const repairTypesSeed = [
  {
    name: "Screen replacement",
    description: "Cracked or broken screen. Includes OEM-grade or aftermarket options.",
    baseLabor: 65,
    requiresPartTier: true,
  },
  {
    name: "Battery replacement",
    description: "Poor battery health or swelling. Restores full capacity.",
    baseLabor: 45,
    requiresPartTier: true,
  },
  {
    name: "Back glass replacement",
    description: "Shattered rear glass panel replacement.",
    baseLabor: 55,
    requiresPartTier: true,
  },
  {
    name: "Charging port repair",
    description: "Loose, damaged or non-functional charging port.",
    baseLabor: 40,
    requiresPartTier: true,
  },
  {
    name: "Camera lens repair",
    description: "Cracked camera lens or module issues.",
    baseLabor: 50,
    requiresPartTier: true,
  },
  {
    name: "Diagnostic service",
    description: "Full hardware/software diagnostic. No parts included.",
    baseLabor: 35,
    requiresPartTier: false,
  },
  {
    name: "Other issue",
    description: "Describe your issue in the form. We will assess on arrival.",
    baseLabor: 40,
    requiresPartTier: true,
  },
];

const devicesSeed = [
  // iPhones - mix of recent and common
  { brand: "apple", series: "iphone", model: "14", displayName: "iPhone 14", isPremium: false },
  { brand: "apple", series: "iphone", model: "14-pro", displayName: "iPhone 14 Pro", isPremium: true },
  { brand: "apple", series: "iphone", model: "14-pro-max", displayName: "iPhone 14 Pro Max", isPremium: true },
  { brand: "apple", series: "iphone", model: "15", displayName: "iPhone 15", isPremium: false },
  { brand: "apple", series: "iphone", model: "15-pro", displayName: "iPhone 15 Pro", isPremium: true },
  { brand: "apple", series: "iphone", model: "15-pro-max", displayName: "iPhone 15 Pro Max", isPremium: true },
  { brand: "apple", series: "iphone", model: "16", displayName: "iPhone 16", isPremium: false },
  { brand: "apple", series: "iphone", model: "16-pro", displayName: "iPhone 16 Pro", isPremium: true },
  { brand: "apple", series: "iphone", model: "16-pro-max", displayName: "iPhone 16 Pro Max", isPremium: true },
  { brand: "apple", series: "iphone", model: "se-3", displayName: "iPhone SE (3rd gen)", isPremium: false },

  // Samsung Galaxy S
  { brand: "samsung", series: "galaxy_s", model: "s23", displayName: "Samsung Galaxy S23", isPremium: false },
  { brand: "samsung", series: "galaxy_s", model: "s23-ultra", displayName: "Samsung Galaxy S23 Ultra", isPremium: true },
  { brand: "samsung", series: "galaxy_s", model: "s24", displayName: "Samsung Galaxy S24", isPremium: false },
  { brand: "samsung", series: "galaxy_s", model: "s24-plus", displayName: "Samsung Galaxy S24+", isPremium: true },
  { brand: "samsung", series: "galaxy_s", model: "s24-ultra", displayName: "Samsung Galaxy S24 Ultra", isPremium: true },
  { brand: "samsung", series: "galaxy_s", model: "s25", displayName: "Samsung Galaxy S25", isPremium: false },
  { brand: "samsung", series: "galaxy_s", model: "s25-ultra", displayName: "Samsung Galaxy S25 Ultra", isPremium: true },

  // Note and A series (practical)
  { brand: "samsung", series: "galaxy_note", model: "note-20-ultra", displayName: "Samsung Galaxy Note 20 Ultra", isPremium: true },
  { brand: "samsung", series: "galaxy_a", model: "a54-5g", displayName: "Samsung Galaxy A54 5G", isPremium: false },
  { brand: "samsung", series: "galaxy_a", model: "a55-5g", displayName: "Samsung Galaxy A55 5G", isPremium: false },
];

async function main() {
  console.log("🌱 SwiftFix catalog seed starting...");

  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is required to seed the database.");
    process.exit(1);
  }

  try {
    // Idempotent: only seed if no devices present
    const existing = await db.select().from(devicesTable).limit(1);
    if (existing.length > 0) {
      console.log("✓ Catalog data already exists (devices found). Skipping seed.");
      console.log("  To re-seed, truncate the devices/repair_types tables manually or use push-force + seed.");
      return;
    }

    console.log("Inserting repair types...");
    await db.insert(repairTypesTable).values(repairTypesSeed);

    console.log("Inserting devices...");
    await db.insert(devicesTable).values(devicesSeed);

    const seededRTs = await db.select().from(repairTypesTable);
    const seededDevs = await db.select().from(devicesTable);
    console.log(`✅ Seeded ${seededRTs.length} repair types and ${seededDevs.length} devices.`);
    console.log("   You can now create orders via the dashboard.");
  } catch (err) {
    console.error("Seed failed:", err);
    process.exit(1);
  }
}

main();