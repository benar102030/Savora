import { AdminLayout } from "@/components/layout/admin-layout";
import {
  GetReportSummaryPeriod,
  getGetReportSummaryQueryKey,
  getListOrdersQueryKey,
  useGetReportSummary,
  useGetTopItems,
  useListOrders,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useLanguage } from "@/hooks/use-language";
import { formatIQD } from "@/lib/format";
import { getPaymentMethodLabel, paymentMethodColors } from "@/lib/payment-methods";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ChartColumnBig,
  CreditCard,
  Download,
  Receipt,
  ShoppingBag,
  Star,
  TimerReset,
  TrendingUp,
  Wallet,
} from "lucide-react";

interface ReportTopItem {
  id?: number;
  nameEn: string;
  nameKu?: string | null;
  nameAr?: string | null;
  totalOrders: number;
}

interface TrendPoint {
  label: string;
  revenue: number;
  orders: number;
}

interface ReviewSummary {
  totalReviews: number;
  averageRating: number;
  recent: Array<{
    id: number;
    orderId: number;
    tableNumber?: number | null;
    rating: number;
    comment?: string | null;
    createdAt: string;
  }>;
}

const PERIOD_OPTIONS = [
  { value: GetReportSummaryPeriod.today, key: "Today" },
  { value: GetReportSummaryPeriod.weekly, key: "This Week" },
  { value: GetReportSummaryPeriod.monthly, key: "This Month" },
  { value: GetReportSummaryPeriod.all, key: "All Time" },
] as const;

function startOfDay(value: Date) {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
}

function addDays(value: Date, days: number) {
  const date = new Date(value);
  date.setDate(date.getDate() + days);
  return date;
}

function monthLabel(value: Date) {
  return value.toLocaleDateString([], { month: "short" });
}

export default function ReportsPage() {
  const queryClient = useQueryClient();
  const [period, setPeriod] = useState<GetReportSummaryPeriod>(GetReportSummaryPeriod.today);
  const [isExporting, setIsExporting] = useState(false);
  const { t, getLocalName, isRtl } = useLanguage();

  const { data: summary, isLoading: isLoadingSummary } = useGetReportSummary(
    { period },
    { query: { queryKey: [...getGetReportSummaryQueryKey(), period] } }
  );
  const { data: topItems, isLoading: isLoadingItems } = useGetTopItems({ limit: 8 });
  const { data: orders, isLoading: isLoadingOrders } = useListOrders();
  const { data: reviewSummary, isLoading: isLoadingReviews } = useQuery<ReviewSummary>({
    queryKey: ["report-reviews"],
    queryFn: async () => {
      const response = await fetch("/api/reports/reviews");
      if (!response.ok) throw new Error("Failed to load reviews");
      return response.json();
    },
  });

  const filteredOrders = useMemo(() => {
    const allOrders = orders || [];
    const now = new Date();

    return allOrders.filter((order) => {
      const createdAt = new Date(order.createdAt);
      if (period === GetReportSummaryPeriod.today) {
        return createdAt.toDateString() === now.toDateString();
      }
      if (period === GetReportSummaryPeriod.weekly) {
        const weeklyStart = startOfDay(addDays(now, -6));
        return createdAt >= weeklyStart;
      }
      if (period === GetReportSummaryPeriod.monthly) {
        return createdAt.getMonth() === now.getMonth() && createdAt.getFullYear() === now.getFullYear();
      }
      return true;
    });
  }, [orders, period]);

  const trendData = useMemo<TrendPoint[]>(() => {
    const now = new Date();
    const bucketMap = new Map<string, TrendPoint>();

    if (period === GetReportSummaryPeriod.today) {
      for (let hour = 0; hour < 24; hour += 3) {
        const label = `${String(hour).padStart(2, "0")}:00`;
        bucketMap.set(label, { label, revenue: 0, orders: 0 });
      }

      filteredOrders.forEach((order) => {
        const date = new Date(order.createdAt);
        const bucketHour = Math.floor(date.getHours() / 3) * 3;
        const label = `${String(bucketHour).padStart(2, "0")}:00`;
        const current = bucketMap.get(label);
        if (current) {
          current.revenue += Number(order.total);
          current.orders += 1;
        }
      });
      return Array.from(bucketMap.values());
    }

    if (period === GetReportSummaryPeriod.weekly) {
      for (let offset = 6; offset >= 0; offset -= 1) {
        const date = startOfDay(addDays(now, -offset));
        const key = date.toISOString().slice(0, 10);
        bucketMap.set(key, {
          label: date.toLocaleDateString([], { weekday: "short" }),
          revenue: 0,
          orders: 0,
        });
      }

      filteredOrders.forEach((order) => {
        const key = startOfDay(new Date(order.createdAt)).toISOString().slice(0, 10);
        const current = bucketMap.get(key);
        if (current) {
          current.revenue += Number(order.total);
          current.orders += 1;
        }
      });
      return Array.from(bucketMap.values());
    }

    if (period === GetReportSummaryPeriod.monthly) {
      const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      for (let day = 1; day <= daysInMonth; day += 1) {
        const date = new Date(now.getFullYear(), now.getMonth(), day);
        const key = date.toISOString().slice(0, 10);
        bucketMap.set(key, { label: `${day}`, revenue: 0, orders: 0 });
      }

      filteredOrders.forEach((order) => {
        const key = startOfDay(new Date(order.createdAt)).toISOString().slice(0, 10);
        const current = bucketMap.get(key);
        if (current) {
          current.revenue += Number(order.total);
          current.orders += 1;
        }
      });

      const allPoints = Array.from(bucketMap.values());
      return allPoints.length > 12 ? allPoints.filter((_, index) => index % Math.ceil(allPoints.length / 12) === 0) : allPoints;
    }

    const monthBuckets = new Map<string, TrendPoint>();
    for (let offset = 5; offset >= 0; offset -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const key = `${date.getFullYear()}-${date.getMonth()}`;
      monthBuckets.set(key, { label: monthLabel(date), revenue: 0, orders: 0 });
    }

    filteredOrders.forEach((order) => {
      const date = new Date(order.createdAt);
      const key = `${date.getFullYear()}-${date.getMonth()}`;
      const current = monthBuckets.get(key);
      if (current) {
        current.revenue += Number(order.total);
        current.orders += 1;
      }
    });
    return Array.from(monthBuckets.values());
  }, [filteredOrders, period]);

  const paymentData = useMemo(() => {
    const icons = {
      cash: Wallet,
      fib: CreditCard,
      zaincash: CreditCard,
      asia_hawala: CreditCard,
      online: CreditCard,
    };

    return ["cash", "fib", "zaincash", "asia_hawala", "online"].map((method) => ({
      key: method,
      label: getPaymentMethodLabel(method, t),
      value: filteredOrders
        .filter((order) => order.paymentMethod === method)
        .reduce((sum, order) => sum + Number(order.total), 0),
      color: paymentMethodColors[method],
      icon: icons[method as keyof typeof icons],
    }));
  }, [filteredOrders, t]);

  const topRevenue = Math.max(...trendData.map((point) => point.revenue), 0);
  const bestWindow = trendData.reduce<TrendPoint | null>((best, current) => {
    if (!best || current.revenue > best.revenue) return current;
    return best;
  }, null);

  const topItemsLocalized = useMemo(() => {
    return ((topItems || []) as unknown as ReportTopItem[]).map((item, index) => ({
      id: item.id ?? index,
      label: getLocalName(item),
      nameEn: item.nameEn,
      totalOrders: item.totalOrders,
      color: ["#f59e0b", "#fb923c", "#facc15", "#f97316", "#38bdf8", "#22c55e"][index % 6],
    }));
  }, [getLocalName, topItems]);

  const latestOrders = useMemo(() => {
    return [...filteredOrders]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 8);
  }, [filteredOrders]);

  const markRefund = async (orderId: number, refundStatus: "refunded" | "cash_refunded" | "failed") => {
    const response = await fetch(`/api/orders/${orderId}/refund`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refundStatus }),
    });
    if (response.ok) {
      queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() });
    }
  };

  const completionRate = summary?.totalOrders
    ? Math.round((summary.completedOrders / summary.totalOrders) * 100)
    : 0;

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const response = await fetch(`/api/reports/export?period=${period}`);
      if (!response.ok) throw new Error("Export failed");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `report-${period}-${new Date().toISOString().split("T")[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Export error", err);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <AdminLayout>
      <div dir={isRtl ? "rtl" : "ltr"} className="space-y-6 animate-slide-up">
        <section
          className="rounded-[28px] border px-6 py-6 md:px-8"
          style={{
            background: "linear-gradient(135deg, rgba(15,23,42,.98) 0%, rgba(17,24,39,.95) 55%, rgba(88,28,12,.42) 100%)",
            borderColor: "rgba(255,255,255,.08)",
            boxShadow: "0 22px 70px rgba(0,0,0,.22)",
          }}
        >
          <div className="flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between">
            <div className="space-y-3">
              <div
                className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em]"
                style={{ background: "rgba(245,158,11,.12)", color: "#f5c96b", border: "1px solid rgba(245,158,11,.2)" }}
              >
                <ChartColumnBig className="h-3.5 w-3.5" />
                {t("Reports")}
              </div>
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-white md:text-4xl">{t("Reports")}</h1>
                <p className="mt-2 max-w-2xl text-sm leading-6" style={{ color: "rgba(255,255,255,.58)" }}>
                  {t("Sales and performance metrics.")}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-3 xl:items-end">
              <div
                className="grid grid-cols-2 gap-2 rounded-2xl p-1 md:grid-cols-4"
                style={{ background: "rgba(255,255,255,.05)", border: "1px solid rgba(255,255,255,.08)" }}
              >
                {PERIOD_OPTIONS.map((option) => {
                  const active = option.value === period;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setPeriod(option.value)}
                      className="rounded-xl px-4 py-2 text-sm font-medium transition-all"
                      style={
                        active
                          ? {
                              background: "linear-gradient(135deg, rgba(245,158,11,.22), rgba(217,119,6,.18))",
                              color: "#f7d693",
                              boxShadow: "inset 0 0 0 1px rgba(245,158,11,.26)",
                            }
                          : { color: "rgba(255,255,255,.56)" }
                      }
                    >
                      {t(option.key)}
                    </button>
                  );
                })}
              </div>

              <Button
                variant="outline"
                onClick={handleExport}
                disabled={isExporting}
                className="border-white/10 bg-white/5 text-white hover:bg-white/10"
                data-testid="export-excel-btn"
              >
                <Download className="me-2 h-4 w-4" />
                {isExporting ? t("Loading...") : t("Export Excel")}
              </Button>
            </div>
          </div>
        </section>

        <div className="grid gap-6 xl:grid-cols-[1.45fr_.95fr]">
          <section
            className="rounded-[28px] border p-6"
            style={{ background: "hsl(var(--card))", borderColor: "hsl(var(--border))", boxShadow: "0 14px 40px rgba(0,0,0,.08)" }}
          >
            <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold" style={{ color: "hsl(var(--foreground))" }}>
                  {t("Revenue Flow")}
                </h2>
                <p className="mt-1 text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
                  {t("Revenue by Time")}
                </p>
              </div>
              {summary && (
                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    { label: t("Total Revenue"), value: formatIQD(summary.totalRevenue), icon: TrendingUp, accent: "#f59e0b" },
                    { label: t("Orders in Period"), value: summary.totalOrders, icon: Receipt, accent: "#818cf8" },
                    { label: t("Completion Rate"), value: `${completionRate}%`, icon: ShoppingBag, accent: "#22c55e" },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-2xl px-4 py-3"
                      style={{ background: "rgba(255,255,255,.03)", border: "1px solid hsl(var(--border))" }}
                    >
                      <div className="flex items-center gap-2 text-xs uppercase tracking-[0.14em]" style={{ color: "hsl(var(--muted-foreground))" }}>
                        <item.icon className="h-3.5 w-3.5" style={{ color: item.accent }} />
                        {item.label}
                      </div>
                      <div className="mt-2 text-2xl font-black" style={{ color: "hsl(var(--foreground))" }}>
                        {item.value}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {isLoadingSummary || isLoadingOrders ? (
              <Skeleton className="h-[360px] w-full rounded-2xl" />
            ) : (
              <div className="grid gap-5 xl:grid-cols-[1.25fr_.75fr]">
                <div className="h-[340px] rounded-2xl" style={{ background: "rgba(255,255,255,.02)" }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trendData} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
                      <defs>
                        <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.42} />
                          <stop offset="100%" stopColor="#f59e0b" stopOpacity={0.04} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
                      <YAxis tickLine={false} axisLine={false} fontSize={12} tickFormatter={(value) => `${Math.round(value / 1000)}k`} />
                      <Tooltip
                        contentStyle={{
                          background: "rgba(15,23,42,.96)",
                          border: "1px solid rgba(255,255,255,.08)",
                          borderRadius: 16,
                        }}
                        formatter={(value: number, name: string) => [
                          name === "revenue" ? formatIQD(value) : value,
                          name === "revenue" ? t("Total Revenue") : t("Orders"),
                        ]}
                      />
                      <Area type="monotone" dataKey="revenue" stroke="#f59e0b" strokeWidth={3} fill="url(#revenueFill)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-4">
                  <div className="rounded-2xl border p-4" style={{ borderColor: "hsl(var(--border))", background: "rgba(255,255,255,.02)" }}>
                    <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: "hsl(var(--foreground))" }}>
                      <TimerReset className="h-4 w-4" style={{ color: "#818cf8" }} />
                      {t("Peak Window")}
                    </div>
                    <div className="mt-3 text-2xl font-black" style={{ color: "hsl(var(--foreground))" }}>
                      {bestWindow?.label || "--"}
                    </div>
                    <div className="mt-1 text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
                      {bestWindow ? `${formatIQD(bestWindow.revenue)} · ${bestWindow.orders} ${t("Orders")}` : t("No data available")}
                    </div>
                  </div>

                  <div className="rounded-2xl border p-4" style={{ borderColor: "hsl(var(--border))", background: "rgba(255,255,255,.02)" }}>
                    <div className="text-sm font-semibold" style={{ color: "hsl(var(--foreground))" }}>
                      {t("Best Seller")}
                    </div>
                    <div className="mt-3 text-2xl font-black" style={{ color: "hsl(var(--foreground))" }}>
                      {topItemsLocalized[0]?.label || "--"}
                    </div>
                    <div className="mt-1 text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
                      {topItemsLocalized[0] ? `${topItemsLocalized[0].totalOrders} ${t("Orders")}` : t("No data available")}
                    </div>
                  </div>

                  <div className="rounded-2xl border p-4" style={{ borderColor: "hsl(var(--border))", background: "rgba(255,255,255,.02)" }}>
                    <div className="text-sm font-semibold" style={{ color: "hsl(var(--foreground))" }}>
                      {t("Revenue Mix")}
                    </div>
                    <div className="mt-4 space-y-3">
                      {paymentData.map((item) => {
                        const totalRevenue = paymentData.reduce((sum, entry) => sum + entry.value, 0);
                        const width = totalRevenue > 0 ? (item.value / totalRevenue) * 100 : 0;
                        return (
                          <div key={item.key}>
                            <div className="mb-1 flex items-center justify-between text-sm">
                              <span style={{ color: "hsl(var(--foreground))" }}>{item.label}</span>
                              <span style={{ color: "hsl(var(--muted-foreground))" }}>{Math.round(width)}%</span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full" style={{ background: "rgba(148,163,184,.14)" }}>
                              <div className="h-full rounded-full" style={{ width: `${width}%`, background: item.color }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>

          <section className="grid gap-6">
            <section
              className="rounded-[28px] border p-6"
              style={{ background: "hsl(var(--card))", borderColor: "hsl(var(--border))", boxShadow: "0 14px 40px rgba(0,0,0,.08)" }}
            >
              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold" style={{ color: "hsl(var(--foreground))" }}>
                    {t("Payment Split")}
                  </h2>
                  <p className="mt-1 text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
                    {t("Payment Summary")}
                  </p>
                </div>
                <CreditCard className="h-5 w-5" style={{ color: "#818cf8" }} />
              </div>

              {isLoadingOrders ? (
                <Skeleton className="h-[280px] w-full rounded-2xl" />
              ) : (
                <div className="grid items-center gap-4 md:grid-cols-[1fr_.9fr] xl:grid-cols-1 2xl:grid-cols-[1fr_.9fr]">
                  <div className="h-[220px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={paymentData}
                          dataKey="value"
                          nameKey="label"
                          innerRadius={58}
                          outerRadius={92}
                          paddingAngle={4}
                          stroke="transparent"
                        >
                          {paymentData.map((entry) => (
                            <Cell key={entry.key} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value: number) => formatIQD(value)}
                          contentStyle={{
                            background: "rgba(15,23,42,.96)",
                            border: "1px solid rgba(255,255,255,.08)",
                            borderRadius: 16,
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="space-y-3">
                    {paymentData.map((item) => (
                      <div
                        key={item.key}
                        className="rounded-2xl border p-4"
                        style={{ background: "rgba(255,255,255,.02)", borderColor: "hsl(var(--border))" }}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="h-3 w-3 rounded-full" style={{ background: item.color }} />
                            <span className="font-medium" style={{ color: "hsl(var(--foreground))" }}>{item.label}</span>
                          </div>
                          <span className="font-semibold" style={{ color: "hsl(var(--foreground))" }}>{formatIQD(item.value)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            <section
              className="rounded-[28px] border p-6"
              style={{ background: "hsl(var(--card))", borderColor: "hsl(var(--border))", boxShadow: "0 14px 40px rgba(0,0,0,.08)" }}
            >
              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold" style={{ color: "hsl(var(--foreground))" }}>
                    {t("Best Sellers")}
                  </h2>
                  <p className="mt-1 text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
                    {t("Top Selling Items")}
                  </p>
                </div>
                <div className="rounded-full px-3 py-1 text-xs font-semibold" style={{ background: "rgba(245,158,11,.1)", color: "#f59e0b" }}>
                  {topItemsLocalized.length}
                </div>
              </div>

              {isLoadingItems ? (
                <Skeleton className="h-[300px] w-full rounded-2xl" />
              ) : topItemsLocalized.length > 0 ? (
                <div className="space-y-3">
                  {topItemsLocalized.map((item, index) => (
                    <div
                      key={item.id}
                      className="rounded-2xl border p-4"
                      style={{ background: "rgba(255,255,255,.02)", borderColor: "hsl(var(--border))" }}
                    >
                      <div className="flex items-center gap-4">
                        <div
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-sm font-bold"
                          style={{ background: `${item.color}1f`, color: item.color }}
                        >
                          {index + 1}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-semibold" style={{ color: "hsl(var(--foreground))" }}>
                            {item.label}
                          </div>
                          <div className="mt-1 text-xs truncate" style={{ color: "hsl(var(--muted-foreground))" }}>
                            {item.nameEn}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold" style={{ color: "hsl(var(--foreground))" }}>
                            {item.totalOrders}
                          </div>
                          <div className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                            {t("Orders")}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex h-[240px] items-center justify-center text-muted-foreground">
                  {t("No data available")}
                </div>
              )}
            </section>
          </section>
        </div>

        <section
          className="rounded-[28px] border p-6"
          style={{ background: "hsl(var(--card))", borderColor: "hsl(var(--border))", boxShadow: "0 14px 40px rgba(0,0,0,.08)" }}
        >
          <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold" style={{ color: "hsl(var(--foreground))" }}>
                {t("Customer Reviews")}
              </h2>
              <p className="mt-1 text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
                {t("Ratings and comments")}
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold" style={{ background: "rgba(245,158,11,.1)", color: "#f59e0b" }}>
              <Star className="h-3.5 w-3.5" fill="#f59e0b" />
              {(reviewSummary?.averageRating ?? 0).toFixed(1)}
            </div>
          </div>

          {isLoadingReviews ? (
            <Skeleton className="h-[220px] w-full rounded-2xl" />
          ) : reviewSummary && reviewSummary.totalReviews > 0 ? (
            <div className="grid gap-5 lg:grid-cols-[.7fr_1.3fr]">
              <div className="rounded-2xl border p-5" style={{ background: "rgba(255,255,255,.02)", borderColor: "hsl(var(--border))" }}>
                <div className="text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>{t("Average Rating")}</div>
                <div className="mt-3 flex items-end gap-2">
                  <span className="text-4xl font-black" style={{ color: "hsl(var(--foreground))" }}>
                    {reviewSummary.averageRating.toFixed(1)}
                  </span>
                  <span className="pb-1 text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>/ 5</span>
                </div>
                <div className="mt-3 flex gap-1">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <Star
                      key={value}
                      className="h-5 w-5"
                      fill={value <= Math.round(reviewSummary.averageRating) ? "#f59e0b" : "transparent"}
                      style={{ color: value <= Math.round(reviewSummary.averageRating) ? "#f59e0b" : "hsl(var(--muted-foreground))" }}
                    />
                  ))}
                </div>
                <div className="mt-4 text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
                  {reviewSummary.totalReviews} {t("Reviews")}
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {reviewSummary.recent.map((review) => (
                  <div key={review.id} className="rounded-2xl border p-4" style={{ background: "rgba(255,255,255,.02)", borderColor: "hsl(var(--border))" }}>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold" style={{ color: "hsl(var(--foreground))" }}>
                        {t("Order")} #{review.orderId}
                      </span>
                      <div className="flex gap-0.5">
                        {[1, 2, 3, 4, 5].map((value) => (
                          <Star
                            key={value}
                            className="h-3.5 w-3.5"
                            fill={value <= review.rating ? "#f59e0b" : "transparent"}
                            style={{ color: value <= review.rating ? "#f59e0b" : "hsl(var(--muted-foreground))" }}
                          />
                        ))}
                      </div>
                    </div>
                    {review.comment && (
                      <p className="mt-3 line-clamp-3 text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
                        {review.comment}
                      </p>
                    )}
                    <div className="mt-3 text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                      {t("Table")} {review.tableNumber ?? "-"} · {new Date(review.createdAt).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border px-4 py-10 text-center text-muted-foreground" style={{ borderColor: "hsl(var(--border))" }}>
              {t("No reviews yet")}
            </div>
          )}
        </section>

        <section
          className="rounded-[28px] border p-6"
          style={{ background: "hsl(var(--card))", borderColor: "hsl(var(--border))", boxShadow: "0 14px 40px rgba(0,0,0,.08)" }}
        >
          <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold" style={{ color: "hsl(var(--foreground))" }}>
                {t("Recent Activity")}
              </h2>
              <p className="mt-1 text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
                {t("Latest Transactions")}
              </p>
            </div>
            <div className="rounded-full px-3 py-1 text-xs font-semibold" style={{ background: "rgba(129,140,248,.1)", color: "#818cf8" }}>
              {latestOrders.length}
            </div>
          </div>

          {isLoadingOrders ? (
            <Skeleton className="h-[300px] w-full rounded-2xl" />
          ) : latestOrders.length > 0 ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {latestOrders.map((order) => {
                const accent =
                  order.status === "delivered"
                    ? "#22c55e"
                    : order.status === "cancelled"
                      ? "#ef4444"
                      : "#f59e0b";
                return (
                  <div
                    key={order.id}
                    className="rounded-2xl border p-4"
                    style={{ background: "rgba(255,255,255,.02)", borderColor: "hsl(var(--border))" }}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold" style={{ color: "hsl(var(--foreground))" }}>
                            #{order.id}
                          </span>
                          <span
                            className="inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold"
                            style={{ background: `${accent}1a`, color: accent }}
                          >
                            {order.status}
                          </span>
                        </div>
                        <div className="text-sm" style={{ color: "hsl(var(--foreground))" }}>
                          {t("Table")} {order.tableNumber}
                        </div>
                        <div className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                          {new Date(order.createdAt).toLocaleString()}
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="font-bold" style={{ color: "hsl(var(--foreground))" }}>
                          {formatIQD(order.total)}
                        </div>
                        <div className="mt-1 text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                          {getPaymentMethodLabel(order.paymentMethod, t)}
                        </div>
                        {order.status === "cancelled" && order.refundStatus && order.refundStatus !== "not_required" && (
                          <div className="mt-2">
                            <span
                              className="inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold"
                              style={{
                                background: order.refundStatus === "pending" ? "rgba(245,158,11,.14)" : "rgba(34,197,94,.12)",
                                color: order.refundStatus === "pending" ? "#f59e0b" : "#22c55e",
                              }}
                            >
                              {t(order.refundStatus === "pending" ? "Refund Pending" : order.refundStatus === "cash_refunded" ? "Cash Refunded" : "Refunded")}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                    {order.status === "cancelled" && order.refundStatus === "pending" && (
                      <div className="mt-4 grid gap-2 sm:grid-cols-2">
                        <button
                          onClick={() => markRefund(order.id, "refunded")}
                          className="rounded-xl px-3 py-2 text-xs font-semibold"
                          style={{ background: "rgba(34,197,94,.12)", color: "#16a34a", border: "1px solid rgba(34,197,94,.22)" }}
                        >
                          {t("Mark Refunded")}
                        </button>
                        <button
                          onClick={() => markRefund(order.id, "cash_refunded")}
                          className="rounded-xl px-3 py-2 text-xs font-semibold"
                          style={{ background: "rgba(245,158,11,.12)", color: "#d97706", border: "1px solid rgba(245,158,11,.22)" }}
                        >
                          {t("Cash Refund")}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border px-4 py-10 text-center text-muted-foreground" style={{ borderColor: "hsl(var(--border))" }}>
              {t("No orders for this period")}
            </div>
          )}
        </section>
      </div>
    </AdminLayout>
  );
}
