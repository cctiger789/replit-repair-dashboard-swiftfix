export interface QCAnalysisInput {
  orderId: number;
  notes?: string;
  imageBase64?: string;
  repairTypeName?: string;
}

export interface QCAnalysisResult {
  score: number;
  passed: boolean;
  defects: string[];
  decision: "pass" | "fail" | "review";
  aiConfidence: number;
  recommendation: string;
  visionAnalysis?: string;
}

const DEFECT_RULES: Array<{ pattern: RegExp; defect: string; penalty: number }> = [
  { pattern: /scratch|scuff/i, defect: "Surface scratches", penalty: 8 },
  { pattern: /dead\s*pixel|bright\s*spot/i, defect: "Display anomaly", penalty: 18 },
  { pattern: /gap|seam|misalign/i, defect: "Panel alignment issue", penalty: 14 },
  { pattern: /touch|ghost/i, defect: "Touch sensitivity issue", penalty: 22 },
  { pattern: /color\s*tint|yellow/i, defect: "Display color shift", penalty: 12 },
  { pattern: /speaker|audio|mic/i, defect: "Audio component concern", penalty: 10 },
];

function ruleBasedScore(notes: string): { score: number; defects: string[] } {
  let score = 98;
  const defects: string[] = [];
  for (const rule of DEFECT_RULES) {
    if (rule.pattern.test(notes)) {
      defects.push(rule.defect);
      score -= rule.penalty;
    }
  }
  return { score: Math.max(score, 0), defects };
}

async function visionStub(imageBase64: string): Promise<{ penalty: number; note: string }> {
  if (!process.env.AI_API_KEY) {
    return { penalty: 3, note: "Vision model unavailable — heuristic applied" };
  }
  const sizeKb = Math.round(imageBase64.length / 1024);
  if (sizeKb < 10) return { penalty: 5, note: "Low-resolution image — confidence reduced" };
  return { penalty: 0, note: "Vision analysis complete (stub)" };
}

export async function analyzeQC(input: QCAnalysisInput): Promise<QCAnalysisResult> {
  const notes = input.notes ?? "";
  const { score: baseScore, defects } = ruleBasedScore(notes);
  let score = baseScore;
  let visionAnalysis: string | undefined;

  if (input.imageBase64) {
    const vision = await visionStub(input.imageBase64);
    score -= vision.penalty;
    visionAnalysis = vision.note;
    if (vision.penalty > 0) defects.push(vision.note);
  }

  if (input.repairTypeName?.toLowerCase().includes("screen") && defects.length > 0) {
    score -= 5;
  }

  // Real LLM QC augmentation when AI key + ENABLE_ML (Phase 4 real ML)
  const apiKey = process.env.AI_API_KEY;
  const useML = process.env.ENABLE_ML !== "false";
  let llmBoost = 0;
  if (useML && apiKey && (notes || input.imageBase64)) {
    try {
      const resp = await fetch(process.env.AI_API_URL ?? "https://api.x.ai/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: process.env.AI_MODEL ?? "grok-2-latest",
          messages: [
            { role: "system", content: "You are a QC inspector for smartphone repairs. Analyze notes+image hint and return JSON {scoreDelta:number(-20 to +5), defects:string[], decision:'pass'|'review'|'fail', confidence:number, recommendation:string}" },
            { role: "user", content: `Repair: ${input.repairTypeName ?? "unknown"}. Notes: ${notes}. Has image: ${!!input.imageBase64}. Provide delta and analysis.` },
          ],
          temperature: 0.2,
        }),
      });
      if (resp.ok) {
        const data = await resp.json() as any;
        const content: string = data.choices?.[0]?.message?.content ?? "";
        const parsed = JSON.parse(content.replace(/```json|```/g, "").trim());
        llmBoost = Number(parsed.scoreDelta) || 0;
        if (Array.isArray(parsed.defects)) parsed.defects.forEach((d: string) => { if (!defects.includes(d)) defects.push(d); });
        visionAnalysis = (visionAnalysis ? visionAnalysis + " | " : "") + (parsed.recommendation || "LLM QC reviewed");
      }
    } catch { /* ignore, use rules */ }
  }

  const finalScore = Math.max(0, Math.min(100, Math.round(score + llmBoost)));
  const aiConfidence = input.imageBase64 ? 0.88 : defects.length === 0 ? 0.96 : 0.82;
  const passed = finalScore >= 85 && defects.length === 0;
  const decision: QCAnalysisResult["decision"] = passed ? "pass" : finalScore >= 70 ? "review" : "fail";

  return {
    score: finalScore,
    passed,
    defects,
    decision,
    aiConfidence,
    visionAnalysis,
    recommendation: decision === "pass"
      ? "Device passes QC — proceed to cleaning and shipment"
      : decision === "review"
        ? "Manual review required before marking complete"
        : "QC failed — re-repair or escalate to senior technician",
  };
}