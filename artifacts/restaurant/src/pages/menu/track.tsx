import { useEffect, useState, useCallback } from "react";
import { useParams, useLocation } from "wouter";
import { useLanguage } from "@/hooks/use-language";
import { useRealtimeEvents } from "@/hooks/use-realtime-events";
import { CustomerLayout } from "@/components/layout/customer-layout";
import { formatIQD } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";
import {
  CheckCircle2, Clock, ChefHat, Package, UtensilsCrossed,
  ArrowLeft, RefreshCw, Sparkles, Star, MessageSquare, PencilLine, type LucideIcon
} from "lucide-react";

type OrderStatus = "pending_approval" | "new" | "preparing" | "ready" | "delivered" | "cancelled";

interface TrackingItem {
  id: number;
  quantity: number;
  notes?: string | null;
  nameEn: string | null;
  nameKu: string | null;
  nameAr: string | null;
  unitPrice: string;
}

interface TrackingOrder {
  id: number;
  status: OrderStatus;
  tableNumber: number;
  tableId: number;
  orderType?: "dine_in" | "takeaway" | null;
  customerName?: string | null;
  estimatedTime?: number | null;
  total: string;
  createdAt: string;
  updatedAt: string;
  items: TrackingItem[];
}

const STATUS_STEPS: OrderStatus[] = ["new", "preparing", "ready", "delivered"];

const STATUS_META: Record<OrderStatus, {
  icon: LucideIcon;
  colorVar: string;
  bgVar: string;
}> = {
  pending_approval: { icon: Clock, colorVar: "#f59e0b", bgVar: "rgba(245,158,11,.15)" },
  new: { icon: Clock, colorVar: "#60a5fa", bgVar: "rgba(96,165,250,.15)" },
  preparing: { icon: ChefHat, colorVar: "#f59e0b", bgVar: "rgba(245,158,11,.15)" },
  ready: { icon: Package, colorVar: "#34d399", bgVar: "rgba(52,211,153,.15)" },
  delivered: { icon: CheckCircle2, colorVar: "#34d399", bgVar: "rgba(52,211,153,.15)" },
  cancelled: { icon: UtensilsCrossed, colorVar: "#f87171", bgVar: "rgba(248,113,113,.15)" },
};

export default function OrderTrackingPage() {
  const { tableId, orderId } = useParams();
  const [, navigate] = useLocation();
  const { t, getLocalName, isRtl, language } = useLanguage();
  const { toast } = useToast();

  const [order, setOrder] = useState<TrackingOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  const fetchOrder = useCallback(async () => {
    if (!orderId) return;
    try {
      const res = await fetch(`/api/orders/${orderId}/status`);
      if (!res.ok) {
        if (res.status === 404) {
          setError(t("Order not found"));
        } else {
          setError(t("Failed to load order"));
        }
        return;
      }
      const data: TrackingOrder = await res.json();
      setOrder(data);
      setLastUpdated(new Date());
      setError(null);
    } catch {
      setError(t("Failed to load order"));
    } finally {
      setLoading(false);
    }
  }, [orderId, t]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  useRealtimeEvents({
    "order:created": (event) => {
      const data = JSON.parse(event.data) as { id?: number };
      if (String(data.id) === orderId) fetchOrder();
    },
    "order:updated": (event) => {
      const data = JSON.parse(event.data) as { id?: number };
      if (String(data.id) === orderId) fetchOrder();
    },
  });

  const getItemName = (item: TrackingItem) => {
    if (language === "ku") return item.nameKu || item.nameEn || "";
    if (language === "ar") return item.nameAr || item.nameEn || "";
    return item.nameEn || "";
  };

  const statusLabel = (s: OrderStatus) => {
    const map: Record<OrderStatus, string> = {
      pending_approval: t("Pending Approval"),
      new: t("New Order"),
      preparing: t("Preparing"),
      ready: t("Ready"),
      delivered: t("Delivered"),
      cancelled: t("Cancelled"),
    };
    return map[s];
  };

  const currentStepIndex = order ? STATUS_STEPS.indexOf(order.status) : -1;

  const submitReview = async () => {
    if (!order || isSubmittingReview) return;

    setIsSubmittingReview(true);
    try {
      const response = await fetch(`/api/orders/${order.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating,
          comment: reviewComment.trim() || undefined,
        }),
      });

      if (!response.ok) throw new Error("failed");

      setReviewSubmitted(true);
      toast({ title: t("Review submitted"), description: t("Thank you for your feedback") });
    } catch {
      toast({ variant: "destructive", title: t("Review failed"), description: t("Please try again") });
    } finally {
      setIsSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#06090f" }}>
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center animate-pulse"
            style={{ background: "rgba(245,158,11,.15)", border: "1px solid rgba(245,158,11,.25)" }}>
            <Clock className="w-8 h-8" style={{ color: "#f59e0b" }} />
          </div>
          <p className="text-sm" style={{ color: "rgba(255,255,255,.4)" }}>{t("Loading...")}</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <CustomerLayout>
        <div className="min-h-screen flex flex-col items-center justify-center gap-6 p-6 text-center"
          style={{ background: "hsl(var(--background))" }}>
          <div className="w-20 h-20 rounded-3xl flex items-center justify-center"
            style={{ background: "rgba(248,113,113,.1)", border: "1px solid rgba(248,113,113,.25)" }}>
            <UtensilsCrossed className="w-10 h-10" style={{ color: "#f87171" }} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white mb-2">{error || t("Order not found")}</h2>
            <p className="text-sm" style={{ color: "rgba(255,255,255,.4)" }}>{t("Please contact staff")}</p>
          </div>
          <button
            onClick={() => navigate(`/menu/${tableId}`)}
            className="flex items-center gap-2 px-6 py-3 rounded-2xl font-semibold transition-all hover:scale-105"
            style={{ background: "rgba(245,158,11,.15)", border: "1px solid rgba(245,158,11,.3)", color: "#f59e0b" }}>
            <ArrowLeft className="w-4 h-4" />
            {t("Back to Menu")}
          </button>
        </div>
      </CustomerLayout>
    );
  }

  const isCancelled = order.status === "cancelled";
  const canEditOrder = order.status === "pending_approval" || order.status === "new";
  const meta = STATUS_META[order.status];
  const StatusIcon = meta.icon;

  return (
    <CustomerLayout>
      <div dir={isRtl ? "rtl" : "ltr"} className="min-h-screen pb-8" style={{ background: "hsl(var(--background))" }}>

        {/* Header */}
        <div className="sticky top-0 z-40 px-4 pt-4 pb-3"
          style={{
            background: "hsl(var(--background) / 0.97)",
            backdropFilter: "blur(16px)",
            borderBottom: "1px solid hsl(var(--border))"
          }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigate(`/menu/${tableId}`)}
                className="p-2 rounded-xl transition-colors hover:bg-muted"
                style={{ color: "hsl(var(--muted-foreground))" }}>
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <div className="text-sm font-bold" style={{ color: "hsl(var(--foreground))" }}>
                  {t("Order")} #{order.id}
                </div>
                <div className="text-[10px] flex items-center gap-1" style={{ color: "hsl(var(--muted-foreground))" }}>
                  <Sparkles className="w-2.5 h-2.5" style={{ color: "#f59e0b" }} />
                  {t("Table")} {order.tableNumber}
                  {order.orderType === "takeaway" && ` · ${t("Takeaway")}`}
                </div>
              </div>
            </div>
            <button
              onClick={fetchOrder}
              className="p-2 rounded-xl transition-all hover:scale-110"
              style={{ background: "rgba(245,158,11,.1)", border: "1px solid rgba(245,158,11,.2)", color: "#f59e0b" }}
              title={t("Refresh")}>
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-4 py-6 space-y-6 max-w-lg mx-auto">

          {/* Status hero card */}
          <div className="rounded-3xl p-6 text-center animate-slide-up"
            style={{
              background: "hsl(var(--card))",
              border: `1px solid ${meta.colorVar}40`,
              boxShadow: `0 0 30px ${meta.colorVar}20`,
            }}>
            <div className="w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-4"
              style={{ background: meta.bgVar, border: `1px solid ${meta.colorVar}40` }}>
              <StatusIcon className="w-10 h-10" style={{ color: meta.colorVar }} />
            </div>
            <h1 className="text-2xl font-bold mb-1" style={{ color: meta.colorVar }}>
              {statusLabel(order.status)}
            </h1>
            {order.estimatedTime && !isCancelled && order.status !== "delivered" && (
              <div className="flex items-center justify-center gap-1.5 mt-2"
                style={{ color: "rgba(255,255,255,.5)" }}>
                <Clock className="w-3.5 h-3.5" />
                <span className="text-sm">
                  {t("Estimated")}: <span className="font-semibold text-white">{order.estimatedTime} {t("min")}</span>
                </span>
              </div>
            )}
            {lastUpdated && (
              <p className="text-[10px] mt-2" style={{ color: "rgba(255,255,255,.25)" }}>
                {t("Last updated")}: {lastUpdated.toLocaleTimeString()}
              </p>
            )}
            {canEditOrder && (
              <button
                type="button"
                onClick={() => navigate(`/menu/${tableId}?editOrder=${order.id}`)}
                className="mt-5 inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold transition-all hover:scale-[1.02] active:scale-[.98]"
                style={{ background: "linear-gradient(135deg, #60a5fa, #2563eb)", color: "#fff", boxShadow: "0 8px 22px rgba(37,99,235,.28)" }}
              >
                <PencilLine className="h-4 w-4" />
                {t("Edit Order")}
              </button>
            )}
          </div>

          {canEditOrder && (
            <div className="rounded-2xl px-4 py-3 text-xs leading-5"
              style={{ background: "rgba(96,165,250,.1)", border: "1px solid rgba(96,165,250,.22)", color: "#bfdbfe" }}>
              {t("You can change this order until the kitchen starts preparing it")}
            </div>
          )}

          {/* Step progress */}
          {!isCancelled && (
            <div className="rounded-2xl p-5"
              style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }}>
              <div className="relative flex items-start justify-between">
                {/* Progress line */}
                <div className="absolute top-5 inset-x-0 h-0.5 z-0"
                  style={{ background: "hsl(var(--border))", margin: "0 2rem" }}>
                  <div
                    className="h-full transition-all duration-700"
                    style={{
                      background: "linear-gradient(90deg, #f59e0b, #34d399)",
                      width: currentStepIndex >= 0
                        ? `${(currentStepIndex / (STATUS_STEPS.length - 1)) * 100}%`
                        : "0%",
                    }}
                  />
                </div>

                {STATUS_STEPS.map((step, idx) => {
                  const isCompleted = idx < currentStepIndex;
                  const isCurrent = idx === currentStepIndex;
                  const stepMeta = STATUS_META[step];
                  const StepIcon = stepMeta.icon;
                  const stepLabel: Record<OrderStatus, string> = {
                    pending_approval: t("Pending Approval"),
                    new: t("New"),
                    preparing: t("Preparing"),
                    ready: t("Ready"),
                    delivered: t("Delivered"),
                    cancelled: t("Cancelled"),
                  };
                  return (
                    <div key={step} className="relative z-10 flex flex-col items-center gap-2" style={{ width: "25%" }}>
                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center transition-all duration-500"
                        style={
                          isCompleted || isCurrent
                            ? {
                              background: isCurrent ? stepMeta.bgVar : "rgba(52,211,153,.15)",
                              border: `2px solid ${isCurrent ? stepMeta.colorVar : "#34d399"}`,
                              boxShadow: isCurrent ? `0 0 16px ${stepMeta.colorVar}60` : "none",
                            }
                            : {
                              background: "hsl(var(--muted))",
                              border: "2px solid hsl(var(--border))",
                            }
                        }>
                        <StepIcon
                          className="w-4 h-4"
                          style={{
                            color: isCompleted ? "#34d399" : isCurrent ? stepMeta.colorVar : "rgba(255,255,255,.25)",
                          }}
                        />
                      </div>
                      <span className="text-[10px] font-medium text-center leading-tight"
                        style={{
                          color: isCurrent
                            ? stepMeta.colorVar
                            : isCompleted
                              ? "#34d399"
                              : "rgba(255,255,255,.3)",
                        }}>
                        {stepLabel[step]}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Order items */}
          <div className="rounded-2xl overflow-hidden"
            style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }}>
            <div className="px-4 py-3 flex items-center gap-2"
              style={{ borderBottom: "1px solid hsl(var(--border))" }}>
              <UtensilsCrossed className="w-4 h-4" style={{ color: "#f59e0b" }} />
              <span className="font-semibold text-sm" style={{ color: "hsl(var(--foreground))" }}>
                {t("Your Order")}
              </span>
            </div>
            <div className="divide-y" style={{ borderColor: "hsl(var(--border))" }}>
              {order.items.map(item => (
                <div key={item.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0 text-sm font-bold"
                    style={{ background: "rgba(245,158,11,.1)", color: "#f59e0b" }}>
                    {item.quantity}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate" style={{ color: "hsl(var(--foreground))" }}>
                      {getItemName(item)}
                    </p>
                    {item.notes && (
                      <p className="text-[11px] truncate mt-0.5" style={{ color: "hsl(var(--muted-foreground))" }}>
                        {item.notes}
                      </p>
                    )}
                  </div>
                  <span className="text-sm font-semibold shrink-0" style={{ color: "#f59e0b" }}>
                    {formatIQD(Number(item.unitPrice) * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
            <div className="px-4 py-3 flex items-center justify-between"
              style={{ borderTop: "1px solid hsl(var(--border))", background: "rgba(245,158,11,.04)" }}>
              <span className="text-sm font-bold" style={{ color: "hsl(var(--foreground))" }}>{t("Total")}</span>
              <span className="text-lg font-bold" style={{ color: "#f59e0b" }}>
                {formatIQD(Number(order.total))}
              </span>
            </div>
          </div>

          {order.status === "delivered" && (
            <div className="rounded-2xl p-5 space-y-4"
              style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }}>
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4" style={{ color: "#f59e0b" }} />
                <div>
                  <h2 className="text-sm font-bold" style={{ color: "hsl(var(--foreground))" }}>{t("Rate your experience")}</h2>
                  <p className="text-xs mt-0.5" style={{ color: "hsl(var(--muted-foreground))" }}>{t("Tell us about the food and service")}</p>
                </div>
              </div>

              {reviewSubmitted ? (
                <div className="rounded-2xl px-4 py-3 text-sm font-medium"
                  style={{ background: "rgba(52,211,153,.12)", border: "1px solid rgba(52,211,153,.25)", color: "#34d399" }}>
                  {t("Thank you for your feedback")}
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setRating(value)}
                        className="p-1.5 rounded-xl transition-all hover:scale-110"
                        style={{ background: value <= rating ? "rgba(245,158,11,.14)" : "hsl(var(--muted))" }}
                        aria-label={`${t("Rating")} ${value}`}
                      >
                        <Star
                          className="w-6 h-6"
                          fill={value <= rating ? "#f59e0b" : "transparent"}
                          style={{ color: value <= rating ? "#f59e0b" : "hsl(var(--muted-foreground))" }}
                        />
                      </button>
                    ))}
                  </div>

                  <textarea
                    value={reviewComment}
                    onChange={(event) => setReviewComment(event.target.value)}
                    maxLength={1000}
                    placeholder={t("Review placeholder")}
                    className="w-full min-h-24 px-4 py-3 rounded-2xl text-sm outline-none resize-none"
                    style={{ background: "hsl(var(--muted))", border: "1px solid hsl(var(--border))", color: "hsl(var(--foreground))" }}
                  />

                  <button
                    type="button"
                    onClick={submitReview}
                    disabled={isSubmittingReview}
                    className="w-full py-3 rounded-2xl font-semibold text-sm transition-all disabled:opacity-60"
                    style={{ background: "linear-gradient(135deg, #f59e0b, #d97706)", color: "#fff" }}
                  >
                    {isSubmittingReview ? t("Processing...") : t("Submit Review")}
                  </button>
                </>
              )}
            </div>
          )}

          {/* Auto-refresh indicator */}
          <div className="flex items-center justify-center gap-2 text-xs" style={{ color: "rgba(255,255,255,.25)" }}>
            <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: "#34d399" }} />
            {t("Live updates")}
          </div>

          {/* Back to menu */}
          <button
            onClick={() => navigate(`/menu/${tableId}`)}
            className="w-full py-4 rounded-2xl font-semibold text-sm transition-all hover:scale-[1.01] active:scale-[.99]"
            style={{
              background: "rgba(245,158,11,.08)",
              border: "1px solid rgba(245,158,11,.2)",
              color: "#f59e0b",
            }}>
            {t("Place New Order")}
          </button>
        </div>
      </div>
    </CustomerLayout>
  );
}
