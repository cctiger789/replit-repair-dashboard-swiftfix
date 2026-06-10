export interface DeviceCsvRow {
  brand: string;
  series: string;
  model: string;
  displayName: string;
  deviceTier: string;
  isPremium: boolean;
}

export interface CsvValidationResult {
  valid: DeviceCsvRow[];
  errors: Array<{ row: number; message: string }>;
}

const VALID_BRANDS = new Set(["apple", "samsung", "google"]);
const VALID_TIERS = new Set(["premium", "mainstream", "budget", "foldable"]);

export function validateDeviceCsv(rows: string[][]): CsvValidationResult {
  const valid: DeviceCsvRow[] = [];
  const errors: Array<{ row: number; message: string }> = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (i === 0 && row[0]?.toLowerCase() === "brand") continue;

    if (row.length < 6) {
      errors.push({ row: i + 1, message: "Expected 6 columns: brand,series,model,displayName,deviceTier,isPremium" });
      continue;
    }

    const [brand, series, model, displayName, deviceTier, isPremiumStr] = row;
    if (!VALID_BRANDS.has(brand.toLowerCase())) {
      errors.push({ row: i + 1, message: `Invalid brand: ${brand}` });
      continue;
    }
    if (!VALID_TIERS.has(deviceTier.toLowerCase())) {
      errors.push({ row: i + 1, message: `Invalid deviceTier: ${deviceTier}` });
      continue;
    }

    valid.push({
      brand: brand.toLowerCase(),
      series: series.toLowerCase(),
      model: model.toLowerCase(),
      displayName,
      deviceTier: deviceTier.toLowerCase(),
      isPremium: isPremiumStr.toLowerCase() === "true",
    });
  }

  return { valid, errors };
}

export function parseCsvContent(content: string): string[][] {
  return content.trim().split("\n").map((line) => line.split(",").map((c) => c.trim()));
}