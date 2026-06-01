import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, ArrowRight, Check, Loader2, Clock, Award } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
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

  const form = useForm<ContactForm>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      customerName: "",
      customerEmail: "",
      customerPhone: "",
      contactPreference: "text",
      issueDescription: "",
    },
  });

  // Group devices by series
  const grouped = devices.reduce<Record<string, typeof devices>>((acc, d) => {
    const key = d.displayName.includes("iPhone") ? "iPhones" :
                d.displayName.includes("Galaxy S") ? "Samsung Galaxy S" :
                d.displayName.includes("Note") ? "Samsung Galaxy Note" :
                "Samsung Galaxy A";
    if (!acc[key]) acc[key] = [];
    acc[key].push(d);
    return acc;
  }, {});

  const selectedDevice = devices.find(d => d.id === selectedDeviceId);
  const selectedRepairType = repairTypes.find(r => r.id === selectedRepairTypeId);

  const handleSubmit = async (values: ContactForm) => {
    if (!selectedDeviceId || !selectedRepairTypeId) return;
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
        },
      },
      {
        onSuccess: (order) => {
          setLocation(`/track/${order.orderNumber}`);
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
          <div />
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
              <Select value={selectedDeviceId?.toString() ?? ""} onValueChange={(v) => setSelectedDeviceId(parseInt(v, 10))}>
                <SelectTrigger className="w-full h-12" data-testid="select-device">
                  <SelectValue placeholder="Choose device..." />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(grouped).map(([group, items]) => (
                    <SelectGroup key={group}>
                      <SelectLabel>{group}</SelectLabel>
                      {items.map((d) => (
                        <SelectItem key={d.id} value={d.id.toString()} data-testid={`option-device-${d.id}`}>
                          {d.displayName}
                          {d.isPremium && <span className="ml-2 text-xs text-muted-foreground">· Premium</span>}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  ))}
                </SelectContent>
              </Select>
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
            <p className="text-muted-foreground mb-8 text-sm">
              Repairing: <strong>{selectedDevice?.displayName}</strong>
            </p>
            {repairTypesLoading ? (
              <div className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading...</div>
            ) : (
              <div className="grid gap-3">
                {repairTypes.map((rt) => (
                  <button
                    key={rt.id}
                    onClick={() => setSelectedRepairTypeId(rt.id)}
                    className={`w-full text-left border rounded-lg p-4 transition-all ${
                      selectedRepairTypeId === rt.id
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/40"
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
                    className={`w-full text-left border rounded-lg p-4 transition-all ${
                      selectedPartTier === opt.value
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/40"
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
                    className={`w-full text-left border rounded-lg p-4 transition-all ${
                      selectedShipping === opt.value
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/40"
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

            <div className="mt-8 flex justify-between">
              <Button variant="ghost" onClick={() => setStep(2)} data-testid="button-back-step3">
                <ArrowLeft className="mr-1.5 h-4 w-4" /> Back
              </Button>
              <Button onClick={() => setStep(4)} data-testid="button-next-step3">
                Continue <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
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

                <div className="flex justify-between pt-4">
                  <Button type="button" variant="ghost" onClick={() => setStep(3)} data-testid="button-back-step4">
                    <ArrowLeft className="mr-1.5 h-4 w-4" /> Back
                  </Button>
                  <Button
                    type="submit"
                    disabled={createOrder.isPending}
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
