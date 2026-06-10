export interface ClassifyInput {
  description: string;
  deviceBrand?: string;
  photoHint?: string;
}

export interface ClassifyResult {
  repairTypeName: string;
  repairTypeId: number | null;
  confidence: number;
  reasoning: string;
  source: "rules" | "ai";
}

const KEYWORD_MAP: Array<{ keywords: string[]; repair: string; confidence: number }> = [
  { keywords: ["crack", "screen", "display", "touch", "lcd", "oled", "shattered"], repair: "Screen Replacement", confidence: 0.92 },
  { keywords: ["battery", "drain", "charge", "swollen", "percent", "dies"], repair: "Battery Replacement", confidence: 0.9 },
  { keywords: ["charging", "port", "usb", "plug", "cable"], repair: "Charging Port Replacement", confidence: 0.88 },
  { keywords: ["back", "glass", "rear"], repair: "Back Glass Replacement", confidence: 0.85 },
  { keywords: ["camera", "lens", "blur", "photo"], repair: "Camera Lens Replacement", confidence: 0.82 },
  { keywords: ["unknown", "weird", "diagnose", "check", "not sure"], repair: "Diagnostic", confidence: 0.7 },
];

export async function classifyIssue(input: ClassifyInput): Promise<ClassifyResult> {
  const apiKey = process.env.AI_API_KEY;
  const text = input.description.toLowerCase();

  for (const rule of KEYWORD_MAP) {
    if (rule.keywords.some((kw) => text.includes(kw))) {
      return {
        repairTypeName: rule.repair,
        repairTypeId: null,
        confidence: rule.confidence,
        reasoning: `Matched keywords for ${rule.repair}`,
        source: "rules",
      };
    }
  }

  if (apiKey) {
    try {
      const response = await fetch(process.env.AI_API_URL ?? "https://api.x.ai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: process.env.AI_MODEL ?? "grok-2-latest",
          messages: [
            { role: "system", content: "Classify smartphone repair issues. Reply JSON: {repairTypeName, confidence, reasoning}" },
            { role: "user", content: `Device: ${input.deviceBrand ?? "unknown"}. Issue: ${input.description}` },
          ],
          temperature: 0.2,
        }),
      });
      if (response.ok) {
        const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
        const content = data.choices?.[0]?.message?.content ?? "";
        const parsed = JSON.parse(content) as { repairTypeName: string; confidence: number; reasoning: string };
        return { ...parsed, repairTypeId: null, source: "ai" };
      }
    } catch {
      // fall through to default
    }
  }

  return {
    repairTypeName: "Diagnostic",
    repairTypeId: null,
    confidence: 0.5,
    reasoning: "No strong keyword match; recommend diagnostic",
    source: "rules",
  };
}