import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, ArrowRight, Check, Loader2, Clock, Award, Truck } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  useListDevices,
  useListRepairTypes,
  useGetPricing,
  getGetPricingQueryKey,
  useCreateOrder,
} from "@workspace/api-client-react";
import { AiIssueForm } from "@/components/ai-issue-form";
import { PaymentForm } from "@/components/payment-form";
import { useCartStore } from "@/stores/cart-store";
import { Link } from "wouter";

type Step = 1 | 2 | 3 | 4;

const PART_TIER_OPTIONS = [
  { value: "oem", label: "OEM Grade (Original Quality)", desc: "Closest to factory specs. Best longevity." },
  { value: "premium", label: "Premium Aftermarket", desc: "High-quality third-party parts. Great value." },
  { value: "standard", label: "Standard Aftermarket", desc: "Budget-friendly. Functional, no frills." },
] as const;

const SHIPPING_OPTIONS = [
  { value: "overnight", label: "Overnight", desc: "Fastest return shipping", returnDays: 1 },
  { value: "two_day", label: "2-Day", desc: "Standard fast return", returnDays: 2 },
  { value: "ground", label: "Ground (Return Only)", desc: "Economical return shipping", returnDays: 5 },
] as const;

function getEstimatedDate(shippingReturnDays: number): string {
  const est = new Date();
  const totalDays = 2 + 2 + shippingReturnDays; // 2 in-transit + 2 repair + return
  let added = 0;
  while (added < totalDays) {
    est.setDate(est.getDate() + 1);
    const dow = est.getDay();
    if (dow !== 0 && dow !== 6) added++;
  }
  return est.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

const contactSchema = z.object({
  customerName: z.string().min(2, "Name is required"),
  customerEmail: z.string().email("Valid email required"),
  customerPhone: z.string().optional(),
  contactPreference: z.enum(["text", "phone"]),
  issueDescription: z.string().optional(),
  // Shipping address for return device (small shop mail-in)
  shippingStreet: z.string().min(3, "Street address required"),
  shippingCity: z.string().min(2, "City required"),
  shippingState: z.string().min(2, "State required"),
  shippingZip: z.string().min(5, "ZIP required"),
});
type ContactForm = z.infer<typeof contactSchema>;

function StepIndicator({ current, total }: { current: Step; total: number }) {
  return (
    <div className="flex items-center gap-2 mb-8">
      {Array.from({ length: total }).map((_, i) => {
        const n = (i + 1) as Step;
        return (
          <div key={n} className="flex items-center gap-2">
            <div
              className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-semibold transition-all ${
                n < current ? "bg-primary text-primary-foreground" :
                n === current ? "bg-primary text-primary-foreground ring-2 ring-primary/30" :
                "bg-muted text-muted-foreground"
              }`}
              data-testid={`step-indicator-${n}`}
            >
              {n < current ? <Check className="h-3.5 w-3.5" /> : n}
            </div>
            {i < total - 1 && (
              <div className={`h-px w-8 ${n < current ? "bg-primary" : "bg-border"}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function OrderNew() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState<Step>(1);
  const [selectedDeviceId, setSelectedDeviceId] = useState<number | null>(null);
  const [selectedRepairTypeId, setSelectedRepairTypeId] = useState<number | null>(null);
  const [selectedPartTier, setSelectedPartTier] = useState<"oem" | "premium" | "standard">("premium");
  const [selectedShipping, setSelectedShipping] = useState<"overnight" | "two_day" | "ground">("two_day");
  const [paymentIntentId, setPaymentIntentId] = useState<string | null>(null);
  const [paymentError, setPaymentError] = useState("");

  const { data: devices = [], isLoading: devicesLoading } = useListDevices();
  const { data: repairTypes = [], isLoading: repairTypesLoading } = useListRepairTypes();

  const pricingEnabled = !!(selectedDeviceId && selectedRepairTypeId);
  const { data: pricing, isLoading: pricingLoading } = useGetPricing(
    {
      deviceId: selectedDeviceId ?? 0,
      repairTypeId: selectedRepairTypeId ?? 0,
      partTier: selectedPartTier,
      shippingSpeed: selectedShipping,
    },
    {
      query: {
        enabled: pricingEnabled,
        queryKey: getGetPricingQueryKey({
          deviceId: selectedDeviceId ?? 0,
          repairTypeId: selectedRepairTypeId ?? 0,
          partTier: selectedPartTier,
          shippingSpeed: selectedShipping,
        }),
      },
    }
  );

  const createOrder = useCreateOrder();
  const addToCart = useCartStore((s) => s.addItem);
  const cartCount = useCartStore((s) => s.items.length);

  const form = useForm<ContactForm>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      customerName: "",
      customerEmail: "",
      customerPhone: "",
      contactPreference: "text",
      issueDescription: "",
      // new address defaults for Phase 4
      shippingStreet: "",
      shippingCity: "",
      shippingState: "",
      shippingZip: "",
    },
  });

  // Group devices by brand for easy Samsung discovery (Phase 4 small shop focus)
  const grouped = devices.reduce<Record<string, typeof devices>>((acc, d) => {
    let key = "Other";
    const name = (d.displayName || "").toLowerCase();
    const brand = (d.brand || "").toLowerCase();
    if (brand === "apple" || name.includes("iphone")) key = "Apple iPhone";
    else if (brand === "samsung" || name.includes("galaxy") || name.includes("note") || name.includes("z flip") || name.includes("z fold")) key = "Samsung Galaxy";
    else if (brand === "google" || name.includes("pixel")) key = "Google Pixel";
    if (!acc[key]) acc[key] = [];
    acc[key].push(d);
    return acc;
  }, {});

  // Order groups so Samsung is prominent and easy for our main volume
  const groupOrder = ["Samsung Galaxy", "Apple iPhone", "Google Pixel", "Other"];
  const sortedGroups = Object.keys(grouped).sort((a, b) => {
    const ia = groupOrder.indexOf(a); const ib = groupOrder.indexOf(b);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });

  const selectedDevice = devices.find(d => d.id === selectedDeviceId);
  const selectedRepairType = repairTypes.find(r => r.id === selectedRepairTypeId);

  const handleSubmit = async (values: ContactForm) => {
    if (!selectedDeviceId || !selectedRepairTypeId) return;
    if (!paymentIntentId) {
      setPaymentError("Please complete payment first");
      return;
    }
    // Build shipping address as compact string for storage (Phase 4 small shop)
    const shippingAddress = [
      values.shippingStreet,
      values.shippingCity,
      values.shippingState,
      values.shippingZip,
    ].filter(Boolean).join(", ");

    createOrder.mutate(
      {
        data: {
          customerName: values.customerName,
          customerEmail: values.customerEmail,
          customerPhone: values.customerPhone,
          contactPreference: values.contactPreference,
          deviceId: selectedDeviceId,
          repairTypeId: selectedRepairTypeId,
          partTier: selectedPartTier,
          shippingSpeed: selectedShipping,
          issueDescription: values.issueDescription,
          shippingAddress,
        } as any,
      },
      {
        onSuccess: async (order) => {
          await fetch("/api/payments/confirm", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ paymentIntentId, orderId: order.id }),
          });
          setLocation(`/order/${order.orderNumber}`);
        },
      }
    );
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="border-b border-border bg-background/95 backdrop-blur sticky top-0 z-50">
        <div className="max-w-2xl mx-auto px-6 h-14 flex items-center justify-between">
          <button onClick={() => window.history.back()} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors" data-testid="button-back">
            <ArrowLeft className="h-4 w-4" /> Back
          </button>
          <span className="font-bold text-sm">New Repair Order</span>
          <Link href="/cart"><span className="text-sm text-muted-foreground hover:text-foreground cursor-pointer">Cart ({cartCount})</span></Link>
        </div>
      </nav>

      <div className="max-w-2xl mx-auto px-6 py-12">
        <StepIndicator current={step} total={4} />

        {/* Step 1: Device */}
        {step === 1 && (
          <div data-testid="step-device">
            <h1 className="text-2xl font-bold mb-2">Select your device</h1>
            <p className="text-muted-foreground mb-8 text-sm">Choose the device you're sending in for repair.</p>
            {devicesLoading ? (
              <div className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading devices...</div>
            ) : (
              <div className="space-y-6">
                {sortedGroups.map((group) => {
                  const items = grouped[group] || [];
                  return (
                    <div key={group}>
                      <div className="flex items-center gap-2 mb-3">
                        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">{group}</h3>
                        {group === "Samsung Galaxy" && <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/10 text-primary">Most popular</span>}
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {items.map((d) => {
                          const isSelected = selectedDeviceId === d.id;
                          return (
                            <motion.button
                              key={d.id}
                              type="button"
                              whileHover={{ scale: 1.015 }}
                              whileTap={{ scale: 0.985 }}
                              onClick={() => setSelectedDeviceId(d.id)}
                              className={`text-left border rounded-xl p-4 transition-all flex flex-col gap-1.5 min-h-[92px] ${
                                isSelected 
                                  ? "border-primary bg-primary/5 shadow-sm ring-1 ring-primary/20" 
                                  : "border-border hover:border-primary/50 hover:bg-accent/30"
                              }`}
                              data-testid={`option-device-${d.id}`}
                            >
                              <div className="font-medium text-sm leading-tight flex-1">{d.displayName}</div>
                              <div className="flex items-center justify-between text-[10px]">
                                <span className="text-muted-foreground">{(d as any).deviceTier || 'mainstream'}</span>
                                {d.isPremium && <span className="text-primary font-medium">Premium</span>}
                              </div>
                              {isSelected && <div className="text-[10px] text-primary font-medium mt-1">Selected ✓</div>}
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            <div className="mt-8 flex justify-end">
              <Button
                disabled={!selectedDeviceId}
                onClick={() => setStep(2)}
                data-testid="button-next-step1"
              >
                Continue <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 2: Repair type */}
        {step === 2 && (
          <div data-testid="step-repair-type">
            <h1 className="text-2xl font-bold mb-2">Select repair type</h1>
            <p className="text-muted-foreground mb-4 text-sm">
              Repairing: <strong>{selectedDevice?.displayName}</strong>
            </p>
            <div className="mb-6">
              <AiIssueForm
                deviceBrand={selectedDevice?.brand}
                onSuggestion={(name) => {
                  const match = repairTypes.find((rt) => rt.name === name);
                  if (match) setSelectedRepairTypeId(match.id);
                }}
              />
            </div>
            {repairTypesLoading ? (
              <div className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading...</div>
            ) : (
              <div className="grid gap-3">
                {repairTypes.map((rt) => (
                  <button
                    key={rt.id}
                    onClick={() => setSelectedRepairTypeId(rt.id)}
                    className={`w-full text-left border rounded-lg p-4 transition-all duration-200 active:scale-[0.985] ${
                      selectedRepairTypeId === rt.id
                        ? "border-primary bg-primary/5 shadow-sm"
                        : "border-border hover:border-primary/60 hover:-translate-y-0.5 hover:shadow-sm"
                    }`}
                    data-testid={`option-repair-${rt.id}`}
                  >
                    <div className="font-medium text-sm">{rt.name}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{rt.description}</div>
                  </button>
                ))}
              </div>
            )}
            <div className="mt-8 flex justify-between">
              <Button variant="ghost" onClick={() => setStep(1)} data-testid="button-back-step2">
                <ArrowLeft className="mr-1.5 h-4 w-4" /> Back
              </Button>
              <Button
                disabled={!selectedRepairTypeId}
                onClick={() => setStep(3)}
                data-testid="button-next-step2"
              >
                Continue <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Part tier + shipping + pricing */}
        {step === 3 && (
          <div data-testid="step-parts-shipping">
            <h1 className="text-2xl font-bold mb-2">Parts &amp; Shipping</h1>
            <p className="text-muted-foreground mb-8 text-sm">
              Choose your parts tier and return shipping speed.
            </p>

            <div className="mb-8">
              <h3 className="text-sm font-semibold mb-3 uppercase tracking-wide text-muted-foreground">Parts Tier</h3>
              <div className="grid gap-3">
                {PART_TIER_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setSelectedPartTier(opt.value)}
                    className={`w-full text-left border rounded-lg p-4 transition-all duration-200 active:scale-[0.985] ${
                      selectedPartTier === opt.value
                        ? "border-primary bg-primary/5 shadow-sm"
                        : "border-border hover:border-primary/60 hover:-translate-y-0.5 hover:shadow-sm"
                    }`}
                    data-testid={`option-tier-${opt.value}`}
                  >
                    <div className="font-medium text-sm">{opt.label}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-8">
              <h3 className="text-sm font-semibold mb-3 uppercase tracking-wide text-muted-foreground">Return Shipping</h3>
              <div className="grid gap-3">
                {SHIPPING_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setSelectedShipping(opt.value)}
                    className={`w-full text-left border rounded-lg p-4 transition-all duration-200 active:scale-[0.985] ${
                      selectedShipping === opt.value
                        ? "border-primary bg-primary/5 shadow-sm"
                        : "border-border hover:border-primary/60 hover:-translate-y-0.5 hover:shadow-sm"
                    }`}
                    data-testid={`option-shipping-${opt.value}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-medium text-sm">{opt.label}</div>
                      <div className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        Back by {getEstimatedDate(opt.returnDays)}
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Pricing preview */}
            <div className="border border-border rounded-lg p-5 bg-secondary/30">
              <h3 className="text-sm font-semibold mb-3">Price Estimate</h3>
              {pricingLoading ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Calculating...
                </div>
              ) : pricing ? (
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Parts</span><span>${pricing.partCost.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Labor</span><span>${pricing.labor.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Return shipping</span><span>${pricing.shippingCost.toFixed(2)}</span>
                  </div>
                  <div className="border-t border-border pt-2 flex justify-between font-bold text-base">
                    <span>Total</span>
                    <span data-testid="text-total-price">${pricing.total.toFixed(2)}</span>
                  </div>
                  <div className="pt-1 flex items-center gap-1.5 text-xs text-muted-foreground border-t border-border">
                    <Award className="h-3 w-3 text-green-500" />
                    <span>90-day warranty included · No fix, no fee guarantee</span>
                  </div>
                </div>
              ) : (
                <div className="text-sm text-muted-foreground">Select device and repair type first</div>
              )}
            </div>

            <div className="mt-8 flex justify-between items-center gap-2">
              <Button variant="ghost" onClick={() => setStep(2)} data-testid="button-back-step3">
                <ArrowLeft className="mr-1.5 h-4 w-4" /> Back
              </Button>
              <div className="flex gap-2">
                {pricing && selectedDevice && selectedRepairType && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      addToCart({
                        deviceId: selectedDeviceId!,
                        deviceDisplayName: selectedDevice.displayName,
                        repairTypeId: selectedRepairTypeId!,
                        repairTypeName: selectedRepairType.name,
                        partTier: selectedPartTier,
                        shippingSpeed: selectedShipping,
                        estimatedTotal: pricing.total,
                      });
                    }}
                  >
                    Add to cart
                  </Button>
                )}
                <Button onClick={() => setStep(4)} data-testid="button-next-step3">
                  Continue <ArrowRight className="ml-1.5 h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Contact info + submit */}
        {step === 4 && (
          <div data-testid="step-contact">
            <h1 className="text-2xl font-bold mb-2">Your information</h1>
            <p className="text-muted-foreground mb-8 text-sm">
              Where we'll send updates and your repaired device.
            </p>

            {/* Summary */}
            <div className="border border-border rounded-lg p-4 mb-8 bg-secondary/30 space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Device</span>
                <span className="font-medium">{selectedDevice?.displayName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Repair</span>
                <span className="font-medium">{selectedRepairType?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Parts tier</span>
                <span className="font-medium capitalize">{selectedPartTier}</span>
              </div>
              {pricing && (
                <div className="flex justify-between border-t border-border pt-1 mt-1 font-bold">
                  <span>Total</span>
                  <span>${pricing.total.toFixed(2)}</span>
                </div>
              )}
            </div>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-5">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="customerName"
                    render={({ field }) => (
                      <FormItem className="col-span-2">
                        <FormLabel>Full Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Jane Smith" {...field} data-testid="input-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="customerEmail"
                    render={({ field }) => (
                      <FormItem className="col-span-2 sm:col-span-1">
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input type="email" placeholder="jane@example.com" {...field} data-testid="input-email" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="customerPhone"
                    render={({ field }) => (
                      <FormItem className="col-span-2 sm:col-span-1">
                        <FormLabel>Phone (optional)</FormLabel>
                        <FormControl>
                          <Input type="tel" placeholder="+1 555 000 0000" {...field} data-testid="input-phone" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="contactPreference"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Preferred contact method</FormLabel>
                      <FormControl>
                        <RadioGroup
                          value={field.value}
                          onValueChange={field.onChange}
                          className="flex gap-4"
                          data-testid="radio-contact"
                        >
                          <div className="flex items-center gap-2">
                            <RadioGroupItem value="text" id="contact-text" data-testid="radio-text" />
                            <Label htmlFor="contact-text">Text</Label>
                          </div>
                          <div className="flex items-center gap-2">
                            <RadioGroupItem value="phone" id="contact-phone" data-testid="radio-phone" />
                            <Label htmlFor="contact-phone">Phone call</Label>
                          </div>
                        </RadioGroup>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="issueDescription"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Issue description (optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="Any details about the damage or issue..." {...field} data-testid="input-issue" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Shipping address for return - required for mail-in (Phase 4) */}
                <div className="pt-2 border-t border-border">
                  <div className="text-sm font-medium mb-2 flex items-center gap-2">
                    <Truck className="h-4 w-4" /> Return shipping address (where we ship your repaired device)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <FormField
                      control={form.control}
                      name="shippingStreet"
                      render={({ field }) => (
                        <FormItem className="sm:col-span-2">
                          <FormLabel className="text-xs">Street address</FormLabel>
                          <FormControl>
                            <Input placeholder="123 Main St, Apt 4B" {...field} data-testid="input-ship-street" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="shippingCity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">City</FormLabel>
                          <FormControl>
                            <Input placeholder="Austin" {...field} data-testid="input-ship-city" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <FormField
                        control={form.control}
                        name="shippingState"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs">State</FormLabel>
                            <FormControl>
                              <Input placeholder="TX" {...field} data-testid="input-ship-state" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="shippingZip"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs">ZIP</FormLabel>
                            <FormControl>
                              <Input placeholder="78701" {...field} data-testid="input-ship-zip" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </div>

                {pricing && form.watch("customerEmail") && (
                  <PaymentForm
                    amount={pricing.total}
                    customerEmail={form.watch("customerEmail")}
                    onSuccess={(piId) => { setPaymentIntentId(piId); setPaymentError(""); }}
                    onError={(msg) => setPaymentError(msg)}
                  />
                )}
                {paymentError && <p className="text-sm text-destructive">{paymentError}</p>}
                {paymentIntentId && <p className="text-sm text-green-600">Payment authorized — ready to place order</p>}

                <div className="flex justify-between pt-4">
                  <Button type="button" variant="ghost" onClick={() => setStep(3)} data-testid="button-back-step4">
                    <ArrowLeft className="mr-1.5 h-4 w-4" /> Back
                  </Button>
                  <Button
                    type="submit"
                    disabled={createOrder.isPending || !paymentIntentId}
                    className="px-8"
                    data-testid="button-submit-order"
                  >
                    {createOrder.isPending ? (
                      <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Placing order...</>
                    ) : (
                      <>Place Order &amp; Pay ${pricing?.total.toFixed(2) ?? "—"}</>
                    )}
                  </Button>
                </div>
              </form>
            </Form>
          </div>
        )}
      </div>
    </div>
  );
}
