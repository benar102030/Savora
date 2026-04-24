import { ReactNode, useState } from "react";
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
  Menu,
  X,
  Sparkles,
} from "lucide-react";
import { useLanguage, type Language } from "@/hooks/use-language";
import { useAuth } from "@/hooks/use-auth";

export function AdminLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { t, language, setLanguage, isRtl } = useLanguage();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { href: "/admin",            label: t("Dashboard"),     icon: LayoutDashboard, roles: ["admin"] },
    { href: "/admin/menu",       label: t("Menu Items"),    icon: UtensilsCrossed, roles: ["admin"] },
    { href: "/admin/categories", label: t("Categories"),    icon: Tags,            roles: ["admin"] },
    { href: "/admin/tables",     label: t("Tables"),        icon: TableIcon,       roles: ["admin"] },
    { href: "/admin/employees",  label: t("Employees"),     icon: Users,           roles: ["admin"] },
    { href: "/admin/discounts",  label: t("Discounts"),     icon: TicketPercent,   roles: ["admin"] },
    { href: "/admin/reports",    label: t("Reports"),       icon: BarChart3,       roles: ["admin"] },
    { href: "/kitchen",          label: t("Kitchen Panel"), icon: ChefHat,         roles: ["admin","kitchen","waiter"] },
  ];

  const visibleNav = user ? navItems.filter(i => i.roles.includes(user.role)) : navItems;

  const roleLabel: Record<string, string> = {
    admin: t("Admin"),
    kitchen: t("Kitchen Staff"),
    waiter: t("Waiter"),
  };

  const langs: { value: Language; label: string }[] = [
    { value: "ku", label: "کوردی" },
    { value: "ar", label: "العربية" },
    { value: "en", label: "EN" },
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full" style={{ background: "linear-gradient(180deg, #070d1a 0%, #090f1e 60%, #060c16 100%)" }}>

      {/* Brand */}
      <div className="h-[72px] flex items-center gap-3 px-5 shrink-0"
        style={{ borderBottom: "1px solid rgba(255,255,255,.05)" }}>
        <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 relative overflow-hidden"
          style={{ background: "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)", boxShadow: "0 4px 16px rgba(245,158,11,.4)" }}>
          <UtensilsCrossed className="w-5 h-5 text-white relative z-10" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-white font-bold text-sm leading-none">QR مطعم</div>
          <div className="text-xs mt-0.5 flex items-center gap-1" style={{ color: "rgba(245,158,11,.7)" }}>
            <Sparkles className="w-2.5 h-2.5" />
            <span>{t("Smart System")}</span>
          </div>
        </div>
        <button className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          onClick={() => setMobileOpen(false)}>
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Nav label */}
      <div className="px-5 pt-5 pb-2">
        <span className="text-[10px] font-bold uppercase tracking-[.15em]" style={{ color: "rgba(255,255,255,.2)" }}>
          {t("Navigation")}
        </span>
      </div>

      {/* Nav items */}
      <nav className="flex-1 overflow-y-auto px-3 space-y-0.5 pb-4">
        {visibleNav.map(item => {
          const isActive = location === item.href || (item.href !== "/admin" && location.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 relative overflow-hidden"
              style={isActive
                ? { background: "rgba(245,158,11,.12)", color: "#f59e0b" }
                : { color: "rgba(255,255,255,.45)" }
              }
              onMouseEnter={e => { if (!isActive) (e.currentTarget as HTMLElement).style.cssText += ";background:rgba(255,255,255,.05);color:rgba(255,255,255,.8)"; }}
              onMouseLeave={e => { if (!isActive) { (e.currentTarget as HTMLElement).style.background = "transparent"; (e.currentTarget as HTMLElement).style.color = "rgba(255,255,255,.45)"; } }}
              data-testid={`nav-${item.href.replace(/\//g, "-")}`}
            >
              {isActive && (
                <div className="absolute inset-0 rounded-xl" style={{ background: "linear-gradient(90deg, rgba(245,158,11,.08) 0%, transparent 100%)" }} />
              )}
              {isActive && (
                <div className={`absolute top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-full ${isRtl ? "right-0" : "left-0"}`}
                  style={{ background: "#f59e0b", boxShadow: "0 0 8px rgba(245,158,11,.8)" }} />
              )}
              <item.icon className="w-4 h-4 shrink-0 relative z-10" style={{ color: isActive ? "#f59e0b" : "rgba(255,255,255,.3)" }} />
              <span className="relative z-10">{item.label}</span>
              {isActive && (
                <div className="ms-auto w-1.5 h-1.5 rounded-full relative z-10" style={{ background: "#f59e0b", boxShadow: "0 0 6px rgba(245,158,11,.9)" }} />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom section */}
      <div className="px-3 py-4 space-y-3 shrink-0" style={{ borderTop: "1px solid rgba(255,255,255,.05)" }}>

        {/* Language switcher */}
        <div className="flex gap-1 p-1 rounded-xl" style={{ background: "rgba(255,255,255,.04)", border: "1px solid rgba(255,255,255,.06)" }}>
          <Globe className="w-3.5 h-3.5 self-center mx-1.5 shrink-0" style={{ color: "rgba(255,255,255,.25)" }} />
          {langs.map(l => (
            <button
              key={l.value}
              onClick={() => setLanguage(l.value)}
              className="flex-1 py-1 rounded-lg text-xs font-medium transition-all duration-200"
              style={language === l.value
                ? { background: "rgba(245,158,11,.2)", color: "#f59e0b" }
                : { color: "rgba(255,255,255,.35)" }
              }
            >
              {l.label}
            </button>
          ))}
        </div>

        {/* User badge */}
        {user && (
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl"
            style={{ background: "rgba(255,255,255,.04)", border: "1px solid rgba(255,255,255,.06)" }}>
            <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 font-bold text-sm"
              style={{ background: "linear-gradient(135deg, rgba(245,158,11,.3), rgba(217,119,6,.2))", color: "#f59e0b", border: "1px solid rgba(245,158,11,.2)" }}>
              {user.name.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold text-white truncate">{user.name}</div>
              <div className="text-[10px] truncate mt-0.5" style={{ color: "rgba(245,158,11,.6)" }}>
                {roleLabel[user.role] || user.role}
              </div>
            </div>
            <button
              onClick={logout}
              className="p-1.5 rounded-lg transition-all duration-200 shrink-0"
              style={{ color: "rgba(255,255,255,.25)" }}
              title={t("Logout")}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.cssText += ";color:#f87171;background:rgba(239,68,68,.1)"; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = "rgba(255,255,255,.25)"; (e.currentTarget as HTMLElement).style.background = "transparent"; }}
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex" dir={isRtl ? "rtl" : "ltr"} style={{ background: "hsl(var(--background))" }}>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setMobileOpen(false)}
          style={{ background: "rgba(0,0,0,.6)", backdropFilter: "blur(4px)" }} />
      )}

      {/* Sidebar — desktop */}
      <aside className={`hidden lg:flex flex-col w-64 shrink-0 fixed inset-y-0 z-30 ${isRtl ? "right-0" : "left-0"}`}>
        <SidebarContent />
      </aside>

      {/* Sidebar — mobile drawer */}
      <aside className={`lg:hidden fixed inset-y-0 z-50 w-72 flex flex-col transition-transform duration-300 ${
        isRtl
          ? (mobileOpen ? "translate-x-0 right-0" : "translate-x-full right-0")
          : (mobileOpen ? "translate-x-0 left-0" : "-translate-x-full left-0")
      }`}>
        <SidebarContent />
      </aside>

      {/* Main content */}
      <main className={`flex-1 overflow-auto ${isRtl ? "lg:mr-64" : "lg:ml-64"}`}>
        {/* Top bar (mobile) */}
        <div className="lg:hidden flex items-center justify-between px-4 h-14 shrink-0 sticky top-0 z-20"
          style={{ background: "rgba(7,13,26,.95)", backdropFilter: "blur(12px)", borderBottom: "1px solid rgba(255,255,255,.05)" }}>
          <button onClick={() => setMobileOpen(true)} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors">
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
              style={{ background: "linear-gradient(135deg, #f59e0b, #d97706)" }}>
              <UtensilsCrossed className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="text-white font-bold text-sm">QR مطعم</span>
          </div>
          <div className="w-9" />
        </div>

        <div className="p-5 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
