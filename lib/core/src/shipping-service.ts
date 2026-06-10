export interface ShippingLabelRequest {
  orderNumber: string;
  customerName: string;
  returnAddress?: {
    street: string;
    city: string;
    state: string;
    zip: string;
  };
}

export interface ShippingLabelResult {
  trackingNumber: string;
  carrier: string;
  labelUrl: string | null;
  estimatedDelivery: string | null;
}

/** Stub shipping provider — replace with Shippo/USPS integration in production. */
export async function createReturnLabel(
  request: ShippingLabelRequest,
): Promise<ShippingLabelResult> {
  const suffix = request.orderNumber.replace(/[^A-Z0-9]/gi, "").slice(-8);
  return {
    trackingNumber: `1Z999AA1${suffix}0000000`,
    carrier: "USPS",
    labelUrl: null,
    estimatedDelivery: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
  };
}

export function getInboundInstructions(orderNumber: string): string {
  return [
    "SwiftFix Repairs — Device Intake",
    "",
    `Order: ${orderNumber}`,
    "",
    "1. Power off your device and remove SIM card if applicable.",
    "2. Place device in a padded mailer or small box.",
    "3. Include a note with your order number inside the package.",
    "4. Ship to: SwiftFix Repairs, 123 Repair Lane, Austin, TX 78701",
    "5. Use any carrier with tracking — keep your receipt.",
  ].join("\n");
}