import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AdminGuard } from "@/components/admin-guard";
import { ErrorBoundary } from "@/components/error-boundary";
import NotFound from "@/pages/not-found";
import { AnimatePresence, motion } from "framer-motion";

import Home from "./pages/home";
import OrderNew from "./pages/order-new";
import OrderTrack from "./pages/order-track";
import OrderHistory from "./pages/order-history";
import CartPage from "./pages/cart";
import NotificationsPage from "./pages/notifications";
import WarrantyPage from "./pages/warranty";
import AdminDashboard from "./pages/admin-dashboard";
import AdminOrderDetail from "./pages/admin-order-detail";
import AdminLogin from "./pages/admin-login";
import AdminAnalytics from "./pages/admin-analytics";
import AdminIntake from "./pages/admin-intake";
import AdminQC from "./pages/admin-qc";
import AdminShipping from "./pages/admin-shipping";
import AdminInventory from "./pages/admin-inventory";
import AdminBulk from "./pages/admin-bulk";
import AdminSupport from "./pages/admin-support";
import AdminTechnicians from "./pages/admin-technicians";
import AdminTechnicianPortal from "./pages/admin-technician-portal";
import AdminSLA from "./pages/admin-sla";
import AdminAudit from "./pages/admin-audit";
import ProfilesPage from "./pages/profiles";
import MessagesPage from "./pages/messages";
import AdminPayments from "./pages/admin-payments";
import AdminML from "./pages/admin-ml";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
  },
});

function ProtectedAdmin({ component: Component }: { component: React.ComponentType }) {
  return (
    <AdminGuard>
      <Component />
    </AdminGuard>
  );
}

function Router() {
  const [location] = useLocation();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        className="min-h-[inherit]"
      >
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/start" component={OrderNew} />
          <Route path="/order/new" component={OrderNew} />
          <Route path="/order/:orderNumber" component={OrderTrack} />
          <Route path="/track/:orderNumber" component={OrderTrack} />
          <Route path="/track/lookup" component={OrderTrack} />
          <Route path="/history" component={OrderHistory} />
          <Route path="/cart" component={CartPage} />
          <Route path="/notifications" component={NotificationsPage} />
          <Route path="/warranty" component={WarrantyPage} />
          <Route path="/profile" component={ProfilesPage} />
          <Route path="/messages" component={MessagesPage} />
          <Route path="/admin/login" component={AdminLogin} />
          <Route path="/admin"><ProtectedAdmin component={AdminDashboard} /></Route>
          <Route path="/admin/orders/:id"><ProtectedAdmin component={AdminOrderDetail} /></Route>
          <Route path="/admin/intake"><ProtectedAdmin component={AdminIntake} /></Route>
          <Route path="/admin/qc"><ProtectedAdmin component={AdminQC} /></Route>
          <Route path="/admin/shipping"><ProtectedAdmin component={AdminShipping} /></Route>
          <Route path="/admin/analytics"><ProtectedAdmin component={AdminAnalytics} /></Route>
          <Route path="/admin/inventory"><ProtectedAdmin component={AdminInventory} /></Route>
          <Route path="/admin/bulk"><ProtectedAdmin component={AdminBulk} /></Route>
          <Route path="/admin/support"><ProtectedAdmin component={AdminSupport} /></Route>
          <Route path="/admin/technicians"><ProtectedAdmin component={AdminTechnicians} /></Route>
          <Route path="/admin/tech-portal"><ProtectedAdmin component={AdminTechnicianPortal} /></Route>
          <Route path="/admin/sla"><ProtectedAdmin component={AdminSLA} /></Route>
          <Route path="/admin/audit"><ProtectedAdmin component={AdminAudit} /></Route>
          <Route path="/admin/payments"><ProtectedAdmin component={AdminPayments} /></Route>
          <Route path="/admin/ml"><ProtectedAdmin component={AdminML} /></Route>
          <Route component={NotFound} />
        </Switch>
      </motion.div>
    </AnimatePresence>
  );
}

function App() {
  // Global theme init for light/dark mode (persisted + system preference fallback)
  if (typeof window !== "undefined") {
    const stored = localStorage.getItem("theme") as "light" | "dark" | null;
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const initial = stored || (prefersDark ? "dark" : "light");
    document.documentElement.classList.toggle("dark", initial === "dark");
  }

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;