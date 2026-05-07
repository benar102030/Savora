import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import {
  useListOrders, useUpdateOrderStatus, OrderStatus,
  getListOrdersQueryKey, type Order, type UpdateOrderStatusBodyStatus
} from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useQueryClient } from "@tanstack/react-query";
import { formatIQD } from "@/lib/format";
import { formatDistanceToNow } from "date-fns";
import {
  ChefHat, CheckCircle2, Clock, XCircle, UtensilsCrossed,
  Flame, AlertCircle, LogOut, ArrowLeft, BellRing, Receipt, X, RefreshCw
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLanguage, type Language } from "@/hooks/use-language";
import { useAuth } from "@/hooks/use-auth";
import { useRealtimeEvents } from "@/hooks/use-realtime-events";
import { BackgroundColorPicker } from "@/components/background-color-picker";
import { printKitchenTicket } from "@/lib/pos-print";
import { applyOrderStatusLocally, enqueueOrderStatusUpdate } from "@/lib/offline-queue";
import { Link } from "wouter";

interface TableRequest {
  id: number;
  tableId: number;
  tableNumber: number;
  type: "call_waiter" | "request_bill";
  status: "pending" | "done";
  createdAt: string;
}

const orderListQueryKey = getListOrdersQueryKey();

function getElapsedMinutes(createdAt: string) {
  return Math.max(0, Math.floor((Date.now() - new Date(createdAt).getTime()) / 60000));
}

function getTimerTone(order: Order) {
  const elapsed = getElapsedMinutes(order.createdAt);
  const estimated = order.estimatedTime ?? 15;
  if (elapsed > estimated) return { label: "Overdue", color: "#f87171" };
  if (elapsed >= Math.max(1, estimated - 5)) return { label: "Due Soon", color: "#f59e0b" };
  return { label: "On Time", color: "#34d399" };
}

const cols = (t: (k: string) => string) => [
  {
    status: OrderStatus.new,
    label: t("New"),
    accent: "#3b82f6",
    bg: "rgba(59,130,246,.08)",
    border: "rgba(59,130,246,.25)",
    glow: "rgba(59,130,246,.4)",
    dot: "#3b82f6",
  },
  {
    status: OrderStatus.preparing,
    label: t("Preparing"),
    accent: "#f59e0b",
    bg: "rgba(245,158,11,.08)",
    border: "rgba(245,158,11,.25)",
    glow: "rgba(245,158,11,.4)",
    dot: "#f59e0b",
  },
  {
    status: OrderStatus.ready,
    label: t("Ready"),
    accent: "#22c55e",
    bg: "rgba(34,197,94,.08)",
    border: "rgba(34,197,94,.25)",
    glow: "rgba(34,197,94,.4)",
    dot: "#22c55e",
  },
];

export default function KitchenPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { t, language, setLanguage, isRtl } = useLanguage();
  const { user, logout, token } = useAuth();
  const playBeepRef = useRef<(() => void) | null>(null);
  const playChimeRef = useRef<(() => void) | null>(null);
  const [requests, setRequests] = useState<TableRequest[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [, setTimerTick] = useState(0);

  const { data: orders, isLoading, isFetching, refetch } = useListOrders(undefined, {
    query: {
      queryKey: orderListQueryKey,
    },
  });
  const updateStatus = useUpdateOrderStatus();

  useEffect(() => {
    const timer = window.setInterval(() => setTimerTick((value) => value + 1), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const syncOrderIntoCache = useCallback(async (id?: number) => {
    if (!id) {
      await queryClient.invalidateQueries({ queryKey: orderListQueryKey });
      return null;
    }

    try {
      const res = await fetch(`/api/orders/${id}`);
      if (!res.ok) throw new Error("failed to fetch order");
      const order = await res.json() as Order;

      queryClient.setQueryData(orderListQueryKey, (current) => {
        const list = (current as Order[] | undefined) ?? [];
        const index = list.findIndex((entry) => entry.id === order.id);
        const next = index >= 0
          ? list.map((entry) => entry.id === order.id ? order : entry)
          : [order, ...list];

        return next.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
      });

      return order;
    } catch {
      await queryClient.invalidateQueries({ queryKey: orderListQueryKey });
      return null;
    }
  }, [queryClient]);

  const fetchRequests = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch("/api/requests?status=pending", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data: TableRequest[] = await res.json();
      setRequests(data);
    } catch { /* silent */ }
  }, [token]);

  const dismissRequest = useCallback(async (id: number) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/requests/${id}`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ status: "done" }),
      });
      if (res.ok) setRequests(prev => prev.filter(r => r.id !== id));
    } catch { /* silent */ }
  }, [token]);

  const refreshKitchen = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([
        refetch(),
        fetchRequests(),
      ]);
    } finally {
      setIsRefreshing(false);
    }
  }, [fetchRequests, refetch]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  useRealtimeEvents({
    "order:created": async (event) => {
      const data = JSON.parse(event.data) as { id?: number; status?: string };
      const order = await syncOrderIntoCache(data.id);
      playBeepRef.current?.();
      if (order) printKitchenTicket(order, getName);
    },
    "order:updated": async (event) => {
      const data = JSON.parse(event.data) as { id?: number };
      await syncOrderIntoCache(data.id);
    },
    "request:created": (event) => {
      playChimeRef.current?.();
      const data = JSON.parse(event.data) as { tableNumber?: number; type?: string };
      toast({
        title: `🔔 ${data.type === "call_waiter" ? t("Call Waiter Request") : t("Bill Request")}`,
        description: data.tableNumber ? `${t("Table")} ${data.tableNumber}` : undefined,
      });
      fetchRequests();
    },
    "request:updated": fetchRequests,
  });

  useEffect(() => {
    let osc: OscillatorNode | null = null;
    let chimeOsc: OscillatorNode | null = null;
    let ctx: AudioContext | null = null;
    try {
      const AC = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      ctx = new AC();

      osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, ctx.currentTime);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start();
      playBeepRef.current = () => {
        if (!ctx) return;
        void ctx.resume();
        g.gain.cancelScheduledValues(ctx.currentTime);
        g.gain.setValueAtTime(1, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
      };

      chimeOsc = ctx.createOscillator();
      chimeOsc.type = "sine";
      chimeOsc.frequency.setValueAtTime(1200, ctx.currentTime);
      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0, ctx.currentTime);
      chimeOsc.connect(g2);
      g2.connect(ctx.destination);
      chimeOsc.start();
      playChimeRef.current = () => {
        if (!ctx) return;
        void ctx.resume();
        g2.gain.cancelScheduledValues(ctx.currentTime);
        g2.gain.setValueAtTime(0.8, ctx.currentTime);
        g2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
        chimeOsc!.frequency.setValueAtTime(1200, ctx.currentTime);
        chimeOsc!.frequency.setValueAtTime(1400, ctx.currentTime + 0.15);
      };
    } catch { /* silent */ }
    return () => { osc?.stop(); chimeOsc?.stop(); ctx?.close(); };
  }, []);

  const activeOrders = useMemo(() =>
    orders?.filter(o => o.status !== OrderStatus.delivered && o.status !== OrderStatus.cancelled) || [],
    [orders]);

  const move = (id: number, status: UpdateOrderStatusBodyStatus) => {
    queryClient.setQueryData(getListOrdersQueryKey(), (current) =>
      applyOrderStatusLocally(current as Order[] | undefined, id, status)
    );

    if (!navigator.onLine) {
      enqueueOrderStatusUpdate(id, status);
      toast({ title: t("Queued for sync"), description: `${t("Order")} #${id}` });
      return;
    }

    updateStatus.mutate({ id, data: { status } }, {
      onSuccess: (order) => {
        queryClient.setQueryData(orderListQueryKey, (current) =>
          ((current as Order[] | undefined) ?? []).map((entry) => entry.id === order.id ? order : entry)
        );
      }
    });
  };

  const getName = (item: { menuItem?: { nameEn: string; nameKu?: string | null; nameAr?: string | null } | null }) => {
    if (!item.menuItem) return "";
    if (language === "ku") return item.menuItem.nameKu || item.menuItem.nameEn;
    if (language === "ar") return item.menuItem.nameAr || item.menuItem.nameEn;
    return item.menuItem.nameEn;
  };

  const orderServiceLabel = (order: Order) =>
    order.orderType === "takeaway" ? t("Takeaway") : `${t("Table")} ${order.tableNumber}`;

  const columns = cols(t);
  const langs: { value: Language; label: string }[] = [
    { value: "ku", label: "کوردی" }, { value: "ar", label: "العربية" }, { value: "en", label: "EN" },
  ];

  return (
    <div className="app-shell min-h-screen flex flex-col" dir={isRtl ? "rtl" : "ltr"}>

      {/* Header */}
      <header className="shrink-0 px-5 py-4 flex items-center justify-between"
        style={{ background: "rgba(255,255,255,.02)", borderBottom: "1px solid rgba(255,255,255,.06)", backdropFilter: "blur(12px)" }}>
        <div className="flex items-center gap-4">
          {user?.role === "admin" && (
            <Link href="/admin"
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-all duration-200">
              <ArrowLeft className="w-4 h-4" />
            </Link>
          )}
          <div className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background: "rgba(245,158,11,.15)", border: "1px solid rgba(245,158,11,.25)" }}>
            <ChefHat className="w-5 h-5" style={{ color: "#f59e0b" }} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">{t("Kitchen Panel")}</h1>
            <div className="flex items-center gap-1.5 mt-0.5">
              <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: "#22c55e" }} />
              <span className="text-xs" style={{ color: "rgba(255,255,255,.4)" }}>
                {activeOrders.length} {t("Active Orders")}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={refreshKitchen}
            disabled={isRefreshing || isFetching}
            className="h-9 w-9 rounded-xl flex items-center justify-center text-slate-400 transition-all duration-200 hover:text-white hover:bg-white/10 disabled:opacity-50"
            style={{ background: "rgba(255,255,255,.05)", border: "1px solid rgba(255,255,255,.08)" }}
            title={t("Refresh")}
            aria-label={t("Refresh")}
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing || isFetching ? "animate-spin" : ""}`} />
          </button>

          {/* Language */}
          <div className="flex items-center gap-1 p-1 rounded-xl" style={{ background: "rgba(255,255,255,.05)", border: "1px solid rgba(255,255,255,.08)" }}>
            <BackgroundColorPicker />
            {langs.map(l => (
              <button key={l.value} onClick={() => setLanguage(l.value)}
                className="px-2 py-1 rounded-lg text-xs font-medium transition-all duration-200"
                style={language === l.value ? { background: "rgba(245,158,11,.2)", color: "#f59e0b" } : { color: "rgba(255,255,255,.35)" }}>
                {l.label}
              </button>
            ))}
          </div>

          {/* User + logout */}
          {user && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl"
              style={{ background: "rgba(255,255,255,.05)", border: "1px solid rgba(255,255,255,.08)" }}>
              <span className="text-xs font-medium text-white hidden sm:block">{user.name}</span>
              <button onClick={logout} className="p-1 rounded-lg text-slate-500 hover:text-red-400 transition-colors">
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Requests panel */}
      {requests.length > 0 && (
        <div className="px-5 pt-4 pb-0 shrink-0">
          <div className="rounded-2xl overflow-hidden"
            style={{ background: "rgba(129,140,248,.06)", border: "1px solid rgba(129,140,248,.25)", boxShadow: "0 0 24px rgba(129,140,248,.15)" }}>
            <div className="px-4 py-2.5 flex items-center gap-2"
              style={{ borderBottom: "1px solid rgba(129,140,248,.2)", background: "rgba(129,140,248,.08)" }}>
              <BellRing className="w-4 h-4 animate-pulse" style={{ color: "#818cf8" }} />
              <span className="text-xs font-bold uppercase tracking-widest" style={{ color: "#818cf8" }}>
                {t("Pending Requests")}
              </span>
              <span className="ml-auto w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold"
                style={{ background: "#818cf8", color: "#000" }}>
                {requests.length}
              </span>
            </div>
            <div className="flex flex-wrap gap-2 p-3">
              {requests.map(req => (
                <div key={req.id}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl"
                  style={{ background: "rgba(255,255,255,.05)", border: "1px solid rgba(129,140,248,.2)" }}>
                  {req.type === "call_waiter"
                    ? <BellRing className="w-3.5 h-3.5 shrink-0" style={{ color: "#4ade80" }} />
                    : <Receipt className="w-3.5 h-3.5 shrink-0" style={{ color: "#818cf8" }} />}
                  <div>
                    <div className="text-xs font-bold text-white">
                      {t("Table")} {req.tableNumber}
                    </div>
                    <div className="text-[10px]" style={{ color: "rgba(255,255,255,.4)" }}>
                      {req.type === "call_waiter" ? t("Call Waiter") : t("Request Bill")}
                    </div>
                  </div>
                  <button
                    onClick={() => dismissRequest(req.id)}
                    className="p-1 rounded-lg transition-all hover:scale-110 ms-1"
                    style={{ background: "rgba(255,255,255,.08)", color: "rgba(255,255,255,.5)" }}>
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Board */}
      <div className="flex-1 overflow-auto p-5">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[1,2,3].map(i => (
              <div key={i} className="rounded-2xl h-[500px]" style={{ background: "rgba(255,255,255,.03)", border: "1px solid rgba(255,255,255,.07)" }}>
                <Skeleton className="h-full w-full rounded-2xl opacity-20" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 h-full">
            {columns.map(col => {
              const colOrders = activeOrders.filter(o =>
                o.status === col.status ||
                (col.status === OrderStatus.new && o.status === OrderStatus.pending_approval)
              );
              return (
                <div key={col.status} className="flex flex-col rounded-2xl overflow-hidden"
                  style={{ background: "rgba(255,255,255,.02)", border: `1px solid ${col.border}`, boxShadow: `0 0 30px ${col.glow}20` }}>

                  {/* Column header */}
                  <div className="px-4 py-3 shrink-0 flex items-center justify-between"
                    style={{ background: col.bg, borderBottom: `1px solid ${col.border}` }}>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ background: col.accent, boxShadow: `0 0 8px ${col.glow}` }} />
                      <span className="text-xs font-bold uppercase tracking-widest" style={{ color: col.accent }}>
                        {col.label}
                      </span>
                    </div>
                    <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
                      style={{ background: col.accent, color: "#000" }}>
                      {colOrders.length}
                    </div>
                  </div>

                  {/* Orders */}
                  <div className="flex-1 overflow-y-auto p-3 space-y-3">
                    {colOrders.length === 0 ? (
                      <div className="h-48 flex flex-col items-center justify-center gap-3">
                        <UtensilsCrossed className="w-8 h-8 opacity-15" style={{ color: col.accent }} />
                        <p className="text-xs opacity-30 text-white">{t("No orders in this column")}</p>
                      </div>
                    ) : (
                      colOrders.map(order => {
                        const timerTone = getTimerTone(order);
                        const elapsedMinutes = getElapsedMinutes(order.createdAt);
                        return (
                        <div key={order.id}
                          className={`rounded-xl overflow-hidden transition-all duration-200 hover:scale-[1.01] ${col.status === OrderStatus.new ? "animate-pulse-glow" : ""}`}
                          style={{ background: "rgba(255,255,255,.04)", border: `1px solid ${col.border}`, boxShadow: `0 4px 20px rgba(0,0,0,.3)` }}>

                          {/* Order header */}
                          <div className="px-4 py-3 flex items-start justify-between"
                            style={{ borderBottom: `1px solid rgba(255,255,255,.05)`, background: "rgba(255,255,255,.03)" }}>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-white font-bold text-base">
                                  {orderServiceLabel(order)}
                                </span>
                                <span className="text-xs px-2 py-0.5 rounded-full font-bold"
                                  style={{ background: col.bg, color: col.accent, border: `1px solid ${col.border}` }}>
                                  #{order.id}
                                </span>
                              </div>
                              <div className="flex items-center gap-1 mt-1">
                                <Clock className="w-3 h-3" style={{ color: "rgba(255,255,255,.3)" }} />
                                <span className="text-xs" style={{ color: "rgba(255,255,255,.35)" }}>
                                  {formatDistanceToNow(new Date(order.createdAt), { addSuffix: true })}
                                </span>
                              </div>
                              <div className="mt-2 inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-bold"
                                style={{ color: timerTone.color, background: `${timerTone.color}18`, border: `1px solid ${timerTone.color}33` }}>
                                <Clock className="h-3 w-3" />
                                {elapsedMinutes} {t("min")} / {order.estimatedTime ?? 15} {t("min")} · {t(timerTone.label)}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-sm font-bold" style={{ color: col.accent }}>
                                {formatIQD(order.total)}
                              </div>
                              {order.customerName && (
                                <div className="text-xs mt-0.5 max-w-[90px] truncate" style={{ color: "rgba(255,255,255,.3)" }}>
                                  {order.customerName}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Items */}
                          <div className="px-4 py-3">
                            <ul className="space-y-2">
                              {order.items.map(item => (
                                <li key={item.id} className="flex gap-3 items-start">
                                  <div className="w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 mt-0.5"
                                    style={{ background: col.bg, color: col.accent, border: `1px solid ${col.border}` }}>
                                    {item.quantity}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="text-sm font-medium text-white">{getName(item)}</div>
                                    {item.notes && (
                                      <div className="mt-1 text-xs px-2 py-1 rounded-lg flex items-start gap-1"
                                        style={{ background: "rgba(245,158,11,.1)", color: "#fbbf24", border: "1px solid rgba(245,158,11,.2)" }}>
                                        <AlertCircle className="w-3 h-3 mt-0.5 shrink-0" />
                                        {item.notes}
                                      </div>
                                    )}
                                  </div>
                                </li>
                              ))}
                            </ul>
                            {order.notes && (
                              <div className="mt-3 text-xs px-3 py-2 rounded-lg flex items-start gap-2"
                                style={{ background: "rgba(239,68,68,.1)", color: "#f87171", border: "1px solid rgba(239,68,68,.2)" }}>
                                <Flame className="w-3 h-3 mt-0.5 shrink-0" />
                                {order.notes}
                              </div>
                            )}
                          </div>

                          {/* Actions */}
                          <div className="px-3 pb-3 flex flex-col gap-2">
                            {col.status === OrderStatus.new && (
                              <>
                                <button
                                  onClick={() => move(order.id, OrderStatus.preparing as UpdateOrderStatusBodyStatus)}
                                  className="w-full py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 hover:opacity-90 active:scale-95"
                                  style={{ background: "linear-gradient(135deg, #f59e0b, #d97706)", color: "#fff", boxShadow: "0 4px 14px rgba(245,158,11,.3)" }}
                                  data-testid={`btn-start-${order.id}`}>
                                  🍳 {t("Mark Preparing")}
                                </button>
                                <button
                                  onClick={() => move(order.id, OrderStatus.cancelled as UpdateOrderStatusBodyStatus)}
                                  className="w-full py-2 rounded-xl text-xs font-medium transition-all duration-200 hover:opacity-80"
                                  style={{ color: "rgba(248,113,113,.7)", background: "rgba(239,68,68,.08)", border: "1px solid rgba(239,68,68,.2)" }}
                                  data-testid={`btn-cancel-${order.id}`}>
                                  <XCircle className="w-3.5 h-3.5 inline me-1" /> {t("Cancel Order")}
                                </button>
                              </>
                            )}
                            {col.status === OrderStatus.preparing && (
                              <button
                                onClick={() => move(order.id, OrderStatus.ready as UpdateOrderStatusBodyStatus)}
                                className="w-full py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 hover:opacity-90 active:scale-95"
                                style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)", color: "#fff", boxShadow: "0 4px 14px rgba(34,197,94,.3)" }}
                                data-testid={`btn-ready-${order.id}`}>
                                ✅ {t("Mark Ready")}
                              </button>
                            )}
                            {col.status === OrderStatus.ready && (
                              <button
                                onClick={() => move(order.id, OrderStatus.delivered as UpdateOrderStatusBodyStatus)}
                                className="w-full py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 hover:opacity-90 active:scale-95"
                                style={{ background: "rgba(255,255,255,.1)", color: "rgba(255,255,255,.8)", border: "1px solid rgba(255,255,255,.15)" }}
                                data-testid={`btn-deliver-${order.id}`}>
                                <CheckCircle2 className="w-4 h-4 inline me-1.5" /> {t("Mark Delivered")}
                              </button>
                            )}
                          </div>
                        </div>
                      )})
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
