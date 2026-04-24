import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  UtensilsCrossed,
  Tags,
  Table as TableIcon,
  Users,
  TicketPercent,
  BarChart3,
  ChefHat,
  Globe,
} from "lucide-react";
import { useLanguage, type Language } from "@/hooks/use-language";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function AdminLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { t, language, setLanguage, isRtl } = useLanguage();

  const navItems = [
    { href: "/admin", label: t("Dashboard"), icon: LayoutDashboard },
    { href: "/admin/menu", label: t("Menu Items"), icon: UtensilsCrossed },
    { href: "/admin/categories", label: t("Categories"), icon: Tags },
    { href: "/admin/tables", label: t("Tables"), icon: TableIcon },
    { href: "/admin/employees", label: t("Employees"), icon: Users },
    { href: "/admin/discounts", label: t("Discounts"), icon: TicketPercent },
    { href: "/admin/reports", label: t("Reports"), icon: BarChart3 },
    { href: "/kitchen", label: t("Kitchen Panel"), icon: ChefHat },
  ];

  return (
    <div className="min-h-screen bg-muted/20 flex flex-col md:flex-row" dir={isRtl ? "rtl" : "ltr"}>
      <aside className="w-full md:w-64 bg-sidebar border-b md:border-b-0 md:border-r border-sidebar-border shrink-0 flex flex-col">
        <div className="h-16 flex items-center px-4 border-b border-sidebar-border shrink-0">
          <h1 className="text-xl font-bold text-sidebar-foreground">{t("QR Menu Admin")}</h1>
        </div>
        <nav className="flex-1 overflow-y-auto p-4 space-y-1">
          {navItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors ${
                  isActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                    : "text-sidebar-foreground hover:bg-sidebar-accent/50"
                }`}
                data-testid={`nav-${item.href.replace(/\//g, "-")}`}
              >
                <item.icon className={`h-4 w-4 shrink-0 ${isActive ? "text-sidebar-accent-foreground" : "text-muted-foreground"}`} />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-sidebar-border">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-muted-foreground shrink-0" />
            <Select value={language} onValueChange={(v) => setLanguage(v as Language)}>
              <SelectTrigger className="h-8 text-xs border-muted flex-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="ar">العربية</SelectItem>
                <SelectItem value="ku">کوردی</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </aside>
      <main className="flex-1 overflow-auto p-4 md:p-8">{children}</main>
    </div>
  );
}
