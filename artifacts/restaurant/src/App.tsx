import { Switch, Route, Router as WouterRouter, useLocation, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CartProvider } from "@/hooks/use-cart";
import { AuthProvider, useAuth, type UserRole } from "@/hooks/use-auth";
import { OfflineStatus } from "@/components/offline-status";
import { OfflineSync } from "@/components/offline-sync";
import LoginPage from "@/pages/login";
import { ReactNode } from "react";

// Admin
import DashboardPage from "@/pages/admin/dashboard";
import MenuItemsPage from "@/pages/admin/menu";
import InventoryPage from "@/pages/admin/inventory";
import CategoriesPage from "@/pages/admin/categories";
import TablesPage from "@/pages/admin/tables";
import EmployeesPage from "@/pages/admin/employees";
import DiscountsPage from "@/pages/admin/discounts";
import ReportsPage from "@/pages/admin/reports";
import OperationsPage from "@/pages/admin/operations";

// Kitchen
import KitchenPage from "@/pages/kitchen";
import WaiterPage from "@/pages/waiter";

// Customer
import CustomerMenuPage from "@/pages/menu/[tableId]";
import OrderTrackingPage from "@/pages/menu/track";

import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute({ allowedRoles, children }: { allowedRoles: UserRole[]; children: ReactNode }) {
  const { user, loading } = useAuth();
  const [location] = useLocation();

  if (loading) {
    return (
      <div className="app-shell min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  if (!allowedRoles.includes(user.role)) {
    if (user.role === "waiter") {
      return <Redirect to="/employee" />;
    }
    if (user.role === "kitchen") {
      return <Redirect to="/kitchen" />;
    }
    return <Redirect to="/admin" />;
  }

  return <>{children}</>;
}

function Router() {
  return (
    <Switch>
      {/* Public customer routes */}
      <Route path="/menu/:tableId/track/:orderId" component={OrderTrackingPage} />
      <Route path="/menu/:tableId" component={CustomerMenuPage} />

      {/* Protected routes */}
      <Route path="/kitchen" component={() => (
        <ProtectedRoute allowedRoles={["admin", "kitchen"]}>
          <KitchenPage />
        </ProtectedRoute>
      )} />
      <Route path="/waiter" component={() => (
        <Redirect to="/employee" />
      )} />
      <Route path="/employee" component={() => (
        <ProtectedRoute allowedRoles={["admin", "waiter"]}>
          <WaiterPage />
        </ProtectedRoute>
      )} />
      <Route path="/admin" component={() => (
        <ProtectedRoute allowedRoles={["admin"]}>
          <DashboardPage />
        </ProtectedRoute>
      )} />
      <Route path="/admin/menu" component={() => (
        <ProtectedRoute allowedRoles={["admin"]}>
          <MenuItemsPage />
        </ProtectedRoute>
      )} />
      <Route path="/admin/inventory" component={() => (
        <ProtectedRoute allowedRoles={["admin"]}>
          <InventoryPage />
        </ProtectedRoute>
      )} />
      <Route path="/admin/categories" component={() => (
        <ProtectedRoute allowedRoles={["admin"]}>
          <CategoriesPage />
        </ProtectedRoute>
      )} />
      <Route path="/admin/tables" component={() => (
        <ProtectedRoute allowedRoles={["admin"]}>
          <TablesPage />
        </ProtectedRoute>
      )} />
      <Route path="/admin/employees" component={() => (
        <ProtectedRoute allowedRoles={["admin"]}>
          <EmployeesPage />
        </ProtectedRoute>
      )} />
      <Route path="/admin/discounts" component={() => (
        <ProtectedRoute allowedRoles={["admin"]}>
          <DiscountsPage />
        </ProtectedRoute>
      )} />
      <Route path="/admin/reports" component={() => (
        <ProtectedRoute allowedRoles={["admin"]}>
          <ReportsPage />
        </ProtectedRoute>
      )} />
      <Route path="/admin/operations" component={() => (
        <ProtectedRoute allowedRoles={["admin"]}>
          <OperationsPage />
        </ProtectedRoute>
      )} />

      <Route path="/" component={() => {
        window.location.href = import.meta.env.BASE_URL + "admin";
        return null;
      }} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <CartProvider>
          <AuthProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <OfflineStatus />
              <OfflineSync />
              <Router />
            </WouterRouter>
          </AuthProvider>
        </CartProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
