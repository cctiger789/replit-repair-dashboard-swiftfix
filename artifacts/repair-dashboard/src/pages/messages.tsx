import { useState, useEffect } from "react";
import { Link } from "wouter";
import { MessageSquare, Loader2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

interface Message {
  id: number;
  direction: string;
  body: string;
  read: number;
  createdAt: string;
}

export default function MessagesPage() {
  const [email, setEmail] = useState(localStorage.getItem("swiftfix_customer_email") ?? "");
  const [messages, setMessages] = useState<Message[]>([]);
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(false);

  async function load() {
    if (!email) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/messages/${encodeURIComponent(email)}`);
      const json = await res.json();
      setMessages(json.data ?? []);
      localStorage.setItem("swiftfix_customer_email", email);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { if (email) load(); }, []);

  async function send() {
    await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customerEmail: email, direction: "inbound", body }),
    });
    setBody("");
    load();
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-xl mx-auto px-4 py-10">
        <Link href="/"><a className="text-sm text-muted-foreground flex items-center gap-1 mb-4"><ArrowLeft className="h-4 w-4" /> Home</a></Link>
        <div className="flex items-center gap-2 mb-6">
          <MessageSquare className="h-5 w-5" />
          <h1 className="text-2xl font-bold">Messages</h1>
        </div>

        <div className="flex gap-2 mb-6">
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="your@email.com" />
          <Button onClick={load} disabled={loading}>{loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Load"}</Button>
        </div>

        <div className="space-y-2 mb-6 max-h-96 overflow-y-auto">
          {messages.map((m) => (
            <div key={m.id} className={`rounded-lg p-3 text-sm ${m.direction === "inbound" ? "bg-muted ml-8" : "bg-primary/10 mr-8"}`}>
              <div className="text-xs text-muted-foreground mb-1 capitalize">{m.direction}</div>
              {m.body}
              <div className="text-xs text-muted-foreground mt-1">{new Date(m.createdAt).toLocaleString()}</div>
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <Textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Type a message..." rows={3} />
          <Button onClick={send} disabled={!body.trim() || !email}>Send</Button>
        </div>
      </div>
    </div>
  );
}