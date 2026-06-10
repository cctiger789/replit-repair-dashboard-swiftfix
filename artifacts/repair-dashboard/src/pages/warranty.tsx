import { useState } from "react";
import { Shield, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function WarrantyPage() {
  const [orderId, setOrderId] = useState("");
  const [email, setEmail] = useState(localStorage.getItem("swiftfix_customer_email") ?? "");
  const [reason, setReason] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function submit() {
    setLoading(true);
    try {
      const res = await fetch("/api/warranty/claims", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: Number(orderId),
          customerEmail: email,
          reason,
          description,
        }),
      });
      if (res.ok) setSubmitted(true);
    } finally {
      setLoading(false);
    }
  }

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center">
          <Shield className="h-12 w-12 text-primary mx-auto mb-4" />
          <h1 className="text-xl font-bold">Claim Submitted</h1>
          <p className="text-muted-foreground text-sm mt-2">We'll review your warranty claim within 24 hours.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-lg mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold mb-2">Warranty & Returns</h1>
        <p className="text-muted-foreground text-sm mb-6">90-day warranty on all repairs. Submit a claim if something isn't right.</p>

        <div className="space-y-4">
          <div><Label>Order ID</Label><Input type="number" value={orderId} onChange={(e) => setOrderId(e.target.value)} /></div>
          <div><Label>Email</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div><Label>Reason</Label><Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Screen flickering after repair" /></div>
          <div><Label>Details</Label><Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} /></div>
          <Button className="w-full" onClick={submit} disabled={loading || !orderId || !email || !reason}>
            {loading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Submitting…</> : "Submit claim"}
          </Button>
        </div>
      </div>
    </div>
  );
}