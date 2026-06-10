import { useEffect } from "react";
import { useLocation } from "wouter";
import { isAdminAuthenticated } from "@/lib/auth";

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isAdminAuthenticated()) {
      setLocation("/admin/login");
    }
  }, [setLocation]);

  if (!isAdminAuthenticated()) return null;
  return <>{children}</>;
}