const VOCAB = [
  "screen", "crack", "display", "touch", "battery", "charge", "port", "camera",
  "glass", "water", "broken", "urgent", "refund", "warranty", "angry", "delay",
  "billing", "payment", "scratch", "dead", "pixel", "speaker", "diagnostic",
];

export function textToVector(text: string): number[] {
  const lower = text.toLowerCase();
  return VOCAB.map((word) => {
    const count = (lower.match(new RegExp(word, "g")) ?? []).length;
    return count + (lower.includes(word) ? 0.5 : 0);
  });
}

export function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0, magA = 0, magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

export const REPAIR_VECTORS: Record<string, number[]> = {
  "Screen Replacement": textToVector("screen crack display touch lcd shattered"),
  "Battery Replacement": textToVector("battery drain charge swollen dies percent"),
  "Charging Port Replacement": textToVector("charging port usb plug cable"),
  "Back Glass Replacement": textToVector("back glass rear crack"),
  "Camera Lens Replacement": textToVector("camera lens blur photo scratch"),
  "Diagnostic": textToVector("unknown weird diagnose check not sure"),
};