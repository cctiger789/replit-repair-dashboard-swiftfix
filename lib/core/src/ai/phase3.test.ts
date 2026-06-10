import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { analyzeQC } from "./qc-engine";
import { decideWarranty } from "./warranty-decision";
import { triageTicket } from "./ticket-triage";
import { detectFraud } from "./fraud-detection";
import { checkSLA } from "../sla";

describe("AI QC engine", () => {
  it("scores clean notes highly", async () => {
    const result = await analyzeQC({ orderId: 1, notes: "All checks passed" });
    assert.ok(result.score >= 85);
    assert.equal(result.decision, "pass");
  });

  it("penalizes defect keywords", async () => {
    const result = await analyzeQC({ orderId: 1, notes: "scratch on screen, touch ghosting" });
    assert.ok(result.defects.length > 0);
    assert.ok(result.score < 85);
  });
});

describe("warranty decision", () => {
  it("denies outside window", () => {
    const r = decideWarranty({ qcScore: 90, orderAgeDays: 100, priorClaimCount: 0, reason: "screen issue" });
    assert.equal(r.decision, "denied");
  });

  it("approves valid claim", () => {
    const r = decideWarranty({ qcScore: 90, orderAgeDays: 30, priorClaimCount: 0, reason: "screen flickering" });
    assert.equal(r.decision, "approved");
  });
});

describe("ticket triage", () => {
  it("escalates urgent tickets", () => {
    const r = triageTicket({ subject: "URGENT", body: "device not working", customerEmail: "a@b.com" });
    assert.equal(r.priority, "urgent");
  });
});

describe("fraud detection", () => {
  it("flags high velocity with elevated refunds", () => {
    const r = detectFraud({
      customerEmail: "user@test.com",
      recentOrderCount: 10,
      recentRefundTotal: 250,
      recentPromoUses: 4,
    });
    assert.ok(r.flagged);
    assert.ok(r.riskScore >= 50);
  });
});

describe("SLA check", () => {
  it("detects breach", () => {
    const old = new Date(Date.now() - 100 * 3600000);
    const r = checkSLA({ status: "in_repair", createdAt: old });
    assert.equal(r.breached, true);
  });
});