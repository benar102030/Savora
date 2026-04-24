import { useEffect, useRef, useState, useMemo } from "react";
import { useListOrders, useUpdateOrderStatus, OrderStatus, getListOrdersQueryKey, type UpdateOrderStatusBodyStatus } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useQueryClient } from "@tanstack/react-query";
import { formatIQD } from "@/lib/format";
import { formatDistanceToNow } from "date-fns";
import { ChefHat, CheckCircle2, Clock, XCircle, UtensilsCrossed, Globe } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLanguage, type Language } from "@/hooks/use-language";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function KitchenPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { t, language, setLanguage, isRtl } = useLanguage();
  const playBeepRef = useRef<(() => void) | null>(null);
  const [previousOrderIds, setPreviousOrderIds] = useState<Set<number>>(new Set());

  const columns = [
    { status: OrderStatus.new, label: t("New"), color: "bg-blue-100 text-blue-800 border-blue-200" },
    { status: OrderStatus.preparing, label: t("Preparing"), color: "bg-amber-100 text-amber-800 border-amber-200" },
    { status: OrderStatus.ready, label: t("Ready"), color: "bg-green-100 text-green-800 border-green-200" },
  ];

  const { data: orders, isLoading } = useListOrders(undefined, { query: { queryKey: getListOrdersQueryKey() }});
  const updateStatus = useUpdateOrderStatus();

  useEffect(() => {
    const interval = setInterval(() => {
      queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() });
    }, 10000);
    return () => clearInterval(interval);
  }, [queryClient]);

  useEffect(() => {
    let oscillator: OscillatorNode | null = null;
    let audioContext: AudioContext | null = null;
    try {
      const AudioCtx = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      audioContext = new AudioCtx();
      oscillator = audioContext.createOscillator();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(880, audioContext.currentTime);
      const gainNode = audioContext.createGain();
      gainNode.gain.setValueAtTime(0, audioContext.currentTime);
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      oscillator.start();
      playBeepRef.current = () => {
        if (!audioContext) return;
        gainNode.gain.cancelScheduledValues(audioContext.currentTime);
        gainNode.gain.setValueAtTime(1, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.5);
      };
    } catch (e) {
      console.error("Audio context error", e);
    }
    return () => {
      oscillator?.stop();
      audioContext?.close();
    };
  }, []);

  useEffect(() => {
    if (!orders) return;
    const newOrders = orders.filter(o => o.status === OrderStatus.new);
    const currentNewIds = new Set(newOrders.map(o => o.id));
    setPreviousOrderIds(prev => {
      if (prev.size > 0) {
        const hasNew = [...currentNewIds].some(id => !prev.has(id));
        if (hasNew && playBeepRef.current) {
          playBeepRef.current();
          toast({ title: t("New Order!"), description: t("A new order has arrived in the kitchen.") });
        }
      }
      return currentNewIds;
    });
  }, [orders, toast, t]);

  const handleUpdateStatus = (id: number, status: UpdateOrderStatusBodyStatus) => {
    updateStatus.mutate({ id, data: { status } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() });
      }
    });
  };

  const activeOrders = useMemo(() => {
    return orders?.filter(o => o.status !== OrderStatus.delivered && o.status !== OrderStatus.cancelled) || [];
  }, [orders]);

  const getItemName = (item: { menuItem?: { nameEn: string; nameKu?: string | null; nameAr?: string | null } | null }) => {
    if (!item.menuItem) return "";
    if (language === "ku") return item.menuItem.nameKu || item.menuItem.nameEn;
    if (language === "ar") return item.menuItem.nameAr || item.menuItem.nameEn;
    return item.menuItem.nameEn;
  };

  return (
    <div className="min-h-screen bg-muted/20 p-4 md:p-6 flex flex-col" dir={isRtl ? "rtl" : "ltr"}>
      <header className="flex items-center justify-between mb-6 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <ChefHat className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">{t("Kitchen Panel")}</h1>
            <p className="text-sm text-muted-foreground">{t("Active Orders")}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-muted-foreground" />
          <Select value={language} onValueChange={(v) => setLanguage(v as Language)}>
            <SelectTrigger className="h-8 w-[110px] text-xs border-muted">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="en">English</SelectItem>
              <SelectItem value="ar">العربية</SelectItem>
              <SelectItem value="ku">کوردی</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </header>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 flex-1">
          {[1,2,3].map(i => <Skeleton key={i} className="h-[500px] w-full rounded-xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 flex-1 overflow-hidden">
          {columns.map(col => {
            const columnOrders = activeOrders.filter(o => o.status === col.status);
            return (
              <div key={col.status} className="flex flex-col h-full bg-muted/30 rounded-xl border border-border/50 overflow-hidden">
                <div className={`p-3 font-medium border-b flex items-center justify-between ${col.color}`}>
                  <span className="uppercase tracking-wider text-xs font-bold">{col.label}</span>
                  <Badge variant="secondary" className="bg-white/50">{columnOrders.length}</Badge>
                </div>
                <div className="flex-1 overflow-y-auto p-3 space-y-3">
                  {columnOrders.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-50 pb-8">
                      <UtensilsCrossed className="h-8 w-8 mb-2" />
                      <p className="text-sm">{t("No orders in this column")}</p>
                    </div>
                  ) : (
                    columnOrders.map(order => (
                      <Card key={order.id} className="shadow-sm border-muted">
                        <CardHeader className="p-4 pb-2 border-b bg-muted/10">
                          <div className="flex justify-between items-start">
                            <div>
                              <div className="text-lg font-bold">{t("Table")} {order.tableNumber}</div>
                              <div className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                                <Clock className="h-3 w-3" />
                                {formatDistanceToNow(new Date(order.createdAt), { addSuffix: true })}
                              </div>
                            </div>
                            <div className="text-right">
                              <Badge variant="outline" className="font-mono">{formatIQD(order.total)}</Badge>
                              {order.customerName && <div className="text-xs mt-1 truncate max-w-[100px]">{order.customerName}</div>}
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="p-4 py-3">
                          <ul className="space-y-2">
                            {order.items.map(item => (
                              <li key={item.id} className="text-sm flex gap-2">
                                <span className="font-bold w-5 shrink-0">{item.quantity}x</span>
                                <div>
                                  <span className="font-medium">{getItemName(item)}</span>
                                  {item.notes && <div className="text-xs text-amber-600 bg-amber-50 p-1 rounded mt-0.5 break-words">{item.notes}</div>}
                                </div>
                              </li>
                            ))}
                          </ul>
                          {order.notes && (
                            <div className="mt-3 text-sm p-2 bg-destructive/10 text-destructive rounded border border-destructive/20 break-words">
                              {order.notes}
                            </div>
                          )}
                        </CardContent>
                        <CardFooter className="p-3 pt-0 gap-2 flex-wrap">
                          {col.status === OrderStatus.new && (
                            <Button size="sm" className="w-full" onClick={() => handleUpdateStatus(order.id, OrderStatus.preparing as UpdateOrderStatusBodyStatus)} data-testid={`btn-start-${order.id}`}>
                              {t("Mark Preparing")}
                            </Button>
                          )}
                          {col.status === OrderStatus.preparing && (
                            <Button size="sm" className="w-full bg-green-600 hover:bg-green-700" onClick={() => handleUpdateStatus(order.id, OrderStatus.ready as UpdateOrderStatusBodyStatus)} data-testid={`btn-ready-${order.id}`}>
                              {t("Mark Ready")}
                            </Button>
                          )}
                          {col.status === OrderStatus.ready && (
                            <Button size="sm" className="w-full" variant="outline" onClick={() => handleUpdateStatus(order.id, OrderStatus.delivered as UpdateOrderStatusBodyStatus)} data-testid={`btn-deliver-${order.id}`}>
                              <CheckCircle2 className="h-4 w-4 me-2" /> {t("Mark Delivered")}
                            </Button>
                          )}
                          {col.status === OrderStatus.new && (
                            <Button size="sm" variant="ghost" className="w-full text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => handleUpdateStatus(order.id, OrderStatus.cancelled as UpdateOrderStatusBodyStatus)} data-testid={`btn-cancel-${order.id}`}>
                              <XCircle className="h-4 w-4 me-2" /> {t("Cancel Order")}
                            </Button>
                          )}
                        </CardFooter>
                      </Card>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
