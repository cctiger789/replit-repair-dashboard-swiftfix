import { Router, type IRouter, type Request } from "express";
import { requireAdmin } from "../middlewares/admin-auth";
import { eq, desc, sql, and } from "drizzle-orm";
import {
  db, ordersTable, devicesTable, repairTypesTable, timelineEventsTable,
  pricingRulesTable, promoCodesTable, notificationsTable, locationsTable, tenantsTable,
} from "@workspace/db";
import { tenantMiddleware, type RequestWithTenant } from "../middlewares/tenant";
import {
  getQuote, pricingRuleFromDb, applyPromoCode, detectFraud, type DeviceTier,
} from "@workspace/core";
import { logAuditEvent } from "../lib/audit-logger";
import { evaluateOrderSLA } from "../lib/sla-service";
import { z } from "zod";
import {
  CreateOrderBody,
  ListOrdersQueryParams,
  GetOrderParams,
  TrackOrderParams,
  UpdateOrderStatusParams,
  UpdateOrderStatusBody,
  UpdateOrderTrackingParams,
  UpdateOrderTrackingBody,
  GetOrderTimelineParams,
  ListOrdersResponse,
  GetOrderResponse,
  TrackOrderResponse,
  UpdateOrderStatusResponse,
  UpdateOrderTrackingResponse,
  GetOrderTimelineResponse,
  GetOrderStatsResponse,
  GetRecentActivityQueryParams,
  GetRecentActivityResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();
router.use(tenantMiddleware());

// Serialize Date objects to ISO strings for Zod (which expects string dates)
const s = (data: unknown): unknown => JSON.parse(JSON.stringify(data));

async function resolveTenantIdFromRequest(req: RequestWithTenant): Promise<number> {
  if (req.tenant?.tenantId) return req.tenant.tenantId;
  const slug = (req.headers["x-tenant-slug"] as string) ?? "swiftfix";
  const [t] = await db.select().from(tenantsTable).where(eq(tenantsTable.slug, slug));
  return t?.id ?? 1;
}

function generateOrderNumber(): string {
  const ts = Date.now().toString(36).toUpperCase();
  const rnd = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `SF-${ts}-${rnd}`;
}

async function calcPricing(
  repairTypeName: string,
  baseLabor: number,
  requiresPartTier: boolean,
  deviceTier: string,
  isPremium: boolean,
  partTier: string,
  shippingSpeed: string,
) {
  const rules = (await db.select().from(pricingRulesTable)).map(pricingRuleFromDb);
  const quote = getQuote({
    repairTypeName,
    baseLabor,
    requiresPartTier,
    deviceTier: (deviceTier ?? "mainstream") as DeviceTier,
    isPremium,
    partTier: partTier as "oem" | "premium" | "standard",
    shippingMethod: shippingSpeed as "overnight" | "two_day" | "ground",
    rules,
  });
  return {
    partCost: quote.partCost,
    laborCost: quote.labor,
    shippingCost: quote.shipping,
    total: quote.total,
  };
}

// Admin: list all orders
router.get("/orders", requireAdmin, async (req: RequestWithTenant, res): Promise<void> => {
  const parsed = ListOrdersQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { status, limit = 50, offset = 0 } = parsed.data;
  const tenantId = req.tenant?.tenantId ?? 1;
  const conditions = status
    ? and(eq(ordersTable.tenantId, tenantId), eq(ordersTable.status, status))
    : eq(ordersTable.tenantId, tenantId);
  const results = await db.select().from(ordersTable)
    .where(conditions)
    .orderBy(desc(ordersTable.createdAt))
    .limit(limit)
    .offset(offset);
  res.json(ListOrdersResponse.parse(s(results)));
});

// Customer: create order
router.post("/orders", async (req, res): Promise<void> => {
  const parsed = CreateOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const data = parsed.data;

  const [device] = await db.select().from(devicesTable).where(eq(devicesTable.id, data.deviceId));
  const [repairType] = await db.select().from(repairTypesTable).where(eq(repairTypesTable.id, data.repairTypeId));

  if (!device || !repairType) {
    res.status(400).json({ error: "Invalid device or repair type" });
    return;
  }

  const pricing = await calcPricing(
    repairType.name,
    repairType.baseLabor,
    repairType.requiresPartTier,
    device.deviceTier ?? "mainstream",
    device.isPremium,
    data.partTier,
    data.shippingSpeed,
  );

  let discountAmount = 0;
  let promoCode: string | null = null;
  const bodyPromo = (req.body as { promoCode?: string }).promoCode;
  if (bodyPromo) {
    const [promo] = await db.select().from(promoCodesTable).where(eq(promoCodesTable.code, bodyPromo.toUpperCase()));
    if (promo) {
      const result = applyPromoCode(pricing.total, {
        code: promo.code,
        discountType: promo.discountType as "percent" | "flat",
        discountValue: promo.discountValue,
        minOrderTotal: promo.minOrderTotal ?? 0,
        maxUses: promo.maxUses,
        usedCount: promo.usedCount,
        active: promo.active,
        expiresAt: promo.expiresAt,
      });
      if (result.valid) {
        discountAmount = result.discountAmount;
        promoCode = promo.code;
        await db.update(promoCodesTable).set({ usedCount: promo.usedCount + 1 }).where(eq(promoCodesTable.id, promo.id));
      }
    }
  }

  const estimatedCompletion = new Date();
  estimatedCompletion.setDate(estimatedCompletion.getDate() + 3);

  const orderNumber = generateOrderNumber();
  const bulkGroupId = (req.body as { bulkGroupId?: string }).bulkGroupId ?? null;

  const recentOrders = await db.select().from(ordersTable)
    .where(eq(ordersTable.customerEmail, data.customerEmail));
  const dayAgo = Date.now() - 86400000;
  const recentCount = recentOrders.filter((o) => o.createdAt.getTime() > dayAgo).length;
  const fraudCheck = detectFraud({
    customerEmail: data.customerEmail,
    promoCode: bodyPromo,
    recentOrderCount: recentCount,
    recentRefundTotal: recentOrders.reduce((s, o) => s + (o.refundAmount ?? 0), 0),
    recentPromoUses: bodyPromo ? 1 : 0,
  });

  const [primaryLocation] = await db.select().from(locationsTable)
    .where(eq(locationsTable.isPrimary, true));
  const tenantId = await resolveTenantIdFromRequest(req);

  // Phase 4: capture shipping address from customer wizard (string or JSON ok)
  const rawBody = req.body as any;
  const shippingAddress = rawBody?.shippingAddress || (data as any)?.shippingAddress || null;

  const [order] = await db.insert(ordersTable).values({
    orderNumber,
    bulkGroupId,
    customerName: data.customerName,
    customerEmail: data.customerEmail,
    customerPhone: data.customerPhone ?? null,
    contactPreference: data.contactPreference,
    deviceId: data.deviceId,
    deviceDisplayName: device.displayName,
    repairTypeId: data.repairTypeId,
    repairTypeName: repairType.name,
    partTier: data.partTier,
    shippingSpeed: data.shippingSpeed,
    status: "pending",
    tenantId,
    locationId: primaryLocation?.id ?? null,
    promoCode,
    discountAmount,
    partCost: pricing.partCost,
    laborCost: pricing.laborCost,
    shippingCost: pricing.shippingCost,
    totalPrice: pricing.total - discountAmount,
    issueDescription: data.issueDescription ?? null,
    shippingAddress: typeof shippingAddress === "string" ? shippingAddress : (shippingAddress ? JSON.stringify(shippingAddress) : null),
    estimatedCompletion: estimatedCompletion.toISOString().split("T")[0],
    isPaid: false,
  }).returning();

  await db.insert(timelineEventsTable).values({
    orderId: order.id,
    status: "pending",
    note: "Order created — awaiting payment confirmation",
  });

  await db.insert(notificationsTable).values({
    customerEmail: data.customerEmail,
    orderId: order.id,
    title: "Order Confirmed",
    body: `Your repair order ${orderNumber} has been placed. Total: $${(pricing.total - discountAmount).toFixed(2)}`,
    channel: "in_app",
  });

  await logAuditEvent({
    entityType: "order",
    entityId: order.id,
    action: "created",
    actor: data.customerEmail,
    metadata: fraudCheck.flagged ? { fraudCheck } : undefined,
  });

  const response = GetOrderResponse.parse(s(order));
  res.status(201).json(fraudCheck.flagged ? { ...response, meta: { fraudCheck } } : response);
});

// Customer: order history by email
router.get("/orders/history", async (req, res): Promise<void> => {
  const email = req.query.email as string;
  if (!email) {
    res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "email required" } });
    return;
  }
  const orders = await db.select().from(ordersTable)
    .where(eq(ordersTable.customerEmail, email))
    .orderBy(desc(ordersTable.createdAt));
  res.json({ data: s(orders) });
});

// Customer: bulk checkout (multi-device cart)
router.post("/orders/bulk", async (req, res): Promise<void> => {
  const schema = z.object({
    customerName: z.string(),
    customerEmail: z.string().email(),
    customerPhone: z.string().optional(),
    contactPreference: z.enum(["text", "phone"]),
    promoCode: z.string().optional(),
    items: z.array(z.object({
      deviceId: z.number(),
      repairTypeId: z.number(),
      partTier: z.enum(["oem", "premium", "standard"]),
      shippingSpeed: z.enum(["overnight", "two_day", "ground"]),
      issueDescription: z.string().optional(),
    })).min(1).max(5),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const bulkGroupId = `BG-${Date.now().toString(36).toUpperCase()}`;
  const created = [];

  for (const item of parsed.data.items) {
    req.body = {
      ...parsed.data,
      ...item,
      bulkGroupId,
      promoCode: parsed.data.promoCode,
    };
    const [device] = await db.select().from(devicesTable).where(eq(devicesTable.id, item.deviceId));
    const [repairType] = await db.select().from(repairTypesTable).where(eq(repairTypesTable.id, item.repairTypeId));
    if (!device || !repairType) continue;

    const pricing = await calcPricing(
      repairType.name, repairType.baseLabor, repairType.requiresPartTier,
      device.deviceTier ?? "mainstream", device.isPremium, item.partTier, item.shippingSpeed,
    );

    const orderNumber = generateOrderNumber();
    const [order] = await db.insert(ordersTable).values({
      orderNumber,
      bulkGroupId,
      customerName: parsed.data.customerName,
      customerEmail: parsed.data.customerEmail,
      customerPhone: parsed.data.customerPhone ?? null,
      contactPreference: parsed.data.contactPreference,
      deviceId: item.deviceId,
      deviceDisplayName: device.displayName,
      repairTypeId: item.repairTypeId,
      repairTypeName: repairType.name,
      partTier: item.partTier,
      shippingSpeed: item.shippingSpeed,
      status: "pending",
      partCost: pricing.partCost,
      laborCost: pricing.laborCost,
      shippingCost: pricing.shippingCost,
      totalPrice: pricing.total,
      issueDescription: item.issueDescription ?? null,
      isPaid: true,
    }).returning();

    await db.insert(timelineEventsTable).values({ orderId: order.id, status: "pending", note: "Bulk order created" });
    created.push(order);
  }

  res.status(201).json({ data: s(created), meta: { bulkGroupId, count: created.length } });
});

// Admin: bulk status update
router.patch("/orders/bulk/status", requireAdmin, async (req, res): Promise<void> => {
  const schema = z.object({
    orderIds: z.array(z.number()).min(1),
    status: z.enum(["pending", "received", "in_queue", "in_repair", "quality_check", "completed", "shipped"]),
    note: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updated = [];
  for (const id of parsed.data.orderIds) {
    const [order] = await db.update(ordersTable).set({ status: parsed.data.status }).where(eq(ordersTable.id, id)).returning();
    if (order) {
      await db.insert(timelineEventsTable).values({
        orderId: order.id,
        status: parsed.data.status,
        note: parsed.data.note ?? "Bulk status update",
      });
      updated.push(order);
    }
  }
  res.json({ data: s(updated) });
});

// Admin: partial refund
router.patch("/orders/:id/refund", requireAdmin, async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const schema = z.object({ amount: z.number().positive(), reason: z.string().optional() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [existing] = await db.select().from(ordersTable).where(eq(ordersTable.id, id));
  if (!existing) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  const [order] = await db.update(ordersTable)
    .set({ refundAmount: (existing.refundAmount ?? 0) + parsed.data.amount })
    .where(eq(ordersTable.id, id))
    .returning();

  await db.insert(timelineEventsTable).values({
    orderId: id,
    status: existing.status,
    note: `Refund issued: $${parsed.data.amount}${parsed.data.reason ? ` — ${parsed.data.reason}` : ""}`,
  });

  const fraudCheck = detectFraud({
    customerEmail: existing.customerEmail,
    refundAmount: parsed.data.amount,
    recentOrderCount: 1,
    recentRefundTotal: (existing.refundAmount ?? 0) + parsed.data.amount,
    recentPromoUses: 0,
  });
  await logAuditEvent({
    entityType: "order",
    entityId: id,
    action: "refund",
    actor: "admin",
    metadata: { amount: parsed.data.amount, fraudCheck },
  });

  res.json({ data: s(order), meta: { fraudCheck } });
});

// Admin: pipeline stats
router.get("/orders/stats", requireAdmin, async (_req, res): Promise<void> => {
  const allOrders = await db.select().from(ordersTable);

  const byStatus: Record<string, number> = {};
  let totalRevenue = 0;
  let completedToday = 0;
  let activeRepairs = 0;
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  for (const o of allOrders) {
    byStatus[o.status] = (byStatus[o.status] ?? 0) + 1;
    totalRevenue += o.totalPrice;
    if (["received", "in_queue", "in_repair", "quality_check"].includes(o.status)) {
      activeRepairs++;
    }
    if (o.status === "completed" && o.updatedAt >= todayStart) {
      completedToday++;
    }
  }

  // Average turnaround: for completed/shipped orders
  const doneOrders = allOrders.filter((o) => ["completed", "shipped"].includes(o.status));
  let avgTurnaroundHours: number | null = null;
  if (doneOrders.length > 0) {
    const totalHours = doneOrders.reduce((acc, o) => {
      const diff = (o.updatedAt.getTime() - o.createdAt.getTime()) / (1000 * 60 * 60);
      return acc + diff;
    }, 0);
    avgTurnaroundHours = Math.round((totalHours / doneOrders.length) * 10) / 10;
  }

  res.json(GetOrderStatsResponse.parse({
    total: allOrders.length,
    byStatus,
    totalRevenue: Math.round(totalRevenue * 100) / 100,
    avgTurnaroundHours,
    activeRepairs,
    completedToday,
  }));
});

// Admin: recent activity feed
router.get("/orders/activity", requireAdmin, async (req, res): Promise<void> => {
  const parsed = GetRecentActivityQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const limit = parsed.data.limit ?? 20;

  const events = await db
    .select({
      id: timelineEventsTable.id,
      orderId: timelineEventsTable.orderId,
      orderNumber: ordersTable.orderNumber,
      customerName: ordersTable.customerName,
      deviceDisplayName: ordersTable.deviceDisplayName,
      status: timelineEventsTable.status,
      note: timelineEventsTable.note,
      timestamp: timelineEventsTable.timestamp,
    })
    .from(timelineEventsTable)
    .innerJoin(ordersTable, eq(timelineEventsTable.orderId, ordersTable.id))
    .orderBy(desc(timelineEventsTable.timestamp))
    .limit(limit);

  res.json(GetRecentActivityResponse.parse(s(events)));
});

// Customer: track by order number
router.get("/orders/track/:orderNumber", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.orderNumber) ? req.params.orderNumber[0] : req.params.orderNumber;
  const params = TrackOrderParams.safeParse({ orderNumber: raw });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [order] = await db.select().from(ordersTable).where(eq(ordersTable.orderNumber, params.data.orderNumber));
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  const timeline = await db.select().from(timelineEventsTable)
    .where(eq(timelineEventsTable.orderId, order.id))
    .orderBy(timelineEventsTable.timestamp);

  res.json(TrackOrderResponse.parse(s({ order, timeline })));
});

// Admin: get order by ID
router.get("/orders/:id", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetOrderParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [order] = await db.select().from(ordersTable).where(eq(ordersTable.id, params.data.id));
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  const timeline = await db.select().from(timelineEventsTable)
    .where(eq(timelineEventsTable.orderId, order.id))
    .orderBy(timelineEventsTable.timestamp);

  res.json(GetOrderResponse.parse(s({ order, timeline })));
});

// Admin: update status
router.patch("/orders/:id/status", requireAdmin, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = UpdateOrderStatusParams.safeParse({ id: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdateOrderStatusBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [order] = await db.update(ordersTable)
    .set({ status: body.data.status })
    .where(eq(ordersTable.id, params.data.id))
    .returning();

  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  await db.insert(timelineEventsTable).values({
    orderId: order.id,
    status: body.data.status,
    note: body.data.note ?? null,
  });

  evaluateOrderSLA(order.id).catch(() => {});
  await logAuditEvent({
    entityType: "order",
    entityId: order.id,
    action: `status_${body.data.status}`,
    actor: "admin",
  });

  res.json(UpdateOrderStatusResponse.parse(s(order)));
});

// Admin: set return tracking number
router.patch("/orders/:id/tracking", requireAdmin, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = UpdateOrderTrackingParams.safeParse({ id: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdateOrderTrackingBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [order] = await db.update(ordersTable)
    .set({ returnTrackingNumber: body.data.returnTrackingNumber, status: "shipped" })
    .where(eq(ordersTable.id, params.data.id))
    .returning();

  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  await db.insert(timelineEventsTable).values({
    orderId: order.id,
    status: "shipped",
    note: `Return tracking: ${body.data.returnTrackingNumber}`,
  });

  res.json(UpdateOrderTrackingResponse.parse(s(order)));
});

// Admin: order timeline
router.get("/orders/:id/timeline", requireAdmin, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetOrderTimelineParams.safeParse({ id: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [order] = await db.select().from(ordersTable).where(eq(ordersTable.id, params.data.id));
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  const timeline = await db.select().from(timelineEventsTable)
    .where(eq(timelineEventsTable.orderId, params.data.id))
    .orderBy(timelineEventsTable.timestamp);

  res.json(GetOrderTimelineResponse.parse(s(timeline)));
});

export default router;
