import { classifyIssue as ruleClassify, type ClassifyInput, type ClassifyResult } from "../ai/classifier";
import { textToVector, cosineSimilarity, REPAIR_VECTORS } from "./embeddings";
import { isMlEnabled } from "../payments/stripe";

export interface MLClassifyResult extends ClassifyResult {
  modelVersion: string;
  fallbackUsed: boolean;
}

export async function mlClassifyIssue(input: ClassifyInput): Promise<MLClassifyResult> {
  const start = Date.now();

  if (!isMlEnabled()) {
    const result = await ruleClassify(input);
    return { ...result, modelVersion: "rules-v1", fallbackUsed: true };
  }

  try {
    const vec = textToVector(input.description);
    let bestRepair = "Diagnostic";
    let bestScore = 0;

    for (const [repair, rvec] of Object.entries(REPAIR_VECTORS)) {
      const score = cosineSimilarity(vec, rvec);
      if (score > bestScore) {
        bestScore = score;
        bestRepair = repair;
      }
    }

    if (bestScore >= 0.15) {
      return {
        repairTypeName: bestRepair,
        repairTypeId: null,
        confidence: Math.min(0.95, 0.6 + bestScore),
        reasoning: `Embedding similarity match (${bestScore.toFixed(2)}) in ${Date.now() - start}ms`,
        source: "ai",
        modelVersion: "embed-v1",
        fallbackUsed: false,
      };
    }
  } catch {
    // fall through
  }

  const result = await ruleClassify(input);
  return { ...result, modelVersion: "rules-v1", fallbackUsed: true };
}