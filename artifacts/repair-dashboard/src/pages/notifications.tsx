import { useState, useEffect } from "react";
import { Bell, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface Notification {
  id: number;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}

export default function NotificationsPage() {
  const [email, setEmail] = useState(localStorage.getItem("swiftfix_customer_email") ?? "");
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);

  async function load() {
    if (!email) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/notifications?email=${encodeURIComponent(email)}`);
      const json = await res.json();
      setItems(json.data ?? []);
      localStorage.setItem("swiftfix_customer_email", email);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { if (email) load(); }, []);

  async function markRead(id: number) {
    await fetch(`/api/notifications/${id}/read`, { method: "PATCH" });
    setItems((prev) => prev.map((n) => n.id === id ? { ...n, read: true } : n));
  }

  const unread = items.filter((n) => !n.read).length;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-xl mx-auto px-4 py-10">
        <div className="flex items-center gap-2 mb-6">
          <Bell className="h-5 w-5" />
          <h1 className="text-2xl font-bold">Notifications</h1>
          {unread > 0 && <span className="text-xs bg-primary text-primary-foreground px-2 py-0.5 rounded-full">{unread} new</span>}
        </div>

        <div className="flex gap-2 mb-6">
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="your@email.com" />
          <Button onClick={load} disabled={loading}>{loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Load"}</Button>
        </div>

        <div className="space-y-2">
          {items.map((n) => (
            <div key={n.id} className={`border rounded-lg p-4 ${!n.read ? "bg-primary/5 border-primary/20" : ""}`} onClick={() => !n.read && markRead(n.id)}>
              <div className="font-medium text-sm">{n.title}</div>
              <div className="text-sm text-muted-foreground">{n.body}</div>
              <div className="text-xs text-muted-foreground mt-1">{new Date(n.createdAt).toLocaleString()}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}