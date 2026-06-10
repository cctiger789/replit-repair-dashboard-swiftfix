import { useEffect, useState } from "react";
import { Loader2, User } from "lucide-react";
import { AdminLayout } from "@/components/admin-layout";
import { getAdminToken } from "@/lib/auth";

interface Technician {
  id: number;
  name: string;
  email: string;
  specialty: string | null;
  active: boolean;
}

export default function AdminTechnicians() {
  const [techs, setTechs] = useState<Technician[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/technicians", { headers: { Authorization: `Bearer ${getAdminToken()}` } })
      .then((r) => r.json())
      .then((json) => setTechs(json.data ?? []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold mb-6">Technicians</h1>
      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {techs.map((t) => (
            <div key={t.id} className="border rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <User className="h-4 w-4" />
                <span className="font-medium">{t.name}</span>
              </div>
              <p className="text-sm text-muted-foreground">{t.email}</p>
              {t.specialty && <p className="text-xs mt-1">Specialty: {t.specialty}</p>}
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}