import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { useParams, useLocation } from "wouter";
import {
  useGetTable, useListCategories, useListMenuItems,
  useCreateOrder, CreateOrderBodyPaymentMethod, type MenuItem
} from "@workspace/api-client-react";
import { useQuery } from "@tanstack/react-query";
import { CustomerLayout } from "@/components/layout/customer-layout";
import { CategoryIcon } from "@/components/category-icon";
import { useLanguage } from "@/hooks/use-language";
import { useCart } from "@/hooks/use-cart";
import { formatIQD } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Search, ShoppingCart, Plus, Minus, Clock,
  Tag, UtensilsCrossed, X, ChevronRight, Sparkles,
  BellRing, Receipt, Star, Flame, Banknote, CreditCard, Landmark, Smartphone, PencilLine, ShoppingBag
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { getPaymentMethodLabel } from "@/lib/payment-methods";

interface PopularItem {
  id: number; categoryId: number; nameKu: string; nameAr: string; nameEn: string;
  descriptionKu?: string; descriptionAr?: string; descriptionEn?: string;
  price: string; imageUrl?: string; preparationTime?: number;
  isAvailable: boolean; isFeatured: boolean; sortOrder: number; orderCount: number;
}

const COOLDOWN_MS = 120_000;

interface CheckoutData {
  customerName: string;
  customerPhone: string;
  notes: string;
  orderType: "dine_in" | "takeaway";
  paymentMethod: CreateOrderBodyPaymentMethod;
}

type EditableOrderStatus = "pending_approval" | "new" | "preparing" | "ready" | "delivered" | "cancelled";

interface EditableOrder {
  id: number;
  tableId: number;
  status: EditableOrderStatus;
  customerPhone?: string | null;
  customerName?: string | null;
  notes?: string | null;
  orderType?: "dine_in" | "takeaway" | null;
  paymentMethod: CreateOrderBodyPaymentMethod;
  discountCode?: string | null;
  discountAmount?: string | number | null;
  items: Array<{
    id: number;
    menuItemId: number;
    quantity: number;
    notes?: string | null;
    menuItem?: MenuItem | null;
  }>;
}

const EDITABLE_CUSTOMER_STATUSES: EditableOrderStatus[] = ["pending_approval", "new"];

export default function CustomerMenuPage() {
  const { tableId } = useParams();
  const [location, navigate] = useLocation();
  const tId = parseInt(tableId || "1");
  const { toast } = useToast();
  const { t, getLocalName, getLocalDescription, isRtl } = useLanguage();
  const {
    items, addItem, updateQuantity, subtotal, total,
    discountAmount, setDiscountAmount, setDiscountCode,
    discountCode, clearCart, replaceCart,
  } = useCart();

  const { data: table, isLoading: isTableLoading } = useGetTable(tId);
  const { data: categories, isLoading: isCategoriesLoading } = useListCategories();
  const { data: menuItems, isLoading: isMenuLoading } = useListMenuItems({ available: true });
  const { data: popularItems } = useQuery<PopularItem[]>({
    queryKey: ["menu-items-popular"],
    queryFn: async () => {
      const res = await fetch("/api/menu-items/popular");
      if (!res.ok) return [];
      return res.json();
    },
    staleTime: 5 * 60 * 1000,
  });
  const createOrder = useCreateOrder();

  const [activeCategory, setActiveCategory] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [discountInput, setDiscountInput] = useState("");
  const [cooldowns, setCooldowns] = useState<Record<string, number>>({});
  const [cooldownTick, setCooldownTick] = useState(0);
  const [editingOrder, setEditingOrder] = useState<EditableOrder | null>(null);
  const [isLoadingEditOrder, setIsLoadingEditOrder] = useState(false);
  const [isUpdatingOrder, setIsUpdatingOrder] = useState(false);
  const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const editOrderId = useMemo(() => {
    const queryString = location.includes("?")
      ? location.split("?")[1]
      : window.location.search.replace(/^\?/, "");
    const value = new URLSearchParams(queryString).get("editOrder");
    const parsed = value ? Number(value) : NaN;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }, [location]);

  useEffect(() => {
    cooldownRef.current = setInterval(() => setCooldownTick(v => v + 1), 1000);
    return () => { if (cooldownRef.current) clearInterval(cooldownRef.current); };
  }, []);

  const getCooldownRemaining = useCallback((type: string) => {
    const sentAt = cooldowns[type];
    if (!sentAt) return 0;
    const remaining = Math.ceil((sentAt + COOLDOWN_MS - Date.now()) / 1000);
    return remaining > 0 ? remaining : 0;
  }, [cooldowns, cooldownTick]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSendRequest = useCallback(async (type: "call_waiter" | "request_bill") => {
    if (getCooldownRemaining(type) > 0) return;
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tableId: tId, type }),
      });
      if (res.status === 429) {
        const body = await res.json().catch(() => ({})) as { retryAfterSeconds?: number };
        const secs = body.retryAfterSeconds ?? 120;
        const mins = Math.ceil(secs / 60);
        setCooldowns(prev => ({ ...prev, [type]: Date.now() - (120000 - secs * 1000) }));
        toast({
          variant: "destructive",
          title: t("Already sent"),
          description: `${t("Please wait")} ${mins} ${t("min")}`,
          duration: 4000,
        });
        return;
      }
      if (!res.ok) throw new Error("failed");
      setCooldowns(prev => ({ ...prev, [type]: Date.now() }));
      toast({
        title: t("Request sent!"),
        description: t("Staff will be with you shortly"),
        duration: 4000,
      });
    } catch {
      toast({ variant: "destructive", title: t("Request failed"), description: t("Please try again") });
    }
  }, [tId, getCooldownRemaining, toast, t]);
  const [discountError, setDiscountError] = useState("");
  const [isValidatingDiscount, setIsValidatingDiscount] = useState(false);
  const [customizeItem, setCustomizeItem] = useState<MenuItem | null>(null);
  const [customizeQty, setCustomizeQty] = useState(1);
  const [selectedModifiers, setSelectedModifiers] = useState<string[]>([]);
  const [customNote, setCustomNote] = useState("");
  const [checkoutData, setCheckoutData] = useState<CheckoutData>({
    customerName: "",
    customerPhone: "",
    notes: "",
    orderType: "dine_in",
    paymentMethod: CreateOrderBodyPaymentMethod.cash,
  });

  const isEditingOrder = Boolean(
    editOrderId &&
    editingOrder &&
    EDITABLE_CUSTOMER_STATUSES.includes(editingOrder.status)
  );
  const isSubmittingOrder = createOrder.isPending || isUpdatingOrder;

  useEffect(() => {
    if (!editOrderId) {
      setEditingOrder(null);
      return;
    }

    let cancelled = false;
    const loadEditableOrder = async () => {
      setIsLoadingEditOrder(true);
      try {
        const res = await fetch(`/api/orders/${editOrderId}`);
        if (!res.ok) throw new Error("failed");
        const data: EditableOrder = await res.json();
        if (cancelled) return;

        if (data.tableId !== tId) {
          throw new Error("wrong_table");
        }

        if (!EDITABLE_CUSTOMER_STATUSES.includes(data.status)) {
          toast({
            variant: "destructive",
            title: t("Unable to edit order"),
            description: t("Order can no longer be edited"),
          });
          navigate(`/menu/${tableId}/track/${data.id}`);
          return;
        }

        replaceCart(
          data.items
            .filter((item): item is typeof item & { menuItem: MenuItem } => Boolean(item.menuItem))
            .map((item) => ({
              menuItem: item.menuItem,
              quantity: item.quantity,
              notes: item.notes ?? undefined,
            }))
        );
        setCheckoutData({
          customerName: data.customerName ?? "",
          customerPhone: data.customerPhone ?? "",
          notes: data.notes ?? "",
          orderType: data.orderType ?? "dine_in",
          paymentMethod: data.paymentMethod,
        });

        const explicitDiscount = data.discountCode && !data.discountCode.startsWith("AUTO:")
          ? data.discountCode
          : "";
        setDiscountAmount(Number(data.discountAmount ?? 0));
        setDiscountCode(explicitDiscount || undefined);
        setDiscountInput(explicitDiscount);
        setEditingOrder(data);
        setCartOpen(true);
      } catch {
        if (!cancelled) {
          toast({
            variant: "destructive",
            title: t("Unable to edit order"),
            description: t("Please try again"),
          });
          navigate(`/menu/${tableId}`);
        }
      } finally {
        if (!cancelled) setIsLoadingEditOrder(false);
      }
    };

    loadEditableOrder();
    return () => { cancelled = true; };
  }, [editOrderId, tableId, tId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (categories?.length && !activeCategory) setActiveCategory(categories[0].id);
  }, [categories, activeCategory]);

  const filteredItems = useMemo(() => {
    if (!menuItems) return [];
    let list = menuItems;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      list = list.filter(i =>
        i.nameEn.toLowerCase().includes(q) ||
        i.nameKu.toLowerCase().includes(q) ||
        i.nameAr.toLowerCase().includes(q)
      );
    } else if (activeCategory) {
      list = list.filter(i => i.categoryId === activeCategory);
    }
    return list;
  }, [menuItems, activeCategory, searchQuery]);

  const featuredItems = useMemo(() => menuItems?.filter(i => (i as typeof i & { isFeatured?: boolean }).isFeatured) ?? [], [menuItems]);

  const cartCount = items.reduce((s, i) => s + i.quantity, 0);

  const getModifierOptions = useCallback((item: { modifierOptions?: string }) => {
    try {
      const parsed = JSON.parse(item.modifierOptions || "[]");
      return Array.isArray(parsed)
        ? parsed.filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0)
        : [];
    } catch {
      return [];
    }
  }, []);

  const openCustomization = useCallback((item: NonNullable<typeof menuItems>[number]) => {
    setCustomizeItem(item);
    setCustomizeQty(1);
    setSelectedModifiers([]);
    setCustomNote("");
  }, []);

  const addMenuItemToCart = useCallback((item: NonNullable<typeof menuItems>[number]) => {
    const modifierOptions = getModifierOptions(item);
    if (modifierOptions.length > 0) {
      openCustomization(item);
      return;
    }
    addItem(item);
    toast({ title: t("Added to cart"), description: getLocalName(item), duration: 2000 });
  }, [addItem, getLocalName, getModifierOptions, openCustomization, t, toast]);

  const applyCustomization = useCallback(() => {
    if (!customizeItem) return;
    const details: string[] = [];
    if (selectedModifiers.length > 0) details.push(`Options: ${selectedModifiers.join(", ")}`);
    if (customNote.trim()) details.push(`Note: ${customNote.trim()}`);
    addItem(customizeItem, customizeQty, details.join(" | ") || undefined);
    toast({ title: t("Added to cart"), description: getLocalName(customizeItem), duration: 2000 });
    setCustomizeItem(null);
    setCustomizeQty(1);
    setSelectedModifiers([]);
    setCustomNote("");
  }, [addItem, customNote, customizeItem, customizeQty, getLocalName, selectedModifiers, t, toast]);

  const handleApplyDiscount = async () => {
    if (!discountInput) return;
    setIsValidatingDiscount(true);
    try {
      const res = await fetch(`/api/discounts/validate/${encodeURIComponent(discountInput.toUpperCase())}`);
      if (!res.ok) {
        const err = await res.json();
        setDiscountError(err.error || t("Invalid discount code"));
        setDiscountAmount(0);
        setDiscountCode(undefined);
      } else {
        const data = await res.json();
        const amount = data.type === "percentage" ? Math.round(subtotal * data.value / 100) : data.value;
        setDiscountAmount(amount);
        setDiscountCode(discountInput.toUpperCase());
        setDiscountError("");
        toast({ title: t("Discount applied!"), description: `${t("Saved")} ${formatIQD(amount)}` });
      }
    } catch {
      setDiscountError(t("Failed to validate code"));
    } finally {
      setIsValidatingDiscount(false);
    }
  };

  const handleSubmitOrder = async () => {
    if (items.length === 0) return;
    const payload = {
      customerName: checkoutData.customerName || undefined,
      customerPhone: checkoutData.customerPhone || undefined,
      notes: checkoutData.notes || undefined,
      orderType: checkoutData.orderType,
      paymentMethod: checkoutData.paymentMethod,
      discountCode,
      items: items.map(i => ({ menuItemId: i.menuItem.id, quantity: i.quantity, notes: i.notes }))
    };

    if (isEditingOrder && editOrderId) {
      setIsUpdatingOrder(true);
      try {
        const res = await fetch(`/api/orders/${editOrderId}/items`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          if (res.status === 409) {
            toast({
              variant: "destructive",
              title: t("Unable to edit order"),
              description: t("Order can no longer be edited"),
            });
            navigate(`/menu/${tableId}/track/${editOrderId}`);
            return;
          }
          throw new Error(data.error || "failed");
        }

        clearCart();
        setCartOpen(false);
        toast({ title: t("Order updated"), description: t("Your order was updated") });
        navigate(`/menu/${tableId}/track/${editOrderId}`);
      } catch {
        toast({ variant: "destructive", title: t("Order failed"), description: t("Please try again") });
      } finally {
        setIsUpdatingOrder(false);
      }
      return;
    }

    createOrder.mutate({
      data: {
        tableId: tId,
        ...payload,
      }
    }, {
      onSuccess: (data) => {
        const order = data as { id: number; estimatedTime?: number };
        clearCart();
        setCartOpen(false);
        navigate(`/menu/${tableId}/track/${order.id}`);
      },
      onError: (error) => {
        console.error("Order submission failed", error);
        toast({ variant: "destructive", title: t("Order failed"), description: t("Please try again") });
      }
    });
  };

  if (isTableLoading || !table) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: "#06090f" }}>
      <div className="flex flex-col items-center gap-4">
        <div className="w-16 h-16 rounded-2xl animate-pulse"
          style={{ background: "linear-gradient(135deg, #f59e0b, #d97706)" }} />
        <div className="w-32 h-2 rounded-full animate-pulse" style={{ background: "rgba(255,255,255,.1)" }} />
      </div>
    </div>
  );

  if (!table.isActive) return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-6 text-center p-6"
      style={{ background: "linear-gradient(160deg, #06090f 0%, #0a0f1e 100%)" }}>
      <div className="w-20 h-20 rounded-3xl flex items-center justify-center"
        style={{ background: "rgba(255,255,255,.05)", border: "1px solid rgba(255,255,255,.1)" }}>
        <UtensilsCrossed className="w-10 h-10 text-white opacity-30" />
      </div>
      <div>
        <h1 className="text-2xl font-bold text-white mb-2">{t("Table Unavailable")}</h1>
        <p style={{ color: "rgba(255,255,255,.4)" }}>{t("Please contact staff")}</p>
      </div>
    </div>
  );

  return (
    <CustomerLayout>
      <div dir={isRtl ? "rtl" : "ltr"} className="min-h-screen" style={{ background: "hsl(var(--background))" }}>

        {/* Sticky top bar */}
        <div className="sticky top-0 z-40 px-4 pt-4 pb-3"
          style={{ background: "hsl(var(--background) / 0.97)", backdropFilter: "blur(16px)", borderBottom: "1px solid hsl(var(--border))" }}>

          {/* Table info */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl flex items-center justify-center"
                style={{ background: "rgba(245,158,11,.15)", border: "1px solid rgba(245,158,11,.25)" }}>
                <UtensilsCrossed className="w-4 h-4" style={{ color: "#f59e0b" }} />
              </div>
              <div>
                <div className="text-xs font-bold" style={{ color: "hsl(var(--foreground))" }}>
                  {t("Table")} {table.tableNumber}{table.name && ` · ${table.name}`}
                </div>
                <div className="text-[10px] flex items-center gap-1" style={{ color: "hsl(var(--muted-foreground))" }}>
                  <Sparkles className="w-2.5 h-2.5" style={{ color: "#f59e0b" }} />
                  Savora
                </div>
              </div>
            </div>

            {/* Cart button (top) */}
            {cartCount > 0 && (
              <button onClick={() => setCartOpen(true)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl font-semibold text-sm transition-all duration-200"
                style={{ background: "rgba(245,158,11,.15)", border: "1px solid rgba(245,158,11,.3)", color: "#f59e0b" }}>
                <ShoppingCart className="w-4 h-4" />
                <span>{cartCount}</span>
              </button>
            )}
          </div>

          {editOrderId && (
            <div className="mb-3 flex items-center gap-2 rounded-2xl px-3 py-2 text-xs font-semibold"
              style={{ background: "rgba(96,165,250,.12)", border: "1px solid rgba(96,165,250,.25)", color: "#93c5fd" }}>
              <PencilLine className="h-3.5 w-3.5 shrink-0" />
              <span>
                {isLoadingEditOrder ? t("Loading order") : t("Editing Order")}
              </span>
            </div>
          )}

          {/* Search */}
          <div className="relative">
            <Search className={`absolute ${isRtl ? "right-3" : "left-3"} top-1/2 -translate-y-1/2 w-4 h-4`}
              style={{ color: "hsl(var(--muted-foreground))" }} />
            <input
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder={t("Search menu...")}
              className="w-full rounded-2xl py-2.5 text-sm outline-none transition-all duration-200"
              style={{
                paddingInlineStart: "2.5rem",
                paddingInlineEnd: "1rem",
                background: "hsl(var(--muted))",
                border: "1px solid hsl(var(--border))",
                color: "hsl(var(--foreground))",
              }}
              onFocus={e => { e.currentTarget.style.borderColor = "rgba(245,158,11,.4)"; e.currentTarget.style.boxShadow = "0 0 0 3px rgba(245,158,11,.1)"; }}
              onBlur={e => { e.currentTarget.style.borderColor = "hsl(var(--border))"; e.currentTarget.style.boxShadow = "none"; }}
            />
          </div>
        </div>

        {/* Chef's Picks horizontal scroll */}
        {!searchQuery && featuredItems.length > 0 && (
          <div className="pt-4 pb-0">
            <div className="px-4 flex items-center gap-2 mb-3">
              <Star className="w-4 h-4" style={{ color: "#f59e0b" }} fill="#f59e0b" />
              <span className="text-sm font-bold" style={{ color: "hsl(var(--foreground))" }}>{t("Chef's Picks")}</span>
            </div>
            <div className="flex gap-3 overflow-x-auto px-4 pb-1 no-scrollbar">
              {featuredItems.map(item => {
                const inCart = items.find(ci => ci.menuItem.id === item.id);
                return (
                  <div key={item.id}
                    className="shrink-0 w-44 rounded-2xl overflow-hidden transition-all duration-300"
                    style={{
                      background: "hsl(var(--card))",
                      border: inCart ? "1.5px solid #f59e0b80" : "1px solid hsl(var(--border))",
                      boxShadow: inCart ? "0 0 0 2px #f59e0b20" : undefined,
                    }}>
                    {item.imageUrl ? (
                      <div className="relative h-28 overflow-hidden">
                        <img src={item.imageUrl} alt={getLocalName(item)} className="w-full h-full object-cover" />
                        <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,.55) 0%, transparent 60%)" }} />
                        <div className="absolute top-2 start-2">
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full"
                            style={{ background: "rgba(245,158,11,.9)", color: "#fff" }}>⭐ Chef</span>
                        </div>
                        <div className="absolute bottom-2 start-2 end-2 text-white text-xs font-bold truncate drop-shadow">{getLocalName(item)}</div>
                      </div>
                    ) : (
                      <div className="h-14 flex items-center px-3" style={{ background: "linear-gradient(135deg, hsl(var(--muted)), hsl(var(--accent)))" }}>
                        <span className="text-xl">🍽️</span>
                        <span className="ms-2 text-xs font-bold truncate" style={{ color: "hsl(var(--foreground))" }}>{getLocalName(item)}</span>
                      </div>
                    )}
                    <div className="px-3 py-2">
                      {item.imageUrl && <div className="text-xs font-semibold truncate mb-1" style={{ color: "hsl(var(--foreground))" }}>{getLocalName(item)}</div>}
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold" style={{ color: "#f59e0b" }}>{formatIQD(Number(item.price))}</span>
                        {inCart ? (
                          <div className="flex items-center gap-1 rounded-xl overflow-hidden" style={{ background: "rgba(245,158,11,.1)", border: "1px solid rgba(245,158,11,.3)" }}>
                            <button onClick={() => updateQuantity(item.id, inCart.quantity - 1)} className="p-1" style={{ color: "#f59e0b" }}><Minus className="w-3 h-3" /></button>
                            <span className="text-xs font-bold min-w-[1rem] text-center" style={{ color: "#f59e0b" }}>{inCart.quantity}</span>
                            <button onClick={() => updateQuantity(item.id, inCart.quantity + 1)} className="p-1" style={{ color: "#f59e0b" }}><Plus className="w-3 h-3" /></button>
                          </div>
                        ) : (
                          <button
                            onClick={() => addMenuItemToCart(item)}
                            className="flex items-center gap-1 px-2 py-1 rounded-xl text-xs font-semibold transition-all hover:scale-105 active:scale-95"
                            style={{ background: "linear-gradient(135deg, #f59e0b, #d97706)", color: "#fff" }}>
                            <Plus className="w-3 h-3" />{t("Add")}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Most Popular horizontal scroll */}
        {!searchQuery && popularItems && popularItems.length > 0 && (
          <div className="pt-4 pb-0">
            <div className="px-4 flex items-center gap-2 mb-3">
              <Flame className="w-4 h-4" style={{ color: "#ef4444" }} />
              <span className="text-sm font-bold" style={{ color: "hsl(var(--foreground))" }}>{t("Most Popular")}</span>
            </div>
            <div className="flex gap-3 overflow-x-auto px-4 pb-1 no-scrollbar">
              {popularItems.map(item => {
                const inCart = items.find(ci => ci.menuItem.id === item.id);
                return (
                  <div key={item.id}
                    className="shrink-0 w-44 rounded-2xl overflow-hidden transition-all duration-300"
                    style={{
                      background: "hsl(var(--card))",
                      border: inCart ? "1.5px solid #ef444480" : "1px solid hsl(var(--border))",
                      boxShadow: inCart ? "0 0 0 2px #ef444420" : undefined,
                    }}>
                    {item.imageUrl ? (
                      <div className="relative h-28 overflow-hidden">
                        <img src={item.imageUrl} alt={getLocalName(item)} className="w-full h-full object-cover" />
                        <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,.55) 0%, transparent 60%)" }} />
                        <div className="absolute top-2 start-2">
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full"
                            style={{ background: "rgba(239,68,68,.9)", color: "#fff" }}>🔥 Hot</span>
                        </div>
                        <div className="absolute bottom-2 start-2 end-2 text-white text-xs font-bold truncate drop-shadow">{getLocalName(item)}</div>
                      </div>
                    ) : (
                      <div className="h-14 flex items-center px-3" style={{ background: "linear-gradient(135deg, hsl(var(--muted)), hsl(var(--accent)))" }}>
                        <span className="text-xl">🔥</span>
                        <span className="ms-2 text-xs font-bold truncate" style={{ color: "hsl(var(--foreground))" }}>{getLocalName(item)}</span>
                      </div>
                    )}
                    <div className="px-3 py-2">
                      {item.imageUrl && <div className="text-xs font-semibold truncate mb-1" style={{ color: "hsl(var(--foreground))" }}>{getLocalName(item)}</div>}
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold" style={{ color: "#ef4444" }}>{formatIQD(Number(item.price))}</span>
                        {inCart ? (
                          <div className="flex items-center gap-1 rounded-xl overflow-hidden" style={{ background: "rgba(239,68,68,.1)", border: "1px solid rgba(239,68,68,.3)" }}>
                            <button onClick={() => updateQuantity(item.id, inCart.quantity - 1)} className="p-1" style={{ color: "#ef4444" }}><Minus className="w-3 h-3" /></button>
                            <span className="text-xs font-bold min-w-[1rem] text-center" style={{ color: "#ef4444" }}>{inCart.quantity}</span>
                            <button onClick={() => updateQuantity(item.id, inCart.quantity + 1)} className="p-1" style={{ color: "#ef4444" }}><Plus className="w-3 h-3" /></button>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              const menuItem = menuItems?.find(m => m.id === item.id);
                              if (menuItem) addMenuItemToCart(menuItem);
                            }}
                            className="flex items-center gap-1 px-2 py-1 rounded-xl text-xs font-semibold transition-all hover:scale-105 active:scale-95"
                            style={{ background: "linear-gradient(135deg, #ef4444, #dc2626)", color: "#fff" }}>
                            <Plus className="w-3 h-3" />{t("Add")}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Category pills */}
        {!searchQuery && (
          <div className="flex gap-2 overflow-x-auto px-4 py-3 pb-0 no-scrollbar">
            {isCategoriesLoading ? (
              [1,2,3,4].map(i => <Skeleton key={i} className="h-9 w-24 shrink-0 rounded-full" />)
            ) : categories?.map(cat => {
              const isActive = activeCategory === cat.id;
              return (
                <button key={cat.id} onClick={() => setActiveCategory(cat.id)}
                  className="shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 whitespace-nowrap"
                  style={isActive ? {
                    background: "linear-gradient(135deg, #f59e0b, #d97706)",
                    color: "#fff",
                    boxShadow: "0 4px 14px rgba(245,158,11,.35)",
                    transform: "scale(1.03)",
                  } : {
                    background: "hsl(var(--muted))",
                    border: "1px solid hsl(var(--border))",
                    color: "hsl(var(--muted-foreground))",
                  }}>
                  <CategoryIcon icon={cat.icon} className="h-4 w-4" />
                  {getLocalName(cat)}
                </button>
              );
            })}
          </div>
        )}

        {/* Menu grid */}
        <div className="p-4 pb-32">
          {isMenuLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1,2,3,4].map(i => (
                <div key={i} className="rounded-2xl overflow-hidden" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }}>
                  <Skeleton className="h-44 w-full" />
                  <div className="p-4 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
              <UtensilsCrossed className="w-12 h-12 opacity-20" style={{ color: "hsl(var(--muted-foreground))" }} />
              <p style={{ color: "hsl(var(--muted-foreground))" }}>{t("No items found")}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredItems.map(item => {
                const inCart = items.find(i => i.menuItem.id === item.id);
                return (
                  <div key={item.id}
                    className="rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5 group"
                    style={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      boxShadow: inCart ? "0 0 0 2px #f59e0b40, 0 4px 20px rgba(245,158,11,.1)" : undefined,
                    }}>

                    {/* Image */}
                    {item.imageUrl ? (
                      <div className="relative h-44 overflow-hidden">
                        <img src={item.imageUrl} alt={getLocalName(item)}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                        <div className="absolute inset-0"
                          style={{ background: "linear-gradient(to top, rgba(0,0,0,.5) 0%, transparent 60%)" }} />
                        <div className="absolute bottom-3 start-3 font-bold text-lg text-white drop-shadow">
                          {getLocalName(item)}
                        </div>
                        <div className="absolute bottom-3 end-3 font-bold text-sm px-2 py-1 rounded-xl"
                          style={{ background: "rgba(245,158,11,.9)", color: "#fff", backdropFilter: "blur(8px)" }}>
                          {formatIQD(Number(item.price))}
                        </div>
                      </div>
                    ) : (
                      <div className="h-16 flex items-center px-4"
                        style={{ background: "linear-gradient(135deg, hsl(var(--muted)) 0%, hsl(var(--accent)) 100%)" }}>
                        <span className="text-3xl">🍽️</span>
                      </div>
                    )}

                    {/* Content */}
                    <div className="p-4">
                      {!item.imageUrl && (
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="font-bold text-base" style={{ color: "hsl(var(--foreground))" }}>{getLocalName(item)}</h3>
                          <span className="font-bold text-sm shrink-0 ms-2" style={{ color: "#f59e0b" }}>{formatIQD(Number(item.price))}</span>
                        </div>
                      )}
                      {getLocalDescription(item) && (
                        <p className="text-sm line-clamp-2 mb-3" style={{ color: "hsl(var(--muted-foreground))" }}>
                          {getLocalDescription(item)}
                        </p>
                      )}

                      <div className="flex items-center justify-between mt-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1 text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                            <Clock className="w-3.5 h-3.5" />
                            {item.preparationTime} {t("min")}
                          </div>
                          {((item as typeof item & { trackStock?: boolean }).trackStock ?? false) && (
                            <div
                              className="text-[11px] font-medium"
                              style={{
                                color:
                                  ((item as typeof item & { stockCount?: number }).stockCount ?? 0) <=
                                  ((item as typeof item & { lowStockThreshold?: number }).lowStockThreshold ?? 5)
                                    ? "#f59e0b"
                                    : "hsl(var(--muted-foreground))",
                              }}
                            >
                              Stock: {(item as typeof item & { stockCount?: number }).stockCount ?? 0}
                            </div>
                          )}
                        </div>

                        {inCart ? (
                          <div className="flex items-center gap-2 rounded-2xl overflow-hidden"
                            style={{ background: "rgba(245,158,11,.1)", border: "1px solid rgba(245,158,11,.3)" }}>
                            <button onClick={() => updateQuantity(item.id, inCart.quantity - 1)}
                              className="p-2 transition-colors hover:bg-amber-500/20" style={{ color: "#f59e0b" }}>
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="font-bold text-sm min-w-[1.5rem] text-center" style={{ color: "#f59e0b" }}>
                              {inCart.quantity}
                            </span>
                            <button onClick={() => updateQuantity(item.id, inCart.quantity + 1)}
                              className="p-2 transition-colors hover:bg-amber-500/20" style={{ color: "#f59e0b" }}>
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => addMenuItemToCart(item)}
                            className="flex items-center gap-1.5 px-4 py-2 rounded-2xl text-sm font-semibold transition-all duration-200 hover:shadow-lg hover:scale-105 active:scale-95"
                            style={{
                              background: "linear-gradient(135deg, #f59e0b, #d97706)",
                              color: "#fff",
                              boxShadow: "0 4px 12px rgba(245,158,11,.3)",
                            }}>
                            <Plus className="w-3.5 h-3.5" />
                            {t("Add")}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Waiter / Bill request buttons */}
        <div className={`fixed ${cartCount > 0 ? "bottom-20" : "bottom-4"} left-0 right-0 z-50 px-4 transition-all duration-300`}
          dir={isRtl ? "rtl" : "ltr"}>
          <div className="max-w-lg mx-auto flex gap-3">
            {(["call_waiter", "request_bill"] as const).map(type => {
              const remaining = getCooldownRemaining(type);
              const isOnCooldown = remaining > 0;
              const isBill = type === "request_bill";
              return (
                <button
                  key={type}
                  onClick={() => handleSendRequest(type)}
                  disabled={isOnCooldown}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl font-semibold text-sm transition-all duration-200 hover:scale-[1.02] active:scale-[.97] disabled:opacity-60 disabled:cursor-not-allowed"
                  style={{
                    background: isOnCooldown
                      ? "rgba(255,255,255,.06)"
                      : isBill
                        ? "rgba(129,140,248,.12)"
                        : "rgba(34,197,94,.12)",
                    border: isOnCooldown
                      ? "1px solid rgba(255,255,255,.1)"
                      : isBill
                        ? "1px solid rgba(129,140,248,.3)"
                        : "1px solid rgba(34,197,94,.3)",
                    color: isOnCooldown
                      ? "rgba(255,255,255,.3)"
                      : isBill
                        ? "#818cf8"
                        : "#4ade80",
                    backdropFilter: "blur(12px)",
                    boxShadow: isOnCooldown ? "none" : `0 4px 16px ${isBill ? "rgba(129,140,248,.2)" : "rgba(34,197,94,.2)"}`,
                  }}>
                  {isBill
                    ? <Receipt className="w-4 h-4 shrink-0" />
                    : <BellRing className="w-4 h-4 shrink-0" />}
                  <span className="truncate">
                    {isOnCooldown
                      ? `${t("Please wait")} ${remaining}s`
                      : isBill
                        ? t("Request Bill")
                        : t("Call Waiter")}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Floating cart bar */}
        {cartCount > 0 && (
          <div className="fixed bottom-0 left-0 right-0 z-50 p-4" dir={isRtl ? "rtl" : "ltr"}>
            <button onClick={() => setCartOpen(true)}
              className="w-full max-w-lg mx-auto flex items-center justify-between px-5 py-4 rounded-2xl font-semibold transition-all duration-200 hover:scale-[1.01] active:scale-[.99]"
              style={{
                background: "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
                color: "#fff",
                boxShadow: "0 8px 32px rgba(245,158,11,.45), 0 0 0 1px rgba(245,158,11,.3)",
              }}>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center font-bold text-sm">
                  {cartCount}
                </div>
                <span>{t("View Order")}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-lg">{formatIQD(total)}</span>
                <ChevronRight className="w-5 h-5" />
              </div>
            </button>
          </div>
        )}

        {/* Cart / Checkout drawer */}
        {cartOpen && (
          <div className="fixed inset-0 z-50 flex" dir={isRtl ? "rtl" : "ltr"}>
            {/* Backdrop */}
            <div className="absolute inset-0" style={{ background: "rgba(0,0,0,.6)", backdropFilter: "blur(4px)" }}
              onClick={() => setCartOpen(false)} />

            {/* Drawer */}
            <div className={`absolute inset-y-0 ${isRtl ? "left-0" : "right-0"} w-full sm:max-w-md flex flex-col animate-slide-up`}
              style={{ background: "hsl(var(--background))", borderLeft: isRtl ? undefined : "1px solid hsl(var(--border))", borderRight: isRtl ? "1px solid hsl(var(--border))" : undefined }}>

              {/* Drawer header */}
              <div className="flex items-center justify-between px-5 py-4 shrink-0"
                style={{ borderBottom: "1px solid hsl(var(--border))" }}>
                <div>
                  <h2 className="text-xl font-bold" style={{ color: "hsl(var(--foreground))" }}>
                    {isEditingOrder ? t("Editing Order") : t("Your Order")}
                  </h2>
                  <p className="text-xs mt-0.5" style={{ color: "hsl(var(--muted-foreground))" }}>
                    {isEditingOrder
                      ? t("Add or remove items before the kitchen starts")
                      : checkoutData.orderType === "takeaway"
                        ? t("Takeaway")
                        : table.tableNumber && `${t("Table")} ${table.tableNumber}`}
                  </p>
                </div>
                <button onClick={() => setCartOpen(false)}
                  className="p-2 rounded-xl transition-colors hover:bg-muted" style={{ color: "hsl(var(--muted-foreground))" }}>
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer body */}
              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-6">

                {/* Items */}
                <div className="space-y-3">
                  {items.map(cartItem => (
                    <div key={cartItem.menuItem.id} className="flex items-center gap-3 p-3 rounded-2xl"
                      style={{ background: "hsl(var(--muted))", border: "1px solid hsl(var(--border))" }}>
                      <div className="flex flex-col items-center gap-1 shrink-0">
                        <button onClick={() => updateQuantity(cartItem.menuItem.id, cartItem.quantity + 1)}
                          className="w-7 h-7 rounded-xl flex items-center justify-center transition-all hover:scale-110"
                          style={{ background: "rgba(245,158,11,.15)", color: "#f59e0b" }}>
                          <Plus className="w-3 h-3" />
                        </button>
                        <span className="font-bold text-sm w-7 text-center" style={{ color: "hsl(var(--foreground))" }}>
                          {cartItem.quantity}
                        </span>
                        <button onClick={() => updateQuantity(cartItem.menuItem.id, cartItem.quantity - 1)}
                          className="w-7 h-7 rounded-xl flex items-center justify-center transition-all hover:scale-110"
                          style={{ background: "hsl(var(--muted))", color: "hsl(var(--muted-foreground))" }}>
                          <Minus className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-sm truncate" style={{ color: "hsl(var(--foreground))" }}>
                          {getLocalName(cartItem.menuItem)}
                        </div>
                        {cartItem.notes && (
                          <div className="text-xs mt-1 line-clamp-2" style={{ color: "hsl(var(--muted-foreground))" }}>
                            {cartItem.notes}
                          </div>
                        )}
                      </div>
                      <div className="font-bold text-sm shrink-0" style={{ color: "#f59e0b" }}>
                        {formatIQD(Number(cartItem.menuItem.price) * cartItem.quantity)}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Discount */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: "hsl(var(--muted-foreground))" }}>
                    {t("Discount code")}
                  </label>
                  <div className="flex gap-2">
                    <input
                      value={discountInput}
                      onChange={e => setDiscountInput(e.target.value)}
                      placeholder={t("Discount code")}
                      className="flex-1 px-4 py-2.5 rounded-xl text-sm outline-none transition-all"
                      style={{ background: "hsl(var(--muted))", border: "1px solid hsl(var(--border))", color: "hsl(var(--foreground))" }}
                    />
                    <button onClick={handleApplyDiscount} disabled={isValidatingDiscount}
                      className="px-4 py-2.5 rounded-xl text-sm font-semibold transition-all flex items-center gap-1.5"
                      style={{ background: "rgba(245,158,11,.1)", border: "1px solid rgba(245,158,11,.25)", color: "#f59e0b" }}>
                      <Tag className="w-3.5 h-3.5" /> {t("Apply")}
                    </button>
                  </div>
                  {discountError && <p className="text-xs" style={{ color: "#f87171" }}>{discountError}</p>}
                </div>

                {/* Order type */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: "hsl(var(--muted-foreground))" }}>
                    {t("Order Type")}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { value: "dine_in" as const, label: t("Dine In"), Icon: UtensilsCrossed },
                      { value: "takeaway" as const, label: t("Takeaway"), Icon: ShoppingBag },
                    ].map((option) => {
                      const selected = checkoutData.orderType === option.value;
                      const Icon = option.Icon;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => setCheckoutData({ ...checkoutData, orderType: option.value })}
                          className="flex items-center justify-center gap-2 rounded-2xl px-3 py-3 text-sm font-semibold transition-all"
                          style={selected ? {
                            background: "rgba(245,158,11,.12)",
                            border: "2px solid rgba(245,158,11,.4)",
                            color: "#f59e0b",
                          } : {
                            background: "hsl(var(--muted))",
                            border: "2px solid hsl(var(--border))",
                            color: "hsl(var(--foreground))",
                          }}
                        >
                          <Icon className="h-4 w-4" />
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Customer info */}
                <div className="space-y-3">
                  <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: "hsl(var(--muted-foreground))" }}>
                    {t("Customer Info")}
                  </label>
                  {[
                    { key: "customerName", label: `${t("Name")} (${t("Optional")})`, type: "text", placeholder: "" },
                    { key: "customerPhone", label: `${t("Phone Number")} (${t("Optional")})`, type: "tel", placeholder: "+964" },
                    { key: "notes", label: t("Special Notes"), type: "text", placeholder: t("Notes placeholder") || "e.g., No onions" },
                  ].map(f => (
                    <div key={f.key} className="space-y-1.5">
                      <label className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>{f.label}</label>
                      <input
                        type={f.type}
                        value={checkoutData[f.key as keyof typeof checkoutData]}
                        onChange={e => setCheckoutData({ ...checkoutData, [f.key]: e.target.value })}
                        placeholder={f.placeholder}
                        className="w-full px-4 py-2.5 rounded-xl text-sm outline-none transition-all"
                        style={{ background: "hsl(var(--muted))", border: "1px solid hsl(var(--border))", color: "hsl(var(--foreground))" }}
                      />
                    </div>
                  ))}
                </div>

                {/* Payment method */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: "hsl(var(--muted-foreground))" }}>
                    {t("Payment Method")}
                  </label>
                  <RadioGroup value={checkoutData.paymentMethod}
                    onValueChange={v => setCheckoutData({ ...checkoutData, paymentMethod: v as CreateOrderBodyPaymentMethod })}>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { value: CreateOrderBodyPaymentMethod.cash, Icon: Banknote },
                        { value: CreateOrderBodyPaymentMethod.fib, Icon: Landmark },
                        { value: CreateOrderBodyPaymentMethod.zaincash, Icon: Smartphone },
                        { value: CreateOrderBodyPaymentMethod.asia_hawala, Icon: CreditCard },
                      ].map(opt => {
                        const isSelected = checkoutData.paymentMethod === opt.value;
                        const Icon = opt.Icon;
                        return (
                          <label key={opt.value}
                            className="flex items-center gap-2.5 p-3 rounded-2xl cursor-pointer transition-all duration-200"
                            style={isSelected ? {
                              background: "rgba(245,158,11,.1)",
                              border: "2px solid rgba(245,158,11,.4)",
                            } : {
                              background: "hsl(var(--muted))",
                              border: "2px solid hsl(var(--border))",
                            }}>
                            <RadioGroupItem value={opt.value} className="hidden" />
                            <div className="w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0"
                              style={{ borderColor: isSelected ? "#f59e0b" : "hsl(var(--border))" }}>
                              {isSelected && <div className="w-2 h-2 rounded-full" style={{ background: "#f59e0b" }} />}
                            </div>
                            <Icon className="h-4 w-4 shrink-0" style={{ color: isSelected ? "#f59e0b" : "hsl(var(--muted-foreground))" }} />
                            <span className="text-sm font-medium leading-tight" style={{ color: isSelected ? "#f59e0b" : "hsl(var(--foreground))" }}>
                              {getPaymentMethodLabel(opt.value, t)}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </RadioGroup>
                </div>
              </div>

              {/* Drawer footer */}
              <div className="px-5 py-4 shrink-0 space-y-3" style={{ borderTop: "1px solid hsl(var(--border))" }}>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
                    <span>{t("Subtotal")}</span>
                    <span>{formatIQD(subtotal)}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-sm" style={{ color: "#4ade80" }}>
                      <span>{t("Discount")}</span>
                      <span>−{formatIQD(discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-lg pt-2" style={{ borderTop: "1px solid hsl(var(--border))", color: "hsl(var(--foreground))" }}>
                    <span>{t("Total")}</span>
                    <span style={{ color: "#f59e0b" }}>{formatIQD(total)}</span>
                  </div>
                </div>
                <button
                  onClick={handleSubmitOrder}
                  disabled={isSubmittingOrder || items.length === 0}
                  className="w-full py-4 rounded-2xl font-bold text-base transition-all duration-200 disabled:opacity-50"
                  style={{
                    background: "linear-gradient(135deg, #f59e0b, #d97706)",
                    color: "#fff",
                    boxShadow: "0 8px 24px rgba(245,158,11,.3)",
                  }}>
                  {isSubmittingOrder ? t("Processing...") : isEditingOrder ? t("Update Order") : t("Place Order")}
                </button>
              </div>
            </div>
          </div>
        )}

        <Dialog open={customizeItem !== null} onOpenChange={(open) => { if (!open) setCustomizeItem(null); }}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{customizeItem ? getLocalName(customizeItem) : ""}</DialogTitle>
            </DialogHeader>
            {customizeItem && (
              <div className="space-y-4">
                {getModifierOptions(customizeItem).length > 0 && (
                  <div className="space-y-2">
                    <Label>Options</Label>
                    <div className="grid gap-2">
                      {getModifierOptions(customizeItem).map((option) => {
                        const checked = selectedModifiers.includes(option);
                        return (
                          <button
                            key={option}
                            type="button"
                            onClick={() => setSelectedModifiers((current) => checked ? current.filter((entry) => entry !== option) : [...current, option])}
                            className="px-3 py-2 rounded-xl text-sm text-left transition-all"
                            style={{
                              background: checked ? "rgba(245,158,11,.12)" : "hsl(var(--muted))",
                              border: checked ? "1px solid rgba(245,158,11,.3)" : "1px solid hsl(var(--border))",
                              color: checked ? "#f59e0b" : "hsl(var(--foreground))",
                            }}
                          >
                            {option}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label>{t("Notes")}</Label>
                  <textarea
                    value={customNote}
                    onChange={(e) => setCustomNote(e.target.value)}
                    placeholder={t("Notes placeholder")}
                    className="w-full min-h-24 px-4 py-3 rounded-xl text-sm outline-none"
                    style={{ background: "hsl(var(--muted))", border: "1px solid hsl(var(--border))", color: "hsl(var(--foreground))" }}
                  />
                </div>

                <div className="flex items-center justify-between gap-4">
                  <Label>Quantity</Label>
                  <div className="flex items-center gap-2 rounded-2xl overflow-hidden" style={{ background: "rgba(245,158,11,.1)", border: "1px solid rgba(245,158,11,.3)" }}>
                    <button type="button" onClick={() => setCustomizeQty((value) => Math.max(1, value - 1))} className="p-2" style={{ color: "#f59e0b" }}>
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-bold text-sm min-w-[1.5rem] text-center" style={{ color: "#f59e0b" }}>{customizeQty}</span>
                    <button type="button" onClick={() => setCustomizeQty((value) => value + 1)} className="p-2" style={{ color: "#f59e0b" }}>
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={applyCustomization}
                  className="w-full px-4 py-3 rounded-2xl text-sm font-semibold"
                  style={{ background: "linear-gradient(135deg, #f59e0b, #d97706)", color: "#fff" }}
                >
                  {t("Add")}
                </button>
              </div>
            )}
          </DialogContent>
        </Dialog>

      </div>
    </CustomerLayout>
  );
}
