import { triageTicket as ruleTriage, type TriageInput, type TriageResult } from "../ai/ticket-triage";
import { textToVector } from "./embeddings";
import { isMlEnabled } from "../payments/stripe";

export interface MLTriageResult extends TriageResult {
  sentiment: "positive" | "neutral" | "negative";
  modelVersion: string;
  fallbackUsed: boolean;
}

const NEGATIVE_WORDS = ["angry", "frustrated", "terrible", "awful", "refund", "lawsuit", "broken again"];
const POSITIVE_WORDS = ["thanks", "great", "excellent", "happy", "appreciate"];

function detectSentiment(text: string): "positive" | "neutral" | "negative" {
  const lower = text.toLowerCase();
  const neg = NEGATIVE_WORDS.filter((w) => lower.includes(w)).length;
  const pos = POSITIVE_WORDS.filter((w) => lower.includes(w)).length;
  if (neg > pos && neg > 0) return "negative";
  if (pos > neg && pos > 0) return "positive";
  return "neutral";
}

export function mlTriageTicket(input: TriageInput): MLTriageResult {
  const rule = ruleTriage(input);
  const text = `${input.subject} ${input.body}`;
  const sentiment = detectSentiment(text);

  if (!isMlEnabled()) {
    return { ...rule, sentiment, modelVersion: "rules-v1", fallbackUsed: true };
  }

  const vec = textToVector(text);
  const urgencyScore = vec.reduce((s, v) => s + v, 0);
  let priority = rule.priority;
  if (sentiment === "negative" && urgencyScore > 2) priority = "urgent";
  else if (sentiment === "negative") priority = "high";

  return {
    ...rule,
    priority,
    sentiment,
    confidence: Math.min(0.95, rule.confidence + (sentiment === "negative" ? 0.1 : 0)),
    modelVersion: "sentiment-v1",
    fallbackUsed: false,
  };
}

export async function mlTriageTicketLLM(input: TriageInput): Promise<MLTriageResult> {
  const apiKey = process.env.AI_API_KEY;
  const useML = process.env.ENABLE_ML !== "false";

  if (useML && apiKey) {
    try {
      const resp = await fetch(process.env.AI_API_URL ?? "https://api.x.ai/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: process.env.AI_MODEL ?? "grok-2-latest",
          messages: [
            { role: "system", content: "Triage support tickets for phone repair SaaS. Reply ONLY JSON: {priority, suggestedAssignee, category, confidence, sentiment, reasoning}" },
            { role: "user", content: `Subject: ${input.subject}\n${input.body}\n${input.customerEmail}` },
          ],
          temperature: 0.15,
        }),
      });
      if (resp.ok) {
        const data = await resp.json() as any;
        const content: string = data.choices?.[0]?.message?.content ?? "";
        const p = JSON.parse(content.replace(/```json|```/g, "").trim());
        const base = ruleTriage(input);
        return {
          ...base,
          priority: p.priority || base.priority,
          suggestedAssignee: p.suggestedAssignee || base.suggestedAssignee,
          category: p.category || base.category,
          confidence: Math.max(0.6, Math.min(0.98, Number(p.confidence) || base.confidence)),
          sentiment: ["positive","neutral","negative"].includes(p.sentiment) ? p.sentiment : detectSentiment(`${input.subject} ${input.body}`),
          modelVersion: "llm-v1",
          fallbackUsed: false,
        };
      }
    } catch { /* fallthrough */ }
  }
  // fallback to embedding sentiment hybrid
  return mlTriageTicket(input);
}