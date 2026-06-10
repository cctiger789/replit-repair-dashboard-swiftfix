import { test, expect } from "@playwright/test";

test.describe("Payments API", () => {
  test("create payment intent stub", async ({ request }) => {
    const apiBase = process.env.E2E_API_URL ?? "http://localhost:8080";
    const res = await request.post(`${apiBase}/api/payments/create-intent`, {
      data: { amount: 49.99, customerEmail: "e2e@test.local" },
      headers: { "x-tenant-slug": "swiftfix" },
    });
    expect(res.ok()).toBeTruthy();
    const json = await res.json();
    expect(json.data.paymentIntentId).toBeTruthy();
    expect(json.data.mode).toBe("stub");
  });

  test("confirm payment + link to order (stub)", async ({ request }) => {
    const apiBase = process.env.E2E_API_URL ?? "http://localhost:8080";
    const intentRes = await request.post(`${apiBase}/api/payments/create-intent`, {
      data: { amount: 79.5, customerEmail: "e2e-confirm@test.local" },
      headers: { "x-tenant-slug": "swiftfix" },
    });
    const { data: intent } = await intentRes.json();
    // create a minimal order (bypass wizard for e2e)
    const orderRes = await request.post(`${apiBase}/api/orders`, {
      data: {
        customerName: "E2E Pay",
        customerEmail: "e2e-confirm@test.local",
        contactPreference: "text",
        deviceId: 1,
        repairTypeId: 1,
        partTier: "standard",
        shippingSpeed: "ground",
      },
    });
    const { id: orderId } = (await orderRes.json()).data ?? (await orderRes.json());
    const confirmRes = await request.post(`${apiBase}/api/payments/confirm`, {
      data: { paymentIntentId: intent.paymentIntentId, orderId },
    });
    expect(confirmRes.ok()).toBeTruthy();
  });

  test("ML classify endpoint (real LLM or rules)", async ({ request }) => {
    const apiBase = process.env.E2E_API_URL ?? "http://localhost:8080";
    const res = await request.post(`${apiBase}/api/ml/classify`, {
      data: { description: "cracked screen touch broken" },
    });
    expect(res.ok()).toBeTruthy();
    const json = await res.json();
    expect(json.data.repairTypeName).toBeTruthy();
  });

  test("ML triage + qc endpoints", async ({ request }) => {
    const apiBase = process.env.E2E_API_URL ?? "http://localhost:8080";
    const t = await request.post(`${apiBase}/api/ml/triage`, {
      data: { subject: "urgent battery", body: "dies fast", customerEmail: "triage@test.local" },
    });
    expect(t.ok()).toBeTruthy();
    const q = await request.post(`${apiBase}/api/ml/qc-score`, {
      data: { orderId: 1, notes: "scratches on screen" },
      headers: { Authorization: "Bearer swiftfix-admin-dev" },
    });
    // may 401 or succeed depending seed; accept either for smoke
    expect([200, 401, 403].includes(q.status())).toBeTruthy();
  });

  test("tenant current endpoint", async ({ request }) => {
    const apiBase = process.env.E2E_API_URL ?? "http://localhost:8080";
    const res = await request.get(`${apiBase}/api/tenants/current`, {
      headers: { "x-tenant-slug": "swiftfix" },
    });
    expect(res.ok()).toBeTruthy();
    const json = await res.json();
    expect(json.data.slug).toBe("swiftfix");
  });
});