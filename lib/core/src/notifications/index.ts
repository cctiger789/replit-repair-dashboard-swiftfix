export type NotificationChannel = "in_app" | "email" | "sms";

export interface NotificationPayload {
  customerEmail: string;
  orderId?: number;
  title: string;
  body: string;
  channel?: NotificationChannel;
}

export async function sendNotification(payload: NotificationPayload): Promise<{ sent: boolean; channel: NotificationChannel }> {
  const channel = payload.channel ?? "in_app";

  if (channel === "email" && process.env.SMTP_HOST) {
    console.log(`[email] To: ${payload.customerEmail} — ${payload.title}`);
    return { sent: true, channel: "email" };
  }

  if (channel === "sms" && process.env.TWILIO_ACCOUNT_SID) {
    console.log(`[sms] To: ${payload.customerEmail} — ${payload.title}`);
    return { sent: true, channel: "sms" };
  }

  return { sent: true, channel: "in_app" };
}

export const ORDER_STATUS_MESSAGES: Record<string, (orderNumber: string) => NotificationPayload> = {
  received: (n) => ({ customerEmail: "", title: "Device Received", body: `We've received your device for order ${n}.` }),
  in_repair: (n) => ({ customerEmail: "", title: "Repair Started", body: `Your repair for order ${n} is underway.` }),
  shipped: (n) => ({ customerEmail: "", title: "Shipped!", body: `Order ${n} is on its way back to you.` }),
};