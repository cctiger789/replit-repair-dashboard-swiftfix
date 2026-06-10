import { useEffect, useState } from "react";
import { Building2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getAdminToken, setAdminToken } from "@/lib/auth";

interface Tenant {
  id: number;
  name: string;
  slug: string;
}

export function TenantSwitcher() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [current, setCurrent] = useState(localStorage.getItem("swiftfix_tenant") ?? "swiftfix");

  useEffect(() => {
    fetch("/api/tenants", { headers: { Authorization: `Bearer ${getAdminToken()}` } })
      .then((r) => r.json())
      .then((j) => setTenants(j.data ?? []));
  }, []);

  async function switchTenant(tenantId: number, slug: string) {
    const res = await fetch("/api/tenants/switch", {
      method: "POST",
      headers: { Authorization: `Bearer ${getAdminToken()}`, "Content-Type": "application/json" },
      body: JSON.stringify({ tenantId }),
    });
    const json = await res.json();
    if (json.data?.token) {
      setAdminToken(json.data.token);
      localStorage.setItem("swiftfix_tenant", slug);
      setCurrent(slug);
      window.location.reload();
    }
  }

  if (tenants.length <= 1) return null;

  return (
    <div className="flex items-center gap-2 px-2 mb-2">
      <Building2 className="h-3 w-3 text-muted-foreground" />
      <Select value={current} onValueChange={(slug) => {
        const t = tenants.find((x) => x.slug === slug);
        if (t) switchTenant(t.id, t.slug);
      }}>
        <SelectTrigger className="h-8 text-xs">
          <SelectValue placeholder="Tenant" />
        </SelectTrigger>
        <SelectContent>
          {tenants.map((t) => (
            <SelectItem key={t.id} value={t.slug}>{t.name}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}