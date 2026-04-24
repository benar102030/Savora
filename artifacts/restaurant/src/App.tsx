import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { CartProvider } from "@/hooks/use-cart";

// Admin
import DashboardPage from "@/pages/admin/dashboard";
import MenuItemsPage from "@/pages/admin/menu";
import CategoriesPage from "@/pages/admin/categories";
import TablesPage from "@/pages/admin/tables";
import EmployeesPage from "@/pages/admin/employees";
import DiscountsPage from "@/pages/admin/discounts";
import ReportsPage from "@/pages/admin/reports";

// Kitchen
import KitchenPage from "@/pages/kitchen";

// Customer
import CustomerMenuPage from "@/pages/menu/[tableId]";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function Router() {
  return (
    <Switch>
      {/* Customer Route */}
      <Route path="/menu/:tableId" component={CustomerMenuPage} />
      
      {/* Kitchen Route */}
      <Route path="/kitchen" component={KitchenPage} />
      
      {/* Admin Routes */}
      <Route path="/admin" component={DashboardPage} />
      <Route path="/admin/menu" component={MenuItemsPage} />
      <Route path="/admin/categories" component={CategoriesPage} />
      <Route path="/admin/tables" component={TablesPage} />
      <Route path="/admin/employees" component={EmployeesPage} />
      <Route path="/admin/discounts" component={DiscountsPage} />
      <Route path="/admin/reports" component={ReportsPage} />
      
      {/* Default redirect to admin for now, normally would be a landing page */}
      <Route path="/" component={() => {
        window.location.href = "/admin";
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
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
        </CartProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
