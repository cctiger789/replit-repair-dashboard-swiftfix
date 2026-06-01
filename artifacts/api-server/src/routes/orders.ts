import { Router, type IRouter } from "express";
import { eq, desc, sql, and } from "drizzle-orm";
import { db, ordersTable, devicesTable, repairTypesTable, timelineEventsTable } from "@workspace/db";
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

// Serialize Date objects to ISO strings for Zod (which expects string dates)
const s = (data: unknown): unknown => JSON.parse(JSON.stringify(data));

// Pricing helpers (replicated from catalog so we don't need cross-imports)
const PART_COST_MAP: Record<string, Record<string, number>> = {
  oem: { screen: 80, battery: 40, back_glass: 35, charging_port: 25, camera_lens: 30, diagnostic: 0, other: 20 },
  premium: { screen: 55, battery: 30, back_glass: 25, charging_port: 20, camera_lens: 22, diagnostic: 0, other: 15 },
  standard: { screen: 30, battery: 18, back_glass: 18, charging_port: 14, camera_lens: 15, diagnostic: 0, other: 10 },
};
const SHIPPING_COST_MAP: Record<string, number> = {
  overnight: 35,
  two_day: 20,
  ground: 8,
};

function generateOrderNumber(): string {
  const ts = Date.now().toString(36).toUpperCase();
  const rnd = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `SF-${ts}-${rnd}`;
}

function calcPricing(
  repairTypeName: string,
  baseLabor: number,
  requiresPartTier: boolean,
  isPremium: boolean,
  partTier: string,
  shippingSpeed: string,
) {
  const repairKey = repairTypeName.toLowerCase().replace(/\s+/g, "_").replace("replacement", "").trim();
  const tierCosts = PART_COST_MAP[partTier] ?? PART_COST_MAP["standard"];
  let partCost = 0;
  if (requiresPartTier) {
    partCost = Object.entries(tierCosts).find(([k]) => repairKey.includes(k))?.[1] ?? tierCosts.other ?? 20;
    if (isPremium) partCost = Math.round(partCost * 1.4);
  }
  let labor = baseLabor;
  if (isPremium) labor = Math.round(labor * 1.35);
  const shippingCost = SHIPPING_COST_MAP[shippingSpeed] ?? 20;
  return { partCost, laborCost: labor, shippingCost, total: partCost + labor + shippingCost };
}

// Admin: list all orders
router.get("/orders", async (req, res): Promise<void> => {
  const parsed = ListOrdersQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { status, limit = 50, offset = 0 } = parsed.data;
  let query = db.select().from(ordersTable).orderBy(desc(ordersTable.createdAt));
  if (status) {
    const results = await db.select().from(ordersTable)
      .where(eq(ordersTable.status, status))
      .orderBy(desc(ordersTable.createdAt))
      .limit(limit)
      .offset(offset);
    res.json(ListOrdersResponse.parse(s(results)));
    return;
  }
  const results = await query.limit(limit).offset(offset);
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

  const pricing = calcPricing(
    repairType.name,
    repairType.baseLabor,
    repairType.requiresPartTier,
    device.isPremium,
    data.partTier,
    data.shippingSpeed,
  );

  const orderNumber = generateOrderNumber();

  const [order] = await db.insert(ordersTable).values({
    orderNumber,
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
    partCost: pricing.partCost,
    laborCost: pricing.laborCost,
    shippingCost: pricing.shippingCost,
    totalPrice: pricing.total,
    issueDescription: data.issueDescription ?? null,
    isPaid: true, // upfront payment assumed
  }).returning();

  // Create initial timeline event
  await db.insert(timelineEventsTable).values({
    orderId: order.id,
    status: "pending",
    note: "Order created and payment confirmed",
  });

  res.status(201).json(GetOrderResponse.parse(s(order)));
});

// Admin: pipeline stats
router.get("/orders/stats", async (_req, res): Promise<void> => {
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
router.get("/orders/activity", async (req, res): Promise<void> => {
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
router.get("/orders/:id", async (req, res): Promise<void> => {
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
router.patch("/orders/:id/status", async (req, res): Promise<void> => {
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

  res.json(UpdateOrderStatusResponse.parse(s(order)));
});

// Admin: set return tracking number
router.patch("/orders/:id/tracking", async (req, res): Promise<void> => {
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
router.get("/orders/:id/timeline", async (req, res): Promise<void> => {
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
