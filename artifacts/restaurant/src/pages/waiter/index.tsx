import { useCallback, useEffect, useMemo, useState } from "react";
import {
  OrderStatus,
  type Order,
  type UpdateOrderStatusBodyStatus,
  getListOrdersQueryKey,
  useListOrders,
  useListTables,
  useUpdateOrderStatus,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "@/components/layout/admin-layout";
import { useAuth } from "@/hooks/use-auth";
import { useLanguage } from "@/hooks/use-language";
import { useRealtimeEvents } from "@/hooks/use-realtime-events";
import { useToast } from "@/hooks/use-toast";
import { formatIQD } from "@/lib/format";
import { getPaymentMethodLabel } from "@/lib/payment-methods";
import { applyOrderStatusLocally, enqueueOrderStatusUpdate } from "@/lib/offline-queue";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  ChefHat,
  Clock3,
  ClipboardList,
  ExternalLink,
  Printer,
  Receipt,
  Sparkles,
  Table2,
  X,
} from "lucide-react";
import { Link } from "wouter";
import { formatDistanceToNow } from "date-fns";

interface TableRequest {
  id: number;
  tableId: number;
  tableNumber: number;
  type: "call_waiter" | "request_bill";
  status: "pending" | "done";
  createdAt: string;
}

type FloorStatus = "needs-help" | "waiting-bill" | "pending-approval" | "ready" | "occupied" | "empty";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function printReceipt(order: Order, getItemName: (orderItem: Order["items"][number]) => string) {
  const popup = window.open("", "_blank", "width=420,height=720");
  if (!popup) return;

  const rows = order.items.map((item) => {
    const total = Number(item.unitPrice) * item.quantity;
    return `
      <tr>
        <td>${escapeHtml(getItemName(item))}</td>
        <td style="text-align:center">${item.quantity}</td>
        <td style="text-align:right">${escapeHtml(formatIQD(total))}</td>
      </tr>
    `;
  }).join("");

  popup.document.write(`
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Receipt #${order.id}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 24px; color: #111827; }
          h1, h2, p { margin: 0; }
          .header { margin-bottom: 16px; }
          .muted { color: #6b7280; font-size: 12px; }
          .card { border: 1px solid #e5e7eb; border-radius: 12px; padding: 16px; margin-top: 16px; }
          table { width: 100%; border-collapse: collapse; margin-top: 12px; }
          th, td { padding: 8px 0; border-bottom: 1px solid #e5e7eb; font-size: 14px; }
          th { text-align: left; color: #6b7280; font-weight: 600; }
          .totals { margin-top: 16px; display: grid; gap: 8px; }
          .line { display: flex; justify-content: space-between; font-size: 14px; }
          .total { font-size: 18px; font-weight: 700; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Savora</h1>
          <p class="muted">Order #${order.id}</p>
          <p class="muted">Table ${order.tableNumber}</p>
        </div>
        <div class="card">
          <p><strong>Customer:</strong> ${escapeHtml(order.customerName || "-")}</p>
          <p><strong>Payment:</strong> ${escapeHtml(getPaymentMethodLabel(order.paymentMethod))}</p>
          <p><strong>Status:</strong> ${escapeHtml(order.status)}</p>
          <p><strong>Created:</strong> ${escapeHtml(new Date(order.createdAt).toLocaleString())}</p>
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th style="text-align:center">Qty</th>
                <th style="text-align:right">Total</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
          <div class="totals">
            <div class="line"><span>Subtotal</span><span>${escapeHtml(formatIQD(order.subtotal))}</span></div>
            <div class="line"><span>Discount</span><span>${escapeHtml(formatIQD(order.discountAmount || 0))}</span></div>
            <div class="line total"><span>Total</span><span>${escapeHtml(formatIQD(order.total))}</span></div>
          </div>
        </div>
        <script>window.onload = () => { window.print(); };</script>
      </body>
    </html>
  `);
  popup.document.close();
}

export default function WaiterPage() {
  const queryClient = useQueryClient();
  const { token, user } = useAuth();
  const { toast } = useToast();
  const { t, language, isRtl } = useLanguage();
  const { data: tables, isLoading: tablesLoading } = useListTables();
  const { data: orders, isLoading: ordersLoading } = useListOrders(undefined, { query: { queryKey: getListOrdersQueryKey() } });
  const updateStatus = useUpdateOrderStatus();

  const [requests, setRequests] = useState<TableRequest[]>([]);

  const fetchRequests = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch("/api/requests?status=pending", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data: TableRequest[] = await res.json();
      setRequests(data);
    } catch {
      // Ignore transient polling errors.
    }
  }, [token]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  useEffect(() => {
    const refresh = () => {
      queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() });
      fetchRequests();
    };

    window.addEventListener("savora:refresh", refresh);
    return () => window.removeEventListener("savora:refresh", refresh);
  }, [fetchRequests, queryClient]);

  useRealtimeEvents({
    "order:created": () => queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() }),
    "order:updated": () => queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() }),
    "request:created": fetchRequests,
    "request:updated": fetchRequests,
  });

  const dismissRequest = useCallback(async (id: number) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/requests/${id}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: "done" }),
      });

      if (res.ok) {
        setRequests((current) => current.filter((request) => request.id !== id));
      }
    } catch {
      toast({ variant: "destructive", title: t("Request failed"), description: t("Please try again") });
    }
  }, [t, toast, token]);

  const moveOrder = useCallback((id: number, status: UpdateOrderStatusBodyStatus) => {
    queryClient.setQueryData(getListOrdersQueryKey(), (current) =>
      applyOrderStatusLocally(current as Order[] | undefined, id, status)
    );

    if (!navigator.onLine) {
      enqueueOrderStatusUpdate(id, status);
      toast({ title: t("Queued for sync"), description: `${t("Order")} #${id}` });
      return;
    }

    updateStatus.mutate({ id, data: { status } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() });
        toast({ title: t("Mark Delivered"), description: `${t("Order")} #${id}` });
      },
    });
  }, [queryClient, t, toast, updateStatus]);

  const getItemName = useCallback((item: Order["items"][number]) => {
    if (!item.menuItem) return "";
    if (language === "ku") return item.menuItem.nameKu || item.menuItem.nameEn;
    if (language === "ar") return item.menuItem.nameAr || item.menuItem.nameEn;
    return item.menuItem.nameEn;
  }, [language]);

  const activeOrders = useMemo(() =>
    (orders || []).filter((order) => order.status !== OrderStatus.pending_approval && order.status !== OrderStatus.delivered && order.status !== OrderStatus.cancelled),
  [orders]);

  const pendingApprovalOrders = useMemo(() =>
    (orders || []).filter((order) => order.status === OrderStatus.pending_approval),
  [orders]);

  const readyOrders = useMemo(() =>
    (orders || []).filter((order) => order.status === OrderStatus.ready),
  [orders]);

  const floorCards = useMemo(() => {
    const activeTableIds = new Set(activeOrders.map((order) => order.tableId));

    return (tables || []).map((table) => {
      const tableRequests = requests.filter((request) => request.tableId === table.id);
      const tableOrders = activeOrders
        .filter((order) => order.tableId === table.id)
        .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
      const readyOrder = tableOrders.find((order) => order.status === OrderStatus.ready);

      let status: FloorStatus = "empty";
      if (tableRequests.some((request) => request.type === "request_bill")) {
        status = "waiting-bill";
      } else if (tableRequests.some((request) => request.type === "call_waiter")) {
        status = "needs-help";
      } else if ((orders || []).some((order) => order.tableId === table.id && order.status === OrderStatus.pending_approval)) {
        status = "pending-approval";
      } else if (readyOrder) {
        status = "ready";
      } else if (activeTableIds.has(table.id)) {
        status = "occupied";
      }

      return {
        ...table,
        requestCount: tableRequests.length,
        activeOrders: tableOrders.length,
        latestOrder: tableOrders[0],
        latestRequest: tableRequests.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))[0],
        status,
      };
    });
  }, [activeOrders, orders, requests, tables]);

  const statusMeta: Record<FloorStatus, { label: string; accent: string; bg: string; border: string }> = {
    "needs-help": {
      label: t("Needs Help"),
      accent: "#22c55e",
      bg: "rgba(34,197,94,.12)",
      border: "rgba(34,197,94,.25)",
    },
    "waiting-bill": {
      label: t("Waiting Bill"),
      accent: "#818cf8",
      bg: "rgba(129,140,248,.12)",
      border: "rgba(129,140,248,.25)",
    },
    ready: {
      label: t("Ready To Serve"),
      accent: "#f59e0b",
      bg: "rgba(245,158,11,.12)",
      border: "rgba(245,158,11,.25)",
    },
    "pending-approval": {
      label: t("Pending Approval"),
      accent: "#ef4444",
      bg: "rgba(239,68,68,.12)",
      border: "rgba(239,68,68,.25)",
    },
    occupied: {
      label: t("Occupied"),
      accent: "#38bdf8",
      bg: "rgba(56,189,248,.12)",
      border: "rgba(56,189,248,.25)",
    },
    empty: {
      label: t("Empty"),
      accent: "#94a3b8",
      bg: "rgba(148,163,184,.12)",
      border: "rgba(148,163,184,.2)",
    },
  };

  const sortedRequests = useMemo(
    () => [...requests].sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt)),
    [requests]
  );

  const sortedReadyOrders = useMemo(
    () => [...readyOrders].sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt)),
    [readyOrders]
  );

  const sortedPendingApprovalOrders = useMemo(
    () => [...pendingApprovalOrders].sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt)),
    [pendingApprovalOrders]
  );

  const summaryCards = [
    {
      label: t("Open Tables"),
      value: floorCards.filter((card) => card.status !== "empty").length,
      sub: t("Table Overview"),
      icon: Table2,
      accent: "#38bdf8",
      bg: "rgba(56,189,248,.1)",
    },
    {
      label: t("Ready To Serve"),
      value: readyOrders.length,
      sub: t("Service Queue"),
      icon: ChefHat,
      accent: "#f59e0b",
      bg: "rgba(245,158,11,.1)",
    },
    {
      label: t("Pending Approval"),
      value: pendingApprovalOrders.length,
      sub: t("Cash orders"),
      icon: Receipt,
      accent: "#ef4444",
      bg: "rgba(239,68,68,.1)",
    },
    {
      label: t("Pending Requests"),
      value: requests.length,
      sub: t("Needs Attention"),
      icon: BellRing,
      accent: "#22c55e",
      bg: "rgba(34,197,94,.1)",
    },
    {
      label: t("Waiting Bill"),
      value: requests.filter((request) => request.type === "request_bill").length,
      sub: t("Request Bill"),
      icon: Receipt,
      accent: "#818cf8",
      bg: "rgba(129,140,248,.1)",
    },
  ];

  const requestMeta: Record<TableRequest["type"], { label: string; accent: string; bg: string; border: string }> = {
    call_waiter: {
      label: t("Call Waiter"),
      accent: "#22c55e",
      bg: "rgba(34,197,94,.1)",
      border: "rgba(34,197,94,.24)",
    },
    request_bill: {
      label: t("Request Bill"),
      accent: "#818cf8",
      bg: "rgba(129,140,248,.1)",
      border: "rgba(129,140,248,.24)",
    },
  };

  return (
    <AdminLayout>
      <div dir={isRtl ? "rtl" : "ltr"} className="space-y-8 animate-slide-up">
        <section
          className="overflow-hidden rounded-[28px] border px-6 py-6 md:px-8"
          style={{
            background: "linear-gradient(135deg, rgba(15,23,42,.98) 0%, rgba(17,24,39,.95) 58%, rgba(120,53,15,.5) 100%)",
            borderColor: "rgba(255,255,255,.08)",
            boxShadow: "0 20px 60px rgba(0,0,0,.18)",
          }}
        >
          <div className="grid gap-6 xl:grid-cols-[1.5fr_.95fr] xl:items-end">
            <div className="space-y-4">
              <div
                className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em]"
                style={{ background: "rgba(245,158,11,.12)", color: "#f5c96b", border: "1px solid rgba(245,158,11,.2)" }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {t("Smart System")}
              </div>

              <div className="space-y-2">
                <div className="text-sm font-medium" style={{ color: "rgba(245,158,11,.85)" }}>
                  {t("Welcome back")}, {user?.name?.split(" ")[0] || "Savora"}
                </div>
                <h1 className="text-3xl font-bold tracking-tight text-white md:text-4xl">{t("Waiter Panel")}</h1>
                <p className="max-w-2xl text-sm leading-6" style={{ color: "rgba(255,255,255,.58)" }}>
                  {t("Live floor overview")}
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-1">
              <div className="rounded-[22px] border p-4" style={{ background: "rgba(255,255,255,.05)", borderColor: "rgba(255,255,255,.08)" }}>
                <div className="text-xs uppercase tracking-[0.14em]" style={{ color: "rgba(255,255,255,.45)" }}>
                  {t("Service Queue")}
                </div>
                <div className="mt-2 text-2xl font-black text-white">{sortedRequests.length}</div>
              </div>
              <div className="rounded-[22px] border p-4" style={{ background: "rgba(255,255,255,.05)", borderColor: "rgba(255,255,255,.08)" }}>
                <div className="text-xs uppercase tracking-[0.14em]" style={{ color: "rgba(255,255,255,.45)" }}>
                  {t("Ready To Serve")}
                </div>
                <div className="mt-2 text-2xl font-black text-white">{sortedReadyOrders.length}</div>
              </div>
              <div className="rounded-[22px] border p-4" style={{ background: "rgba(255,255,255,.05)", borderColor: "rgba(255,255,255,.08)" }}>
                <div className="text-xs uppercase tracking-[0.14em]" style={{ color: "rgba(255,255,255,.45)" }}>
                  {t("Table Status")}
                </div>
                <div className="mt-2 text-2xl font-black text-white">{floorCards.length}</div>
              </div>
            </div>
          </div>
        </section>

        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {summaryCards.map((card) => (
            <section
              key={card.label}
              className="rounded-[24px] border p-5"
              style={{
                background: "hsl(var(--card))",
                borderColor: "hsl(var(--border))",
                boxShadow: "0 16px 40px rgba(0,0,0,.08)",
              }}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm font-medium" style={{ color: "hsl(var(--muted-foreground))" }}>
                    {card.label}
                  </div>
                  <div className="mt-2 text-3xl font-black" style={{ color: "hsl(var(--foreground))" }}>
                    {card.value}
                  </div>
                  <div className="mt-2 text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                    {card.sub}
                  </div>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl" style={{ background: card.bg, color: card.accent }}>
                  <card.icon className="h-5 w-5" />
                </div>
              </div>
            </section>
          ))}
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.08fr_1.22fr]">
          <section
            className="rounded-[28px] border p-6"
            style={{
              background: "hsl(var(--card))",
              borderColor: "hsl(var(--border))",
              boxShadow: "0 16px 40px rgba(0,0,0,.08)",
            }}
          >
            <div className="mb-6 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold" style={{ color: "hsl(var(--foreground))" }}>
                  {t("Service Queue")}
                </h2>
                <p className="mt-1 text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
                  {t("Needs Attention")}
                </p>
              </div>
              <div className="inline-flex h-11 min-w-11 items-center justify-center rounded-2xl px-3 text-sm font-bold" style={{ background: "rgba(34,197,94,.1)", color: "#16a34a" }}>
                {sortedRequests.length}
              </div>
            </div>

            {sortedRequests.length === 0 ? (
              <div className="rounded-[22px] border px-4 py-10 text-center" style={{ borderColor: "hsl(var(--border))", background: "rgba(255,255,255,.02)" }}>
                <BellRing className="mx-auto h-10 w-10" style={{ color: "hsl(var(--muted-foreground))", opacity: 0.35 }} />
                <div className="mt-4 text-sm font-medium" style={{ color: "hsl(var(--foreground))" }}>
                  {t("No pending requests")}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {sortedRequests.map((request) => {
                  const meta = requestMeta[request.type];

                  return (
                    <article
                      key={request.id}
                      className="rounded-[22px] border p-4 transition-all duration-200 hover:-translate-y-0.5"
                      style={{
                        borderColor: meta.border,
                        background: `linear-gradient(180deg, ${meta.bg}, rgba(255,255,255,.02))`,
                      }}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <div className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold" style={{ background: meta.bg, color: meta.accent }}>
                              <BellRing className="h-3.5 w-3.5" />
                              {meta.label}
                            </div>
                            <div className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold" style={{ background: "rgba(148,163,184,.12)", color: "#64748b" }}>
                              <Table2 className="h-3.5 w-3.5" />
                              {t("Table")} {request.tableNumber}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
                            <Clock3 className="h-4 w-4" />
                            {formatDistanceToNow(new Date(request.createdAt), { addSuffix: true })}
                          </div>
                        </div>

                        <button
                          onClick={() => dismissRequest(request.id)}
                          className="inline-flex items-center justify-center rounded-xl px-4 py-2 text-sm font-semibold transition-colors"
                          style={{ background: "hsl(var(--foreground))", color: "hsl(var(--background))" }}
                        >
                          {t("Dismiss")}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section
            className="rounded-[28px] border p-6"
            style={{
              background: "hsl(var(--card))",
              borderColor: "hsl(var(--border))",
              boxShadow: "0 16px 40px rgba(0,0,0,.08)",
            }}
          >
            <div className="mb-6 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold" style={{ color: "hsl(var(--foreground))" }}>
                  {t("Pending Approval")}
                </h2>
                <p className="mt-1 text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
                  {t("Cash orders")}
                </p>
              </div>
              <div className="inline-flex h-11 min-w-11 items-center justify-center rounded-2xl px-3 text-sm font-bold" style={{ background: "rgba(239,68,68,.12)", color: "#ef4444" }}>
                {sortedPendingApprovalOrders.length}
              </div>
            </div>

            {ordersLoading ? (
              <div className="grid gap-4 lg:grid-cols-2">
                {Array.from({ length: 2 }).map((_, index) => (
                  <Skeleton key={index} className="h-56 w-full rounded-[22px]" />
                ))}
              </div>
            ) : sortedPendingApprovalOrders.length === 0 ? (
              <div className="rounded-[22px] border px-4 py-10 text-center" style={{ borderColor: "hsl(var(--border))", background: "rgba(255,255,255,.02)" }}>
                <Receipt className="mx-auto h-10 w-10" style={{ color: "hsl(var(--muted-foreground))", opacity: 0.35 }} />
                <div className="mt-4 text-sm font-medium" style={{ color: "hsl(var(--foreground))" }}>
                  {t("No orders waiting approval")}
                </div>
              </div>
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                {sortedPendingApprovalOrders.map((order) => (
                  <article
                    key={order.id}
                    className="overflow-hidden rounded-[24px] border"
                    style={{
                      borderColor: "rgba(239,68,68,.22)",
                      background: "linear-gradient(180deg, rgba(239,68,68,.08), rgba(255,255,255,.02))",
                      boxShadow: "0 16px 36px rgba(239,68,68,.08)",
                    }}
                  >
                    <div className="border-b px-5 py-4" style={{ borderColor: "rgba(239,68,68,.16)" }}>
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="text-lg font-bold" style={{ color: "hsl(var(--foreground))" }}>
                            {t("Table")} {order.tableNumber}
                          </div>
                          <div className="mt-1 text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
                            {t("Order")} #{order.id} · {formatIQD(order.total)}
                          </div>
                        </div>
                        <div className="rounded-full px-3 py-1 text-xs font-semibold" style={{ background: "rgba(239,68,68,.12)", color: "#ef4444" }}>
                          {t("Cash")}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3 px-5 py-4">
                      {order.items.slice(0, 4).map((item) => (
                        <div key={item.id} className="flex items-center justify-between gap-3 text-sm">
                          <div className="truncate font-medium" style={{ color: "hsl(var(--foreground))" }}>
                            {getItemName(item)}
                          </div>
                          <div className="shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold" style={{ background: "rgba(148,163,184,.12)", color: "#64748b" }}>
                            x{item.quantity}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="grid gap-2 border-t px-5 py-4 sm:grid-cols-2" style={{ borderColor: "rgba(239,68,68,.14)" }}>
                      <button
                        onClick={() => moveOrder(order.id, OrderStatus.cancelled as UpdateOrderStatusBodyStatus)}
                        className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold"
                        style={{ background: "rgba(239,68,68,.12)", color: "#ef4444", border: "1px solid rgba(239,68,68,.22)" }}
                      >
                        <X className="h-4 w-4" />
                        {t("Reject")}
                      </button>
                      <button
                        onClick={() => moveOrder(order.id, OrderStatus.new as UpdateOrderStatusBodyStatus)}
                        className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white"
                        style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)" }}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {t("Approve")}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section
            className="rounded-[28px] border p-6"
            style={{
              background: "hsl(var(--card))",
              borderColor: "hsl(var(--border))",
              boxShadow: "0 16px 40px rgba(0,0,0,.08)",
            }}
          >
            <div className="mb-6 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold" style={{ color: "hsl(var(--foreground))" }}>
                  {t("Ready To Serve")}
                </h2>
                <p className="mt-1 text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
                  {t("Service Queue")}
                </p>
              </div>
              <div className="inline-flex h-11 min-w-11 items-center justify-center rounded-2xl px-3 text-sm font-bold" style={{ background: "rgba(245,158,11,.12)", color: "#d97706" }}>
                {sortedReadyOrders.length}
              </div>
            </div>

            {ordersLoading ? (
              <div className="grid gap-4 lg:grid-cols-2">
                {Array.from({ length: 2 }).map((_, index) => (
                  <Skeleton key={index} className="h-56 w-full rounded-[22px]" />
                ))}
              </div>
            ) : sortedReadyOrders.length === 0 ? (
              <div className="rounded-[22px] border px-4 py-10 text-center" style={{ borderColor: "hsl(var(--border))", background: "rgba(255,255,255,.02)" }}>
                <ChefHat className="mx-auto h-10 w-10" style={{ color: "hsl(var(--muted-foreground))", opacity: 0.35 }} />
                <div className="mt-4 text-sm font-medium" style={{ color: "hsl(var(--foreground))" }}>
                  {t("No ready orders")}
                </div>
              </div>
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                {sortedReadyOrders.map((order) => (
                  <article
                    key={order.id}
                    className="overflow-hidden rounded-[24px] border"
                    style={{
                      borderColor: "rgba(245,158,11,.22)",
                      background: "linear-gradient(180deg, rgba(245,158,11,.08), rgba(255,255,255,.02))",
                      boxShadow: "0 16px 36px rgba(245,158,11,.08)",
                    }}
                  >
                    <div className="border-b px-5 py-4" style={{ borderColor: "rgba(245,158,11,.16)" }}>
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="text-lg font-bold" style={{ color: "hsl(var(--foreground))" }}>
                            {t("Table")} {order.tableNumber}
                          </div>
                          <div className="mt-1 text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
                            {t("Order")} #{order.id}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-bold" style={{ color: "#d97706" }}>
                            {formatIQD(order.total)}
                          </div>
                          <div className="mt-1 text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                            {order.items.length} {t("items")}
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 flex items-center gap-2 text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
                        <Clock3 className="h-4 w-4" />
                        {formatDistanceToNow(new Date(order.createdAt), { addSuffix: true })}
                      </div>
                    </div>

                    <div className="space-y-3 px-5 py-4">
                      {order.items.slice(0, 4).map((item) => (
                        <div key={item.id} className="flex items-center justify-between gap-3 text-sm">
                          <div className="truncate font-medium" style={{ color: "hsl(var(--foreground))" }}>
                            {getItemName(item)}
                          </div>
                          <div className="shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold" style={{ background: "rgba(148,163,184,.12)", color: "#64748b" }}>
                            x{item.quantity}
                          </div>
                        </div>
                      ))}
                      {order.items.length > 4 && (
                        <div className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                          +{order.items.length - 4} {t("items")}
                        </div>
                      )}
                    </div>

                    <div className="grid gap-2 border-t px-5 py-4 sm:grid-cols-2" style={{ borderColor: "rgba(245,158,11,.14)" }}>
                      <button
                        onClick={() => printReceipt(order, getItemName)}
                        className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold"
                        style={{ background: "rgba(255,255,255,.82)", color: "#111827" }}
                      >
                        <Printer className="h-4 w-4" />
                        {t("Print Receipt")}
                      </button>
                      <button
                        onClick={() => moveOrder(order.id, OrderStatus.delivered as UpdateOrderStatusBodyStatus)}
                        className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white"
                        style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)" }}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {t("Serve Now")}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        <section
          className="rounded-[28px] border p-6"
          style={{
            background: "hsl(var(--card))",
            borderColor: "hsl(var(--border))",
            boxShadow: "0 16px 40px rgba(0,0,0,.08)",
          }}
        >
          <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-lg font-bold" style={{ color: "hsl(var(--foreground))" }}>
                {t("Table Status")}
              </h2>
              <p className="mt-1 text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
                {t("Live table layout")}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {Object.entries(statusMeta).map(([key, meta]) => (
                <div
                  key={key}
                  className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold"
                  style={{ background: meta.bg, color: meta.accent, borderColor: meta.border }}
                >
                  <span className="h-2 w-2 rounded-full" style={{ background: meta.accent }} />
                  {meta.label}
                </div>
              ))}
            </div>
          </div>

          {tablesLoading ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <Skeleton key={index} className="h-56 w-full rounded-[24px]" />
              ))}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {floorCards.map((table) => {
                const meta = statusMeta[table.status];

                return (
                  <article
                    key={table.id}
                    className="overflow-hidden rounded-[24px] border transition-all duration-300 hover:-translate-y-1"
                    style={{
                      borderColor: meta.border,
                      background: "linear-gradient(180deg, rgba(255,255,255,.03), rgba(255,255,255,.015))",
                      boxShadow: "0 14px 34px rgba(0,0,0,.06)",
                    }}
                  >
                    <div className="border-b px-5 py-4" style={{ borderColor: "rgba(148,163,184,.16)" }}>
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <div className="text-lg font-bold" style={{ color: "hsl(var(--foreground))" }}>
                            {t("Table")} {table.tableNumber}
                          </div>
                          <div className="text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
                            {table.name || "-"}
                          </div>
                        </div>
                        <div
                          className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-semibold"
                          style={{ background: meta.bg, color: meta.accent, borderColor: meta.border }}
                        >
                          <span className="h-2 w-2 rounded-full" style={{ background: meta.accent }} />
                          {meta.label}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 px-5 py-4">
                      <div className="rounded-2xl px-4 py-3" style={{ background: "rgba(255,255,255,.03)" }}>
                        <div className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                          {t("Active Orders")}
                        </div>
                        <div className="mt-1 text-xl font-bold" style={{ color: "hsl(var(--foreground))" }}>
                          {table.activeOrders}
                        </div>
                      </div>
                      <div className="rounded-2xl px-4 py-3" style={{ background: "rgba(255,255,255,.03)" }}>
                        <div className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                          {t("Pending Requests")}
                        </div>
                        <div className="mt-1 text-xl font-bold" style={{ color: "hsl(var(--foreground))" }}>
                          {table.requestCount}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3 px-5 pb-5">
                      <div className="rounded-2xl border px-4 py-3" style={{ borderColor: "hsl(var(--border))", background: "rgba(255,255,255,.02)" }}>
                        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: "hsl(var(--muted-foreground))" }}>
                          <ClipboardList className="h-3.5 w-3.5" />
                          {t("Order")}
                        </div>
                        <div className="mt-2 text-sm" style={{ color: "hsl(var(--foreground))" }}>
                          {table.latestOrder ? `#${table.latestOrder.id} - ${formatIQD(table.latestOrder.total)}` : "-"}
                        </div>
                        {table.latestOrder && (
                          <div className="mt-1 text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                            {formatDistanceToNow(new Date(table.latestOrder.createdAt), { addSuffix: true })}
                          </div>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <Link
                          href={`/menu/${table.id}`}
                          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold"
                          style={{ background: "hsl(var(--foreground))", color: "hsl(var(--background))" }}
                        >
                          <ExternalLink className="h-4 w-4" />
                          {t("Open Menu")}
                        </Link>

                        {table.latestOrder && table.latestOrder.status === OrderStatus.ready ? (
                          <button
                            onClick={() => moveOrder(table.latestOrder!.id, OrderStatus.delivered as UpdateOrderStatusBodyStatus)}
                            className="inline-flex items-center justify-center rounded-xl px-4 py-3"
                            style={{ background: "rgba(34,197,94,.12)", color: "#16a34a", border: "1px solid rgba(34,197,94,.22)" }}
                            title={t("Serve Now")}
                          >
                            <ArrowRight className="h-4 w-4" />
                          </button>
                        ) : (
                          <div
                            className="inline-flex items-center justify-center rounded-xl px-4 py-3"
                            style={{ background: "rgba(148,163,184,.1)", color: "#94a3b8", border: "1px solid rgba(148,163,184,.16)" }}
                            title={t("Ready To Serve")}
                          >
                            <Clock3 className="h-4 w-4" />
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </AdminLayout>
  );
}
