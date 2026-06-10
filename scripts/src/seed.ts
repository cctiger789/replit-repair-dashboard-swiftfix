import {
  db, devicesTable, repairTypesTable, pricingRulesTable, ordersTable, timelineEventsTable,
  promoCodesTable, partsInventoryTable, techniciansTable,
  qcScoresTable,
  locationsTable, auditEventsTable, customerProfilesTable, messagesTable, slaFlagsTable,
  supportTicketsTable, warrantyClaimsTable, notificationsTable,
  tenantsTable, tenantUsersTable, paymentsTable, mlModelsTable, mlPredictionsTable, e2eTestRunsTable,
} from "@workspace/db";

type DeviceSeed = {
  brand: string;
  series: string;
  model: string;
  displayName: string;
  deviceTier: string;
  isPremium: boolean;
};

const IPHONES: DeviceSeed[] = [
  { brand: "apple", series: "iphone", model: "8", displayName: "iPhone 8", deviceTier: "budget", isPremium: false },
  { brand: "apple", series: "iphone", model: "8_plus", displayName: "iPhone 8 Plus", deviceTier: "budget", isPremium: false },
  { brand: "apple", series: "iphone", model: "x", displayName: "iPhone X", deviceTier: "mainstream", isPremium: false },
  { brand: "apple", series: "iphone", model: "xr", displayName: "iPhone XR", deviceTier: "mainstream", isPremium: false },
  { brand: "apple", series: "iphone", model: "xs", displayName: "iPhone XS", deviceTier: "mainstream", isPremium: false },
  { brand: "apple", series: "iphone", model: "xs_max", displayName: "iPhone XS Max", deviceTier: "mainstream", isPremium: false },
  { brand: "apple", series: "iphone", model: "11", displayName: "iPhone 11", deviceTier: "mainstream", isPremium: false },
  { brand: "apple", series: "iphone", model: "11_pro", displayName: "iPhone 11 Pro", deviceTier: "premium", isPremium: true },
  { brand: "apple", series: "iphone", model: "11_pro_max", displayName: "iPhone 11 Pro Max", deviceTier: "premium", isPremium: true },
  { brand: "apple", series: "iphone", model: "12", displayName: "iPhone 12", deviceTier: "mainstream", isPremium: false },
  { brand: "apple", series: "iphone", model: "12_mini", displayName: "iPhone 12 mini", deviceTier: "mainstream", isPremium: false },
  { brand: "apple", series: "iphone", model: "12_pro", displayName: "iPhone 12 Pro", deviceTier: "premium", isPremium: true },
  { brand: "apple", series: "iphone", model: "12_pro_max", displayName: "iPhone 12 Pro Max", deviceTier: "premium", isPremium: true },
  { brand: "apple", series: "iphone", model: "13", displayName: "iPhone 13", deviceTier: "mainstream", isPremium: false },
  { brand: "apple", series: "iphone", model: "13_mini", displayName: "iPhone 13 mini", deviceTier: "mainstream", isPremium: false },
  { brand: "apple", series: "iphone", model: "13_pro", displayName: "iPhone 13 Pro", deviceTier: "premium", isPremium: true },
  { brand: "apple", series: "iphone", model: "13_pro_max", displayName: "iPhone 13 Pro Max", deviceTier: "premium", isPremium: true },
  { brand: "apple", series: "iphone", model: "14", displayName: "iPhone 14", deviceTier: "mainstream", isPremium: false },
  { brand: "apple", series: "iphone", model: "14_plus", displayName: "iPhone 14 Plus", deviceTier: "mainstream", isPremium: false },
  { brand: "apple", series: "iphone", model: "14_pro", displayName: "iPhone 14 Pro", deviceTier: "premium", isPremium: true },
  { brand: "apple", series: "iphone", model: "14_pro_max", displayName: "iPhone 14 Pro Max", deviceTier: "premium", isPremium: true },
  { brand: "apple", series: "iphone", model: "15", displayName: "iPhone 15", deviceTier: "mainstream", isPremium: false },
  { brand: "apple", series: "iphone", model: "15_plus", displayName: "iPhone 15 Plus", deviceTier: "mainstream", isPremium: false },
  { brand: "apple", series: "iphone", model: "15_pro", displayName: "iPhone 15 Pro", deviceTier: "premium", isPremium: true },
  { brand: "apple", series: "iphone", model: "15_pro_max", displayName: "iPhone 15 Pro Max", deviceTier: "premium", isPremium: true },
  { brand: "apple", series: "iphone", model: "16", displayName: "iPhone 16", deviceTier: "mainstream", isPremium: false },
  { brand: "apple", series: "iphone", model: "16_plus", displayName: "iPhone 16 Plus", deviceTier: "mainstream", isPremium: false },
  { brand: "apple", series: "iphone", model: "16_pro", displayName: "iPhone 16 Pro", deviceTier: "premium", isPremium: true },
  { brand: "apple", series: "iphone", model: "16_pro_max", displayName: "iPhone 16 Pro Max", deviceTier: "premium", isPremium: true },
  { brand: "apple", series: "iphone", model: "se_2", displayName: "iPhone SE (2nd gen)", deviceTier: "budget", isPremium: false },
  { brand: "apple", series: "iphone", model: "se_3", displayName: "iPhone SE (3rd gen)", deviceTier: "budget", isPremium: false },
];

const SAMSUNG: DeviceSeed[] = [
  // S series - broad popular coverage (Phase 4 Samsung focus)
  { brand: "samsung", series: "galaxy_s", model: "s8", displayName: "Galaxy S8", deviceTier: "budget", isPremium: false },
  { brand: "samsung", series: "galaxy_s", model: "s8_plus", displayName: "Galaxy S8+", deviceTier: "mainstream", isPremium: false },
  { brand: "samsung", series: "galaxy_s", model: "s9", displayName: "Galaxy S9", deviceTier: "budget", isPremium: false },
  { brand: "samsung", series: "galaxy_s", model: "s9_plus", displayName: "Galaxy S9+", deviceTier: "mainstream", isPremium: false },
  { brand: "samsung", series: "galaxy_s", model: "s10", displayName: "Galaxy S10", deviceTier: "mainstream", isPremium: false },
  { brand: "samsung", series: "galaxy_s", model: "s10_plus", displayName: "Galaxy S10+", deviceTier: "mainstream", isPremium: false },
  { brand: "samsung", series: "galaxy_s", model: "s10e", displayName: "Galaxy S10e", deviceTier: "budget", isPremium: false },
  { brand: "samsung", series: "galaxy_s", model: "s20", displayName: "Galaxy S20", deviceTier: "mainstream", isPremium: false },
  { brand: "samsung", series: "galaxy_s", model: "s20_plus", displayName: "Galaxy S20+", deviceTier: "mainstream", isPremium: false },
  { brand: "samsung", series: "galaxy_s", model: "s20_ultra", displayName: "Galaxy S20 Ultra", deviceTier: "premium", isPremium: true },
  { brand: "samsung", series: "galaxy_s", model: "s21", displayName: "Galaxy S21", deviceTier: "mainstream", isPremium: false },
  { brand: "samsung", series: "galaxy_s", model: "s21_plus", displayName: "Galaxy S21+", deviceTier: "mainstream", isPremium: false },
  { brand: "samsung", series: "galaxy_s", model: "s21_ultra", displayName: "Galaxy S21 Ultra", deviceTier: "premium", isPremium: true },
  { brand: "samsung", series: "galaxy_s", model: "s22", displayName: "Galaxy S22", deviceTier: "mainstream", isPremium: false },
  { brand: "samsung", series: "galaxy_s", model: "s22_ultra", displayName: "Galaxy S22 Ultra", deviceTier: "premium", isPremium: true },
  { brand: "samsung", series: "galaxy_s", model: "s23", displayName: "Galaxy S23", deviceTier: "mainstream", isPremium: false },
  { brand: "samsung", series: "galaxy_s", model: "s23_ultra", displayName: "Galaxy S23 Ultra", deviceTier: "premium", isPremium: true },
  { brand: "samsung", series: "galaxy_s", model: "s24", displayName: "Galaxy S24", deviceTier: "mainstream", isPremium: false },
  { brand: "samsung", series: "galaxy_s", model: "s24_ultra", displayName: "Galaxy S24 Ultra", deviceTier: "premium", isPremium: true },
  { brand: "samsung", series: "galaxy_s", model: "s25", displayName: "Galaxy S25", deviceTier: "mainstream", isPremium: false },
  { brand: "samsung", series: "galaxy_s", model: "s25_ultra", displayName: "Galaxy S25 Ultra", deviceTier: "premium", isPremium: true },
  // Notes
  { brand: "samsung", series: "galaxy_note", model: "note_8", displayName: "Galaxy Note 8", deviceTier: "mainstream", isPremium: false },
  { brand: "samsung", series: "galaxy_note", model: "note_9", displayName: "Galaxy Note 9", deviceTier: "mainstream", isPremium: false },
  { brand: "samsung", series: "galaxy_note", model: "note_10", displayName: "Galaxy Note 10", deviceTier: "mainstream", isPremium: false },
  { brand: "samsung", series: "galaxy_note", model: "note_10_plus", displayName: "Galaxy Note 10+", deviceTier: "mainstream", isPremium: false },
  { brand: "samsung", series: "galaxy_note", model: "note_20", displayName: "Galaxy Note 20", deviceTier: "premium", isPremium: true },
  { brand: "samsung", series: "galaxy_note", model: "note_20_ultra", displayName: "Galaxy Note 20 Ultra", deviceTier: "premium", isPremium: true },
  // A series (very popular budget)
  { brand: "samsung", series: "galaxy_a", model: "a10", displayName: "Galaxy A10", deviceTier: "budget", isPremium: false },
  { brand: "samsung", series: "galaxy_a", model: "a13", displayName: "Galaxy A13", deviceTier: "budget", isPremium: false },
  { brand: "samsung", series: "galaxy_a", model: "a14", displayName: "Galaxy A14", deviceTier: "budget", isPremium: false },
  { brand: "samsung", series: "galaxy_a", model: "a15", displayName: "Galaxy A15", deviceTier: "budget", isPremium: false },
  { brand: "samsung", series: "galaxy_a", model: "a23", displayName: "Galaxy A23", deviceTier: "budget", isPremium: false },
  { brand: "samsung", series: "galaxy_a", model: "a25", displayName: "Galaxy A25", deviceTier: "budget", isPremium: false },
  { brand: "samsung", series: "galaxy_a", model: "a33", displayName: "Galaxy A33", deviceTier: "mainstream", isPremium: false },
  { brand: "samsung", series: "galaxy_a", model: "a35", displayName: "Galaxy A35", deviceTier: "mainstream", isPremium: false },
  { brand: "samsung", series: "galaxy_a", model: "a52", displayName: "Galaxy A52", deviceTier: "mainstream", isPremium: false },
  { brand: "samsung", series: "galaxy_a", model: "a53", displayName: "Galaxy A53", deviceTier: "mainstream", isPremium: false },
  { brand: "samsung", series: "galaxy_a", model: "a54", displayName: "Galaxy A54", deviceTier: "mainstream", isPremium: false },
  { brand: "samsung", series: "galaxy_a", model: "a55", displayName: "Galaxy A55", deviceTier: "mainstream", isPremium: false },
  // Z Fold / Flip
  { brand: "samsung", series: "galaxy_z", model: "z_fold_2", displayName: "Galaxy Z Fold 2", deviceTier: "foldable", isPremium: true },
  { brand: "samsung", series: "galaxy_z", model: "z_fold_3", displayName: "Galaxy Z Fold 3", deviceTier: "foldable", isPremium: true },
  { brand: "samsung", series: "galaxy_z", model: "z_fold_4", displayName: "Galaxy Z Fold 4", deviceTier: "foldable", isPremium: true },
  { brand: "samsung", series: "galaxy_z", model: "z_fold_5", displayName: "Galaxy Z Fold 5", deviceTier: "foldable", isPremium: true },
  { brand: "samsung", series: "galaxy_z", model: "z_flip_3", displayName: "Galaxy Z Flip 3", deviceTier: "foldable", isPremium: true },
  { brand: "samsung", series: "galaxy_z", model: "z_flip_4", displayName: "Galaxy Z Flip 4", deviceTier: "foldable", isPremium: true },
  { brand: "samsung", series: "galaxy_z", model: "z_flip_5", displayName: "Galaxy Z Flip 5", deviceTier: "foldable", isPremium: true },
];

const PIXELS: DeviceSeed[] = [
  { brand: "google", series: "pixel", model: "6", displayName: "Pixel 6", deviceTier: "mainstream", isPremium: false },
  { brand: "google", series: "pixel", model: "6_pro", displayName: "Pixel 6 Pro", deviceTier: "premium", isPremium: true },
  { brand: "google", series: "pixel", model: "7", displayName: "Pixel 7", deviceTier: "mainstream", isPremium: false },
  { brand: "google", series: "pixel", model: "7_pro", displayName: "Pixel 7 Pro", deviceTier: "premium", isPremium: true },
  { brand: "google", series: "pixel", model: "8", displayName: "Pixel 8", deviceTier: "mainstream", isPremium: false },
  { brand: "google", series: "pixel", model: "8_pro", displayName: "Pixel 8 Pro", deviceTier: "premium", isPremium: true },
  { brand: "google", series: "pixel", model: "9", displayName: "Pixel 9", deviceTier: "mainstream", isPremium: false },
  { brand: "google", series: "pixel", model: "9_pro", displayName: "Pixel 9 Pro", deviceTier: "premium", isPremium: true },
];

const REPAIR_TYPES = [
  { name: "Screen Replacement", description: "Cracked or unresponsive display", baseLabor: 45, requiresPartTier: true },
  { name: "Battery Replacement", description: "Poor battery health or swelling", baseLabor: 35, requiresPartTier: true },
  { name: "Charging Port Replacement", description: "Loose or non-functional charging port", baseLabor: 40, requiresPartTier: true },
  { name: "Back Glass Replacement", description: "Cracked rear glass panel", baseLabor: 30, requiresPartTier: true },
  { name: "Camera Lens Replacement", description: "Scratched or cracked camera lens", baseLabor: 25, requiresPartTier: true },
  { name: "Diagnostic", description: "Full device inspection and report", baseLabor: 25, requiresPartTier: false },
];

const PRICING_RULES = [
  { ruleKey: "foldable_labor", ruleType: "labor_multiplier", deviceTier: "foldable", repairKey: null, partTier: null, value: 1.15, description: "Extra labor for foldable devices" },
  { ruleKey: "budget_discount", ruleType: "part_multiplier", deviceTier: "budget", repairKey: null, partTier: null, value: 0.95, description: "Slight discount on budget tier parts" },
  { ruleKey: "screen_oem_premium", ruleType: "flat_addon", deviceTier: "premium", repairKey: "screen", partTier: "oem", value: 15, description: "Premium device OEM screen surcharge" },
];

async function seed() {
  console.log("Seeding SwiftFix database...");

  await db.delete(e2eTestRunsTable);
  await db.delete(mlPredictionsTable);
  await db.delete(mlModelsTable);
  await db.delete(paymentsTable);
  await db.delete(tenantUsersTable);
  await db.delete(tenantsTable);
  await db.delete(slaFlagsTable);
  await db.delete(qcScoresTable);
  await db.delete(messagesTable);
  await db.delete(customerProfilesTable);
  await db.delete(auditEventsTable);
  await db.delete(warrantyClaimsTable);
  await db.delete(supportTicketsTable);
  await db.delete(notificationsTable);
  await db.delete(timelineEventsTable);
  await db.delete(ordersTable);
  await db.delete(promoCodesTable);
  await db.delete(partsInventoryTable);
  await db.delete(techniciansTable);
  await db.delete(locationsTable);
  await db.delete(pricingRulesTable);
  await db.delete(repairTypesTable);
  await db.delete(devicesTable);

  const [defaultTenant] = await db.insert(tenantsTable).values({
    name: "SwiftFix",
    slug: "swiftfix",
    plan: "pro",
    brandingJson: JSON.stringify({ displayName: "SwiftFix Repairs", primaryColor: "#0f172a" }),
  }).returning();

  await db.insert(tenantUsersTable).values([
    { tenantId: defaultTenant.id, email: "admin@swiftfix.local", name: "Admin User", role: "OWNER", passwordHash: "swiftfix" },
    { tenantId: defaultTenant.id, email: "tech@swiftfix.local", name: "Tech User", role: "TECH", passwordHash: "swiftfix" },
    { tenantId: defaultTenant.id, email: "ops@swiftfix.local", name: "Ops User", role: "OPS", passwordHash: "swiftfix" },
  ]);
  console.log("  ✓ default tenant + users");

  await db.insert(mlModelsTable).values([
    { name: "issueClassifier", version: "embed-v1", modelType: "embedding", accuracy: 0.87, active: 1 },
    { name: "qcScorer", version: "hybrid-v1", modelType: "vision", accuracy: 0.82, active: 1 },
    { name: "ticketTriage", version: "sentiment-v1", modelType: "rules", accuracy: 0.85, active: 1 },
  ]);
  console.log("  ✓ 3 ML models");

  const devices = [...IPHONES, ...SAMSUNG, ...PIXELS];
  await db.insert(devicesTable).values(devices);
  console.log(`  ✓ ${devices.length} devices`);

  await db.insert(repairTypesTable).values(REPAIR_TYPES);
  console.log(`  ✓ ${REPAIR_TYPES.length} repair types`);

  await db.insert(pricingRulesTable).values(PRICING_RULES);
  console.log(`  ✓ ${PRICING_RULES.length} pricing rules`);

  await db.insert(promoCodesTable).values([
    { code: "SWIFT10", discountType: "percent", discountValue: 10, minOrderTotal: 50, maxUses: 1000, seasonalTag: "launch" },
    { code: "FLAT15", discountType: "flat", discountValue: 15, minOrderTotal: 80 },
    { code: "VIP20", discountType: "percent", discountValue: 20, maxUses: 50 },
  ]);
  console.log("  ✓ 3 promo codes");

  await db.insert(partsInventoryTable).values([
    { sku: "SCR-OEM-IPH", name: "iPhone Screen OEM", repairKey: "screen", partTier: "oem", quantityOnHand: 25, reorderThreshold: 5, unitCost: 65, supplier: "Mobilesentrix" },
    { sku: "BAT-PREM-SAM", name: "Samsung Battery Premium", repairKey: "battery", partTier: "premium", quantityOnHand: 8, reorderThreshold: 10, unitCost: 22, supplier: "Injured Gadgets" },
    { sku: "PRT-STD-PIX", name: "Pixel Charging Port", repairKey: "charging_port", partTier: "standard", quantityOnHand: 15, reorderThreshold: 5, unitCost: 12 },
  ]);
  console.log("  ✓ 3 inventory items");

  await db.insert(techniciansTable).values([
    { name: "Alex Chen", email: "alex@swiftfix.local", specialty: "Apple" },
    { name: "Jordan Lee", email: "jordan@swiftfix.local", specialty: "Samsung" },
    { name: "Sam Rivera", email: "sam@swiftfix.local", specialty: "Foldables" },
  ]);
  console.log("  ✓ 3 technicians");

  const [hq] = await db.insert(locationsTable).values([
    { code: "HQ-CHI", name: "Chicago HQ", address: "100 Repair Way", city: "Chicago", state: "IL", zip: "60601", isPrimary: true },
    { code: "WH-DAL", name: "Dallas Warehouse", address: "200 Logistics Blvd", city: "Dallas", state: "TX", zip: "75201", isPrimary: false },
  ]).returning();
  console.log("  ✓ 2 fulfillment locations");

  await db.insert(customerProfilesTable).values({
    customerEmail: "demo@swiftfix.local",
    displayName: "Demo Customer",
    savedDevices: JSON.stringify([{ deviceId: 1, label: "My iPhone 15", repairTypeId: 1 }]),
    savedAddresses: JSON.stringify([{ label: "Home", address: "123 Main St", city: "Chicago", state: "IL", zip: "60601" }]),
    notificationPrefs: JSON.stringify({ email: true, sms: false, inApp: true }),
  });
  console.log("  ✓ customer profile");

  await db.insert(messagesTable).values({
    customerEmail: "demo@swiftfix.local",
    direction: "outbound",
    body: "Welcome to SwiftFix! Your device is ready for repair.",
  });
  console.log("  ✓ sample message");

  await db.insert(auditEventsTable).values({
    entityType: "system",
    entityId: 0,
    action: "seed_complete",
    actor: "system",
    actorRole: "system",
    metadata: JSON.stringify({ phase: 4, locationId: hq.id, tenantId: defaultTenant.id }),
  });
  console.log("  ✓ audit seed event");

  console.log("Seed complete.");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});