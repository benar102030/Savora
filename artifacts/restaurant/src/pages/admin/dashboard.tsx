import { AdminLayout } from "@/components/layout/admin-layout";
import { useGetDashboard } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { formatIQD } from "@/lib/format";
import { Receipt, Coins, Utensils, Table as TableIcon, TrendingUp, ArrowUpRight } from "lucide-react";
import { useLanguage } from "@/hooks/use-language";
import { useAuth } from "@/hooks/use-auth";

const statCards = (t: (k: string) => string, data: {
  todayRevenue: number; todayOrders: number; activeOrders: number;
  newOrders: number; preparingOrders: number; totalTables: number;
}) => [
  {
    label: t("Today's Revenue"),
    value: formatIQD(data.todayRevenue),
    icon: Coins,
    accent: "#f59e0b",
    bg: "rgba(245,158,11,.08)",
    glow: "rgba(245,158,11,.15)",
    sub: <span className="text-xs flex items-center gap-1" style={{ color: "#4ade80" }}><TrendingUp className="w-3 h-3" /> +12%</span>,
    testId: "text-today-revenue",
  },
  {
    label: t("Today's Orders"),
    value: data.todayOrders,
    icon: Receipt,
    accent: "#818cf8",
    bg: "rgba(129,140,248,.08)",
    glow: "rgba(129,140,248,.15)",
    sub: <span className="text-xs" style={{ color: "rgba(255,255,255,.35)" }}>{t("Total today")}</span>,
    testId: "text-today-orders",
  },
  {
    label: t("Active Orders"),
    value: data.activeOrders,
    icon: Utensils,
    accent: "#fb923c",
    bg: "rgba(251,146,60,.08)",
    glow: "rgba(251,146,60,.15)",
    sub: <span className="text-xs" style={{ color: "rgba(255,255,255,.35)" }}>
      {data.newOrders} {t("New")}, {data.preparingOrders} {t("Preparing")}
    </span>,
    testId: "text-active-orders",
  },
  {
    label: t("Total Tables"),
    value: data.totalTables,
    icon: TableIcon,
    accent: "#34d399",
    bg: "rgba(52,211,153,.08)",
    glow: "rgba(52,211,153,.15)",
    sub: <span className="text-xs flex items-center gap-1" style={{ color: "#34d399" }}><ArrowUpRight className="w-3 h-3" /> {t("Active")}</span>,
    testId: "text-total-tables",
  },
];

export default function DashboardPage() {
  const { data: dashboard, isLoading } = useGetDashboard();
  const { t } = useLanguage();
  const { user } = useAuth();

  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const dateStr = now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });

  return (
    <AdminLayout>
      <div className="space-y-8 animate-slide-up">
        {/* Header */}
        <div className="flex items-end justify-between">
          <div>
            <div className="text-sm font-medium mb-1" style={{ color: "rgba(245,158,11,.8)" }}>
              👋 {t("Welcome back")}, {user?.name?.split(" ")[0]}
            </div>
            <h1 className="text-3xl font-bold tracking-tight" style={{ color: "hsl(var(--foreground))" }}>
              {t("Dashboard")}
            </h1>
          </div>
          <div className="text-right hidden sm:block">
            <div className="text-2xl font-bold font-mono" style={{ color: "hsl(var(--foreground))" }}>{timeStr}</div>
            <div className="text-xs mt-0.5" style={{ color: "hsl(var(--muted-foreground))" }}>{dateStr}</div>
          </div>
        </div>

        {/* Stat cards */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {isLoading || !dashboard ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-2xl h-40" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }}>
                <div className="p-6 space-y-3">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-8 w-32" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
            ))
          ) : (
            statCards(t, dashboard).map((card, i) => (
              <div
                key={i}
                className="rounded-2xl p-6 relative overflow-hidden group transition-all duration-300 hover:scale-[1.02]"
                style={{
                  background: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  boxShadow: `0 4px 24px ${card.glow}`,
                }}
              >
                {/* Background glow */}
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-2xl"
                  style={{ background: `radial-gradient(circle at 80% 20%, ${card.bg} 0%, transparent 70%)` }} />

                {/* Top row */}
                <div className="flex items-start justify-between mb-4 relative z-10">
                  <div className="text-sm font-medium" style={{ color: "hsl(var(--muted-foreground))" }}>
                    {card.label}
                  </div>
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ background: card.bg, border: `1px solid ${card.accent}22` }}>
                    <card.icon className="w-5 h-5" style={{ color: card.accent }} />
                  </div>
                </div>

                {/* Value */}
                <div className="text-3xl font-extrabold mb-1 relative z-10" data-testid={card.testId}
                  style={{ color: "hsl(var(--foreground))" }}>
                  {card.value}
                </div>

                {/* Sub */}
                <div className="relative z-10">{card.sub}</div>

                {/* Accent line */}
                <div className="absolute bottom-0 left-0 right-0 h-0.5 rounded-b-2xl opacity-60"
                  style={{ background: `linear-gradient(90deg, ${card.accent}, transparent)` }} />
              </div>
            ))
          )}
        </div>

        {/* Quick info section */}
        {dashboard && (
          <div className="grid gap-5 lg:grid-cols-3">
            {/* Active orders breakdown */}
            <div className="lg:col-span-2 rounded-2xl p-6"
              style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }}>
              <h2 className="text-base font-semibold mb-5" style={{ color: "hsl(var(--foreground))" }}>
                {t("Orders Overview")}
              </h2>
              <div className="space-y-4">
                {[
                  { label: t("New Orders"),        value: dashboard.newOrders,       accent: "#3b82f6", max: dashboard.activeOrders || 1 },
                  { label: t("Preparing"),          value: dashboard.preparingOrders, accent: "#f59e0b", max: dashboard.activeOrders || 1 },
                  { label: t("Active Total"),       value: dashboard.activeOrders,    accent: "#8b5cf6", max: dashboard.activeOrders || 1 },
                ].map(row => (
                  <div key={row.label}>
                    <div className="flex justify-between text-sm mb-1.5">
                      <span style={{ color: "hsl(var(--muted-foreground))" }}>{row.label}</span>
                      <span className="font-bold" style={{ color: "hsl(var(--foreground))" }}>{row.value}</span>
                    </div>
                    <div className="h-2 rounded-full overflow-hidden" style={{ background: "hsl(var(--muted))" }}>
                      <div className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${Math.min(100, (row.value / row.max) * 100)}%`,
                          background: `linear-gradient(90deg, ${row.accent}, ${row.accent}99)`,
                          boxShadow: `0 0 8px ${row.accent}60`,
                        }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick stats */}
            <div className="rounded-2xl p-6"
              style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }}>
              <h2 className="text-base font-semibold mb-5" style={{ color: "hsl(var(--foreground))" }}>
                {t("Quick Stats")}
              </h2>
              <div className="space-y-4">
                {[
                  { label: t("Tables"), value: dashboard.totalTables, accent: "#34d399" },
                  { label: t("Active Orders"), value: dashboard.activeOrders, accent: "#fb923c" },
                  { label: t("Today Revenue"), value: formatIQD(dashboard.todayRevenue), accent: "#f59e0b", small: true },
                ].map(s => (
                  <div key={s.label} className="flex items-center justify-between py-2"
                    style={{ borderBottom: "1px solid hsl(var(--border))" }}>
                    <span className="text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>{s.label}</span>
                    <span className={`font-bold ${s.small ? "text-sm" : "text-lg"}`} style={{ color: s.accent }}>
                      {s.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
