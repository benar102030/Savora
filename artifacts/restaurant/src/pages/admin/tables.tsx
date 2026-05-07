import { AdminLayout } from "@/components/layout/admin-layout";
import {
  OrderStatus,
  getListOrdersQueryKey,
  getListTablesQueryKey,
  type RestaurantTable,
  useCreateTable,
  useDeleteTable,
  useListOrders,
  useListTables,
  useUpdateTable,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BellRing,
  CheckCircle2,
  Edit2,
  ExternalLink,
  LayoutGrid,
  Plus,
  QrCode,
  Receipt,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useQueryClient } from "@tanstack/react-query";
import { Switch } from "@/components/ui/switch";
import { useLanguage } from "@/hooks/use-language";
import { useAuth } from "@/hooks/use-auth";

interface TableRequest {
  id: number;
  tableId: number;
  type: "call_waiter" | "request_bill";
}

type TableStatus = "needs-help" | "waiting-bill" | "ready" | "occupied" | "empty";

export default function TablesPage() {
  const queryClient = useQueryClient();
  const { t, isRtl } = useLanguage();
  const { token } = useAuth();
  const { data: tables, isLoading } = useListTables();
  const { data: orders } = useListOrders(undefined, { query: { queryKey: getListOrdersQueryKey() } });
  const createTable = useCreateTable();
  const updateTable = useUpdateTable();
  const deleteTable = useDeleteTable();
  const [requests, setRequests] = useState<TableRequest[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [qrTableId, setQrTableId] = useState<number | null>(null);

  const [formData, setFormData] = useState({
    tableNumber: 1,
    name: "",
    capacity: 4,
    isActive: true,
  });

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
      // Ignore polling errors.
    }
  }, [token]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const activeOrders = useMemo(
    () => (orders || []).filter((order) => order.status !== OrderStatus.delivered && order.status !== OrderStatus.cancelled),
    [orders]
  );

  const tablesWithState = useMemo(() => {
    return (tables || []).map((table) => {
      const tableRequests = requests.filter((request) => request.tableId === table.id);
      const tableOrders = activeOrders.filter((order) => order.tableId === table.id);

      let status: TableStatus = "empty";
      if (tableRequests.some((request) => request.type === "request_bill")) {
        status = "waiting-bill";
      } else if (tableRequests.some((request) => request.type === "call_waiter")) {
        status = "needs-help";
      } else if (tableOrders.some((order) => order.status === OrderStatus.ready)) {
        status = "ready";
      } else if (tableOrders.length > 0) {
        status = "occupied";
      }

      return {
        ...table,
        status,
        activeOrders: tableOrders.length,
        requests: tableRequests.length,
      };
    });
  }, [activeOrders, requests, tables]);

  const statusMeta: Record<
    TableStatus,
    { label: string; color: string; bg: string; border: string; glow: string; icon: typeof BellRing }
  > = {
    "needs-help": {
      label: t("Needs Help"),
      color: "#22c55e",
      bg: "rgba(34,197,94,.12)",
      border: "rgba(34,197,94,.24)",
      glow: "rgba(34,197,94,.18)",
      icon: BellRing,
    },
    "waiting-bill": {
      label: t("Waiting Bill"),
      color: "#818cf8",
      bg: "rgba(129,140,248,.12)",
      border: "rgba(129,140,248,.24)",
      glow: "rgba(129,140,248,.18)",
      icon: Receipt,
    },
    ready: {
      label: t("Ready To Serve"),
      color: "#f59e0b",
      bg: "rgba(245,158,11,.12)",
      border: "rgba(245,158,11,.24)",
      glow: "rgba(245,158,11,.2)",
      icon: CheckCircle2,
    },
    occupied: {
      label: t("Occupied"),
      color: "#38bdf8",
      bg: "rgba(56,189,248,.12)",
      border: "rgba(56,189,248,.22)",
      glow: "rgba(56,189,248,.16)",
      icon: Users,
    },
    empty: {
      label: t("Empty"),
      color: "#94a3b8",
      bg: "rgba(148,163,184,.12)",
      border: "rgba(148,163,184,.2)",
      glow: "rgba(148,163,184,.14)",
      icon: LayoutGrid,
    },
  };

  const summaryCards = useMemo(() => {
    const byStatus = tablesWithState.reduce(
      (acc, table) => {
        acc[table.status] += 1;
        return acc;
      },
      { "needs-help": 0, "waiting-bill": 0, ready: 0, occupied: 0, empty: 0 } as Record<TableStatus, number>
    );

    return [
      {
        label: t("Tables"),
        value: tablesWithState.length,
        sub: t("Table Overview"),
        color: "#f59e0b",
        bg: "rgba(245,158,11,.1)",
        icon: LayoutGrid,
      },
      {
        label: t("Occupied"),
        value: byStatus.occupied + byStatus.ready,
        sub: t("Open Tables"),
        color: "#38bdf8",
        bg: "rgba(56,189,248,.1)",
        icon: Users,
      },
      {
        label: t("Pending Requests"),
        value: requests.length,
        sub: t("Needs Attention"),
        color: "#22c55e",
        bg: "rgba(34,197,94,.1)",
        icon: BellRing,
      },
      {
        label: t("Ready To Serve"),
        value: byStatus.ready,
        sub: t("Live table layout"),
        color: "#f97316",
        bg: "rgba(249,115,22,.1)",
        icon: CheckCircle2,
      },
    ];
  }, [requests.length, t, tablesWithState]);

  const handleOpenNew = () => {
    setFormData({ tableNumber: 1, name: "", capacity: 4, isActive: true });
    setEditingId(null);
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (table: RestaurantTable) => {
    setFormData({
      tableNumber: table.tableNumber,
      name: table.name,
      capacity: table.capacity,
      isActive: table.isActive,
    });
    setEditingId(table.id);
    setIsDialogOpen(true);
  };

  const handleSave = () => {
    if (editingId) {
      updateTable.mutate(
        { id: editingId, data: formData },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListTablesQueryKey() });
            setIsDialogOpen(false);
          },
        }
      );
    } else {
      createTable.mutate(
        { data: formData },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListTablesQueryKey() });
            setIsDialogOpen(false);
          },
        }
      );
    }
  };

  const handleDelete = (id: number) => {
    if (confirm(t("Delete") + "?")) {
      deleteTable.mutate(
        { id },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListTablesQueryKey() });
          },
        }
      );
    }
  };

  const getPublicOrigin = () => {
    return window.location.origin.replace(/\/$/, "");
  };

  const getMenuUrl = (tableId: number) => {
    return `${getPublicOrigin()}/menu/${tableId}`;
  };

  const getQrUrl = (tableId: number) => {
    const url = getMenuUrl(tableId);
    return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(url)}`;
  };

  return (
    <AdminLayout>
      <div dir={isRtl ? "rtl" : "ltr"} className="space-y-8 animate-slide-up">
        <section
          className="overflow-hidden rounded-[28px] border px-6 py-6 md:px-8"
          style={{
            background: "linear-gradient(135deg, rgba(15,23,42,.98) 0%, rgba(17,24,39,.95) 55%, rgba(8,47,73,.55) 100%)",
            borderColor: "rgba(255,255,255,.08)",
            boxShadow: "0 20px 60px rgba(0,0,0,.2)",
          }}
        >
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-3">
              <div
                className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em]"
                style={{ background: "rgba(245,158,11,.12)", color: "#f5c96b", border: "1px solid rgba(245,158,11,.2)" }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {t("Tables")}
              </div>
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-white md:text-4xl">{t("Tables")}</h1>
                <p className="mt-2 max-w-2xl text-sm leading-6" style={{ color: "rgba(255,255,255,.58)" }}>
                  {t("Manage QR access and seating")}
                </p>
              </div>
            </div>

            <Button onClick={handleOpenNew} data-testid="btn-new-table" className="self-start lg:self-auto">
              <Plus className="me-2 h-4 w-4" /> {t("Add Table")}
            </Button>
          </div>
        </section>

        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {isLoading
            ? Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-32 w-full rounded-[24px]" />)
            : summaryCards.map((card) => (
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
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl" style={{ background: card.bg, color: card.color }}>
                      <card.icon className="h-5 w-5" />
                    </div>
                  </div>
                </section>
              ))}
        </div>

        <section
          className="rounded-[28px] border p-6"
          style={{
            background: "hsl(var(--card))",
            borderColor: "hsl(var(--border))",
            boxShadow: "0 16px 40px rgba(0,0,0,.08)",
          }}
        >
          <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold" style={{ color: "hsl(var(--foreground))" }}>
                {t("Table Overview")}
              </h2>
              <p className="mt-1 text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
                {t("Live table layout")}
              </p>
            </div>
            <div className="inline-flex rounded-full px-3 py-1 text-xs font-semibold" style={{ background: "rgba(129,140,248,.1)", color: "#818cf8" }}>
              {tablesWithState.length}
            </div>
          </div>

          {isLoading ? (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => <Skeleton key={index} className="h-60 w-full rounded-[24px]" />)}
            </div>
          ) : tablesWithState.length === 0 ? (
            <div className="rounded-2xl border px-4 py-10 text-center text-muted-foreground" style={{ borderColor: "hsl(var(--border))" }}>
              {t("No data")}
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {tablesWithState.map((table) => {
                const meta = statusMeta[table.status];
                const StatusIcon = meta.icon;
                return (
                  <article
                    key={table.id}
                    className="group overflow-hidden rounded-[24px] border p-5 transition-all duration-300 hover:-translate-y-1"
                    style={{
                      background: "linear-gradient(180deg, rgba(255,255,255,.03), rgba(255,255,255,.015))",
                      borderColor: meta.border,
                      boxShadow: `0 16px 38px ${meta.glow}`,
                    }}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div
                          className="flex h-12 w-12 items-center justify-center rounded-2xl text-lg font-black"
                          style={{ background: meta.bg, color: meta.color }}
                        >
                          {table.tableNumber}
                        </div>
                        <div>
                          <div className="text-lg font-bold" style={{ color: "hsl(var(--foreground))" }}>
                            {table.name || `${t("Table")} ${table.tableNumber}`}
                          </div>
                          <div className="mt-1 text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                            {t("Capacity")}: {table.capacity} {t("seats")}
                          </div>
                        </div>
                      </div>

                      <div
                        className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold"
                        style={{ background: meta.bg, color: meta.color, border: `1px solid ${meta.border}` }}
                      >
                        <StatusIcon className="h-3.5 w-3.5" />
                        {meta.label}
                      </div>
                    </div>

                    <div className="mt-5 grid grid-cols-3 gap-3">
                      <div className="rounded-2xl px-3 py-3 text-center" style={{ background: "rgba(255,255,255,.03)" }}>
                        <div className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                          {t("Orders")}
                        </div>
                        <div className="mt-1 text-lg font-bold" style={{ color: "hsl(var(--foreground))" }}>
                          {table.activeOrders}
                        </div>
                      </div>
                      <div className="rounded-2xl px-3 py-3 text-center" style={{ background: "rgba(255,255,255,.03)" }}>
                        <div className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                          {t("Pending Requests")}
                        </div>
                        <div className="mt-1 text-lg font-bold" style={{ color: "hsl(var(--foreground))" }}>
                          {table.requests}
                        </div>
                      </div>
                      <div className="rounded-2xl px-3 py-3 text-center" style={{ background: "rgba(255,255,255,.03)" }}>
                        <div className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                          {t("Active")}
                        </div>
                        <div className="mt-2 flex justify-center">
                          <Switch
                            checked={table.isActive}
                            onCheckedChange={(val) =>
                              updateTable.mutate(
                                { id: table.id, data: { isActive: val } },
                                { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListTablesQueryKey() }) }
                              )
                            }
                          />
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-2">
                      <Button variant="outline" className="justify-center" onClick={() => setQrTableId(table.id)}>
                        <QrCode className="me-2 h-4 w-4" />
                        {t("View QR Code")}
                      </Button>
                      <a href={getMenuUrl(table.id)} target="_blank" rel="noreferrer" className="contents">
                        <Button variant="outline" className="justify-center">
                          <ExternalLink className="me-2 h-4 w-4" />
                          {t("Open Menu")}
                        </Button>
                      </a>
                    </div>

                    <div className="mt-3 flex gap-2">
                      <Button variant="ghost" size="sm" className="flex-1 justify-center" onClick={() => handleOpenEdit(table)}>
                        <Edit2 className="me-2 h-4 w-4" />
                        {t("Edit")}
                      </Button>
                      <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleDelete(table.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingId ? t("Edit Table") : t("Add Table")}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>{t("Table Number")}</Label>
                <Input type="number" value={formData.tableNumber} onChange={(e) => setFormData({ ...formData, tableNumber: parseInt(e.target.value) })} />
              </div>
              <div className="space-y-2">
                <Label>{t("Name")} ({t("Optional")})</Label>
                <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>{t("Capacity")}</Label>
                <Input type="number" value={formData.capacity} onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) })} />
              </div>
              <Button className="w-full" onClick={handleSave}>{t("Save")}</Button>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={qrTableId !== null} onOpenChange={() => setQrTableId(null)}>
          <DialogContent className="sm:max-w-md flex flex-col items-center justify-center p-8">
            <DialogHeader>
              <DialogTitle>{t("QR Code")}</DialogTitle>
            </DialogHeader>
            {qrTableId && (
              <div className="mt-4 flex flex-col items-center">
                <img src={getQrUrl(qrTableId)} alt={`QR for Table ${qrTableId}`} className="h-64 w-64 rounded-2xl border bg-white p-2 shadow-sm" />
                <p className="mt-4 text-sm text-muted-foreground">{t("Scan QR to order")}</p>
                <a href={getMenuUrl(qrTableId)} target="_blank" rel="noreferrer" className="mt-2 text-xs text-muted-foreground hover:text-primary">
                  {getMenuUrl(qrTableId)}
                </a>
                <a href={getQrUrl(qrTableId)} download={`table-${qrTableId}-qr.png`} className="mt-4 text-primary font-medium hover:underline">
                  {t("Download QR")}
                </a>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}
