import { Link, useLocation } from "wouter";
import { LayoutDashboard, Package, ClipboardCheck, Truck, BarChart3, LogOut, Boxes, Users, MessageSquare, Layers, Wrench, AlertTriangle, ScrollText, CreditCard, Brain } from "lucide-react";
import { TenantSwitcher } from "@/components/tenant-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { clearAdminToken } from "@/lib/auth";

// Small shop (2 people) core nav — Phase 12 cleanup: only what we use daily. Advanced kept in code but not primary.
const CORE_NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/intake", label: "Intake", icon: Package },
  { href: "/admin/qc", label: "QC", icon: ClipboardCheck },
  { href: "/admin/shipping", label: "Shipping", icon: Truck },
  { href: "/admin/inventory", label: "Inventory", icon: Boxes },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
];

const ADVANCED_NAV = [
  { href: "/admin/support", label: "Support", icon: MessageSquare },
  { href: "/admin/bulk", label: "Bulk", icon: Layers },
  { href: "/admin/tech-portal", label: "Techs", icon: Wrench },
];

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();

  return (
    <div className="min-h-screen flex bg-background">
      <aside className="w-56 border-r border-border bg-card p-4 flex flex-col gap-1">
        <div className="mb-4 px-2 flex items-center justify-between">
          <div>
            <div className="font-bold text-lg">SwiftFix</div>
            <div className="text-xs text-muted-foreground">Operations</div>
          </div>
          <ThemeToggle />
        </div>
        <TenantSwitcher />
        <div className="text-[10px] uppercase tracking-widest px-3 pt-2 pb-1 text-muted-foreground/60">Core</div>
        {CORE_NAV.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href}>
            <a
              className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors ${
                location === href || (href !== "/admin" && location.startsWith(href))
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-muted"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </a>
          </Link>
        ))}
        <div className="text-[10px] uppercase tracking-widest px-3 pt-3 pb-1 text-muted-foreground/60">More</div>
        {ADVANCED_NAV.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href}>
            <a
              className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs transition-colors ${
                location === href || location.startsWith(href) ? "bg-muted text-foreground" : "hover:bg-muted text-muted-foreground"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </a>
          </Link>
        ))}
        <div className="mt-auto pt-4">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start gap-2"
            onClick={() => {
              clearAdminToken();
              setLocation("/admin/login");
            }}
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
        </div>
      </aside>
      <main className="flex-1 p-6 overflow-auto">{children}</main>
    </div>
  );
}