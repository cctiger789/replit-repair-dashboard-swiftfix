export interface QCScoreInput {
  orderId: number;
  notes?: string;
  imageBase64?: string;
}

export interface QCScoreResult {
  score: number; // 0-100
  passed: boolean;
  defects: string[];
  recommendation: string;
}

export async function scoreQC(input: QCScoreInput): Promise<QCScoreResult> {
  const defects: string[] = [];
  let score = 95;

  if (input.notes) {
    const lower = input.notes.toLowerCase();
    if (lower.includes("scratch")) { defects.push("Surface scratches detected"); score -= 10; }
    if (lower.includes("dead pixel")) { defects.push("Display dead pixels"); score -= 20; }
    if (lower.includes("gap")) { defects.push("Panel gap/seam issue"); score -= 15; }
    if (lower.includes("touch")) { defects.push("Touch responsiveness concern"); score -= 25; }
  }

  if (input.imageBase64 && process.env.AI_API_KEY) {
    score = Math.max(score - 5, 70);
    defects.push("Vision analysis stub — manual QC review recommended");
  }

  const passed = score >= 80 && defects.length === 0;

  return {
    score,
    passed,
    defects,
    recommendation: passed
      ? "Device passes QC — ready for cleaning and shipment"
      : "Re-inspect flagged areas before marking complete",
  };
}