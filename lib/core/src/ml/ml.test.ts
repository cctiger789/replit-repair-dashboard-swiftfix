import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mlClassifyIssue } from "./issueClassifier";
import { mlScoreQC } from "./qcScorer";
import { mlTriageTicket } from "./ticketTriage";
import { cosineSimilarity, textToVector } from "./embeddings";
import { createStubPaymentIntent, confirmStubPaymentIntent } from "../payments/stripe";

describe("ML pipelines", () => {
  it("classifies screen issues via embeddings", async () => {
    const result = await mlClassifyIssue({ description: "cracked screen display touch not working" });
    assert.equal(result.repairTypeName, "Screen Replacement");
    assert.ok(result.confidence > 0.5);
  });

  it("scores QC with hybrid model", async () => {
    const result = await mlScoreQC({ orderId: 1, notes: "All checks passed" });
    assert.ok(result.score >= 85);
    assert.equal(result.modelVersion, "hybrid-v1");
  });

  it("triages tickets with sentiment", () => {
    const result = mlTriageTicket({ subject: "Refund", body: "angry terrible service broken again", customerEmail: "a@b.com" });
    assert.equal(result.sentiment, "negative");
    assert.ok(["high", "urgent"].includes(result.priority));
  });

  it("computes embedding similarity", () => {
    const a = textToVector("screen crack display");
    const b = textToVector("broken screen lcd");
    assert.ok(cosineSimilarity(a, b) > 0);
  });
});

describe("payments stub", () => {
  it("creates and confirms stub payment intent", () => {
    const pi = createStubPaymentIntent({ amount: 99.99, customerEmail: "test@example.com" });
    assert.ok(pi.paymentIntentId.startsWith("pi_stub_"));
    const confirm = confirmStubPaymentIntent(pi.paymentIntentId);
    assert.equal(confirm.status, "succeeded");
  });
});