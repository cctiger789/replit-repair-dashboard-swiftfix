import { useState, useEffect } from "react";
import { Link } from "wouter";
import { User, Loader2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function ProfilesPage() {
  const [email, setEmail] = useState(localStorage.getItem("swiftfix_customer_email") ?? "");
  const [displayName, setDisplayName] = useState("");
  const [devices, setDevices] = useState<Array<{ deviceId: number; label: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  async function load() {
    if (!email) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/profiles/${encodeURIComponent(email)}`);
      const json = await res.json();
      if (json.data) {
        setDisplayName(json.data.displayName ?? "");
        setDevices(json.data.savedDevices ? JSON.parse(json.data.savedDevices) : []);
      }
      localStorage.setItem("swiftfix_customer_email", email);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { if (email) load(); }, []);

  async function save() {
    await fetch(`/api/profiles/${encodeURIComponent(email)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ displayName, savedDevices: devices }),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-xl mx-auto px-4 py-10">
        <Link href="/"><a className="text-sm text-muted-foreground flex items-center gap-1 mb-4"><ArrowLeft className="h-4 w-4" /> Home</a></Link>
        <div className="flex items-center gap-2 mb-6">
          <User className="h-5 w-5" />
          <h1 className="text-2xl font-bold">Saved Profile</h1>
        </div>

        <div className="flex gap-2 mb-6">
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="your@email.com" />
          <Button onClick={load} disabled={loading}>{loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Load"}</Button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium">Display Name</label>
            <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="mt-1" />
          </div>
          <div>
            <label className="text-sm font-medium">Saved Devices</label>
            {devices.length === 0 ? (
              <p className="text-sm text-muted-foreground mt-1">No saved devices yet.</p>
            ) : (
              <ul className="mt-2 space-y-1">
                {devices.map((d, i) => (
                  <li key={i} className="text-sm border rounded px-3 py-2">{d.label}</li>
                ))}
              </ul>
            )}
          </div>
          <Button onClick={save}>{saved ? "Saved!" : "Save Profile"}</Button>
        </div>
      </div>
    </div>
  );
}