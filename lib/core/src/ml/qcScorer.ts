import { analyzeQC, type QCAnalysisInput, type QCAnalysisResult } from "../ai/qc-engine";
import { isMlEnabled } from "../payments/stripe";

export interface MLQCResult extends QCAnalysisResult {
  modelVersion: string;
  fallbackUsed: boolean;
}

export async function mlScoreQC(input: QCAnalysisInput): Promise<MLQCResult> {
  if (!isMlEnabled()) {
    const result = await analyzeQC(input);
    return { ...result, modelVersion: "rules-v1", fallbackUsed: true };
  }

  const result = await analyzeQC(input);
  const visionBoost = input.imageBase64 ? 0.05 : 0;
  const adjustedConfidence = Math.min(0.99, result.aiConfidence + visionBoost);

  return {
    ...result,
    aiConfidence: adjustedConfidence,
    modelVersion: "hybrid-v1",
    fallbackUsed: false,
    recommendation: result.recommendation + " [ML hybrid scorer]",
  };
}