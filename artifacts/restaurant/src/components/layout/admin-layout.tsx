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
  LogOut,
  UserCircle,
} from "lucide-react";
import { useLanguage, type Language } from "@/hooks/use-language";
import { useAuth } from "@/hooks/use-auth";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function AdminLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { t, language, setLanguage, isRtl } = useLanguage();
  const { user, logout } = useAuth();

  const navItems = [
    { href: "/admin", label: t("Dashboard"), icon: LayoutDashboard, roles: ["admin"] },
    { href: "/admin/menu", label: t("Menu Items"), icon: UtensilsCrossed, roles: ["admin"] },
    { href: "/admin/categories", label: t("Categories"), icon: Tags, roles: ["admin"] },
    { href: "/admin/tables", label: t("Tables"), icon: TableIcon, roles: ["admin"] },
    { href: "/admin/employees", label: t("Employees"), icon: Users, roles: ["admin"] },
    { href: "/admin/discounts", label: t("Discounts"), icon: TicketPercent, roles: ["admin"] },
    { href: "/admin/reports", label: t("Reports"), icon: BarChart3, roles: ["admin"] },
    { href: "/kitchen", label: t("Kitchen Panel"), icon: ChefHat, roles: ["admin", "kitchen", "waiter"] },
  ];

  const visibleNav = user
    ? navItems.filter((item) => item.roles.includes(user.role))
    : navItems;

  const roleLabel: Record<string, string> = {
    admin: t("Admin"),
    kitchen: t("Kitchen Staff"),
    waiter: t("Waiter"),
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row" dir={isRtl ? "rtl" : "ltr"}
      style={{ background: "hsl(var(--background))" }}>
      {/* Dark premium sidebar */}
      <aside className="w-full md:w-64 shrink-0 flex flex-col"
        style={{ background: "#0f172a", borderRight: "1px solid rgba(255,255,255,0.06)" }}>
        {/* Brand header */}
        <div className="h-16 flex items-center px-5 gap-3 shrink-0"
          style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
          <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
            style={{ background: "linear-gradient(135deg, #f59e0b, #d97706)" }}>
            <UtensilsCrossed className="w-4 h-4 text-white" />
          </div>
          <h1 className="text-base font-bold text-white">{t("QR Menu Admin")}</h1>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-0.5">
          {visibleNav.map((item) => {
            const isActive = location === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all"
                style={isActive
                  ? { background: "rgba(245,158,11,0.15)", color: "#f59e0b", fontWeight: 600 }
                  : { color: "rgba(255,255,255,0.55)" }
                }
                onMouseEnter={(e) => {
                  if (!isActive) (e.currentTarget as HTMLElement).style.background = "rgba(255,255,255,0.06)";
                }}
                onMouseLeave={(e) => {
                  if (!isActive) (e.currentTarget as HTMLElement).style.background = "transparent";
                }}
                data-testid={`nav-${item.href.replace(/\//g, "-")}`}
              >
                <item.icon className="h-4 w-4 shrink-0"
                  style={{ color: isActive ? "#f59e0b" : "rgba(255,255,255,0.35)" }} />
                {item.label}
                {isActive && (
                  <span className="ms-auto w-1.5 h-1.5 rounded-full" style={{ background: "#f59e0b" }} />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom: user info + language */}
        <div className="p-4 space-y-3" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
          {/* User badge */}
          {user && (
            <div className="flex items-center gap-3 px-2 py-2 rounded-lg"
              style={{ background: "rgba(255,255,255,0.04)" }}>
              <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                style={{ background: "rgba(245,158,11,0.2)" }}>
                <UserCircle className="w-4 h-4" style={{ color: "#f59e0b" }} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-white truncate">{user.name}</div>
                <div className="text-xs truncate" style={{ color: "rgba(245,158,11,0.7)" }}>
                  {roleLabel[user.role] || user.role}
                </div>
              </div>
              <button
                onClick={logout}
                title={t("Logout")}
                className="shrink-0 p-1 rounded transition-colors"
                style={{ color: "rgba(255,255,255,0.35)" }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = "#f87171"; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = "rgba(255,255,255,0.35)"; }}
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Language switcher */}
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 shrink-0" style={{ color: "rgba(255,255,255,0.35)" }} />
            <Select value={language} onValueChange={(v) => setLanguage(v as Language)}>
              <SelectTrigger className="h-8 text-xs flex-1"
                style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.7)" }}>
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

      {/* Main content */}
      <main className="flex-1 overflow-auto p-4 md:p-8" style={{ background: "hsl(var(--background))" }}>
        {children}
      </main>
    </div>
  );
}
