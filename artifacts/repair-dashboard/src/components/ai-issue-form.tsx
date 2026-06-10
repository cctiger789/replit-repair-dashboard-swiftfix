import { useState } from "react";
import { Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface Props {
  onSuggestion: (repairTypeName: string, confidence: number) => void;
  deviceBrand?: string;
}

export function AiIssueForm({ onSuggestion, deviceBrand }: Props) {
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ repairTypeName: string; confidence: number; reasoning: string } | null>(null);

  async function classify() {
    if (description.length < 3) return;
    setLoading(true);
    try {
      const res = await fetch("/api/ai/classify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description, deviceBrand }),
      });
      const json = await res.json();
      if (res.ok) {
        setResult(json.data);
        onSuggestion(json.data.repairTypeName, json.data.confidence);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="border rounded-lg p-4 bg-secondary/20 space-y-3">
      <div className="flex items-center gap-2 text-sm font-medium">
        <Sparkles className="h-4 w-4 text-primary" />
        AI Issue Classifier
      </div>
      <div className="space-y-2">
        <Label htmlFor="ai-desc">Describe the problem</Label>
        <Input
          id="ai-desc"
          placeholder="e.g. cracked screen after drop, touch still works"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
      <Button size="sm" onClick={classify} disabled={loading || description.length < 3}>
        {loading ? <><Loader2 className="h-3 w-3 mr-1 animate-spin" /> Analyzing…</> : "Suggest repair type"}
      </Button>
      {result && (
        <p className="text-xs text-muted-foreground">
          Suggested: <strong>{result.repairTypeName}</strong> ({Math.round(result.confidence * 100)}% confidence) — {result.reasoning}
        </p>
      )}
    </div>
  );
}