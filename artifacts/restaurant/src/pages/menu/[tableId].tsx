import { useState, useMemo, useEffect } from "react";
import { useParams } from "wouter";
import { useGetTable, useListCategories, useListMenuItems, useCreateOrder, CreateOrderBodyPaymentMethod } from "@workspace/api-client-react";
import { CustomerLayout } from "@/components/layout/customer-layout";
import { useLanguage } from "@/hooks/use-language";
import { useCart } from "@/hooks/use-cart";
import { formatIQD } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Search, ShoppingBag, Plus, Minus, Clock, CheckCircle2, Tag, UtensilsCrossed } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

export default function CustomerMenuPage() {
  const { tableId } = useParams();
  const tId = parseInt(tableId || "1");
  const { toast } = useToast();
  const { getLocalName, getLocalDescription, isRtl } = useLanguage();
  const { items, addItem, removeItem, updateQuantity, subtotal, total, discountAmount, setDiscountAmount, setDiscountCode, discountCode, clearCart } = useCart();

  const { data: table, isLoading: isTableLoading } = useGetTable(tId);
  const { data: categories, isLoading: isCategoriesLoading } = useListCategories();
  const { data: menuItems, isLoading: isMenuLoading } = useListMenuItems({ available: true });
  const createOrder = useCreateOrder();

  const [activeCategory, setActiveCategory] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isSuccessOpen, setIsSuccessOpen] = useState(false);
  const [successData, setSuccessData] = useState<{ id: number; estimatedTime?: number } | null>(null);
  const [discountInput, setDiscountInput] = useState("");
  const [discountError, setDiscountError] = useState("");
  const [isValidatingDiscount, setIsValidatingDiscount] = useState(false);
  
  const [checkoutData, setCheckoutData] = useState<{
    customerName: string;
    customerPhone: string;
    notes: string;
    paymentMethod: CreateOrderBodyPaymentMethod;
  }>({
    customerName: "",
    customerPhone: "",
    notes: "",
    paymentMethod: CreateOrderBodyPaymentMethod.cash,
  });

  useEffect(() => {
    if (categories?.length && !activeCategory) {
      setActiveCategory(categories[0].id);
    }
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

  const handleApplyDiscount = async () => {
    if (!discountInput) return;
    setIsValidatingDiscount(true);
    try {
      const res = await fetch(`/api/discounts/validate/${encodeURIComponent(discountInput.toUpperCase())}`);
      if (!res.ok) {
        const err = await res.json();
        setDiscountError(err.error || "Invalid discount code");
        setDiscountAmount(0);
        setDiscountCode(undefined);
      } else {
        const data = await res.json();
        let amount = 0;
        if (data.type === "percentage") {
          amount = Math.round(subtotal * data.value / 100);
        } else {
          amount = data.value;
        }
        setDiscountAmount(amount);
        setDiscountCode(discountInput.toUpperCase());
        setDiscountError("");
        toast({ title: "Discount applied!", description: `Saved ${formatIQD(amount)}` });
      }
    } catch {
      setDiscountError("Failed to validate code");
    } finally {
      setIsValidatingDiscount(false);
    }
  };

  const handleSubmitOrder = () => {
    if (items.length === 0) return;
    createOrder.mutate({
      data: {
        tableId: tId,
        customerName: checkoutData.customerName || undefined,
        customerPhone: checkoutData.customerPhone || undefined,
        notes: checkoutData.notes || undefined,
        paymentMethod: checkoutData.paymentMethod,
        discountCode: discountCode,
        items: items.map(i => ({
          menuItemId: i.menuItem.id,
          quantity: i.quantity,
          notes: i.notes
        }))
      }
    }, {
      onSuccess: (data) => {
        setSuccessData(data as { id: number; estimatedTime?: number });
        clearCart();
        setIsCheckoutOpen(false);
        setIsSuccessOpen(true);
      },
      onError: () => {
        toast({ variant: "destructive", title: "Order failed", description: "Please try again" });
      }
    });
  };

  if (isTableLoading || !table) return (
    <div className="flex h-screen items-center justify-center">
      <Skeleton className="h-32 w-32 rounded-full" />
    </div>
  );
  if (!table.isActive) return (
    <div className="flex h-screen items-center justify-center flex-col gap-4 text-center p-6">
      <UtensilsCrossed className="h-16 w-16 text-muted-foreground" />
      <h1 className="text-2xl font-bold">Table Unavailable</h1>
      <p>Please contact staff for assistance.</p>
    </div>
  );

  return (
    <CustomerLayout>
      <div className="py-6">
        <div className="flex items-center justify-between mb-8 px-2">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">QR Menu</h1>
            <p className="text-muted-foreground mt-1">Table {table.tableNumber} {table.name && `• ${table.name}`}</p>
          </div>
        </div>

        <div className="sticky top-[56px] z-40 bg-background/95 backdrop-blur py-3 mb-6 px-2">
          <div className="relative">
            <Search className={`absolute ${isRtl ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground`} />
            <Input
              placeholder="Search menu..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className={`${isRtl ? 'pr-9' : 'pl-9'} bg-muted/50 border-0 focus-visible:ring-1 focus-visible:ring-primary`}
            />
          </div>
        </div>

        {!searchQuery && (
          <div className="flex overflow-x-auto gap-3 mb-6 px-2 pb-2">
            {isCategoriesLoading ? (
              [1,2,3,4].map(i => <Skeleton key={i} className="h-10 w-24 shrink-0 rounded-full" />)
            ) : categories?.map(cat => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-medium transition-colors border ${
                  activeCategory === cat.id
                    ? 'bg-primary text-primary-foreground border-primary shadow-md'
                    : 'bg-card text-card-foreground border-border hover:bg-muted'
                }`}
              >
                {cat.icon && <span className="mr-2">{cat.icon}</span>}
                {getLocalName(cat)}
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 px-2">
          {isMenuLoading ? (
            [1,2,3,4].map(i => <Skeleton key={i} className="h-32 w-full rounded-xl" />)
          ) : filteredItems.length === 0 ? (
            <div className="col-span-full py-12 text-center text-muted-foreground">
              No items found.
            </div>
          ) : (
            filteredItems.map(item => (
              <Card key={item.id} className="overflow-hidden border-border/50 hover:border-primary/30 transition-colors">
                <div className="flex h-full">
                  {item.imageUrl && (
                    <div className="w-1/3 shrink-0">
                      <img src={item.imageUrl} alt={getLocalName(item)} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="flex-1 p-4 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start">
                        <h3 className="font-bold text-lg leading-tight">{getLocalName(item)}</h3>
                        <span className="font-semibold text-primary shrink-0 ml-2">{formatIQD(Number(item.price))}</span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{getLocalDescription(item)}</p>
                    </div>
                    <div className="flex items-center justify-between mt-4">
                      <div className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {item.preparationTime} min
                      </div>
                      <Button size="sm" onClick={() => {
                        addItem(item);
                        toast({ title: "Added to cart", description: getLocalName(item), duration: 2000 });
                      }}>
                        <Plus className="h-4 w-4" /> Add
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      </div>

      {items.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-background/90 backdrop-blur-md border-t border-border shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.1)] z-50">
          <div className="container max-w-4xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="bg-primary text-primary-foreground h-12 w-12 rounded-full flex items-center justify-center font-bold text-lg relative shadow-md">
                <ShoppingBag className="h-5 w-5" />
                <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground h-5 w-5 text-xs rounded-full flex items-center justify-center">
                  {items.reduce((s, i) => s + i.quantity, 0)}
                </span>
              </div>
              <div>
                <p className="text-sm text-muted-foreground font-medium">Total</p>
                <p className="font-bold text-xl">{formatIQD(total)}</p>
              </div>
            </div>

            <Sheet open={isCheckoutOpen} onOpenChange={setIsCheckoutOpen}>
              <SheetTrigger asChild>
                <Button size="lg" className="px-8 shadow-lg shadow-primary/25 rounded-full">Checkout</Button>
              </SheetTrigger>
              <SheetContent side={isRtl ? "left" : "right"} className="w-full sm:max-w-md flex flex-col h-full bg-background p-0" dir={isRtl ? "rtl" : "ltr"}>
                <div className="p-6 border-b shrink-0 bg-muted/20">
                  <SheetTitle className="text-2xl font-bold">Your Order</SheetTitle>
                </div>

                <div className="flex-1 overflow-y-auto p-6">
                  <div className="space-y-6">
                    <div>
                      <h3 className="font-semibold mb-4 text-muted-foreground uppercase text-xs tracking-wider">Items</h3>
                      <div className="space-y-4">
                        {items.map(item => (
                          <div key={item.menuItem.id} className="flex gap-4">
                            <div className="flex flex-col items-center justify-between bg-muted rounded-md p-1">
                              <button onClick={() => updateQuantity(item.menuItem.id, item.quantity + 1)} className="p-1 hover:bg-background rounded"><Plus className="h-3 w-3" /></button>
                              <span className="font-bold text-sm">{item.quantity}</span>
                              <button onClick={() => updateQuantity(item.menuItem.id, item.quantity - 1)} className="p-1 hover:bg-background rounded"><Minus className="h-3 w-3" /></button>
                            </div>
                            <div className="flex-1">
                              <div className="flex justify-between">
                                <p className="font-medium">{getLocalName(item.menuItem)}</p>
                                <p className="font-semibold">{formatIQD(Number(item.menuItem.price) * item.quantity)}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="border-t pt-6 space-y-4">
                      <div className="flex gap-2">
                        <Input placeholder="Discount code" value={discountInput} onChange={e => setDiscountInput(e.target.value)} className="bg-muted/50" />
                        <Button variant="outline" onClick={handleApplyDiscount} disabled={isValidatingDiscount}><Tag className="h-4 w-4 mr-2" /> Apply</Button>
                      </div>
                      {discountError && <p className="text-xs text-destructive">{discountError}</p>}
                    </div>

                    <div className="border-t pt-6 space-y-4">
                      <div className="space-y-2">
                        <Label>Name (Optional)</Label>
                        <Input value={checkoutData.customerName} onChange={e => setCheckoutData({...checkoutData, customerName: e.target.value})} className="bg-muted/50" />
                      </div>
                      <div className="space-y-2">
                        <Label>Phone Number</Label>
                        <Input value={checkoutData.customerPhone} onChange={e => setCheckoutData({...checkoutData, customerPhone: e.target.value})} type="tel" className="bg-muted/50" placeholder="+964" />
                      </div>
                      <div className="space-y-2">
                        <Label>Special Notes</Label>
                        <Textarea value={checkoutData.notes} onChange={e => setCheckoutData({...checkoutData, notes: e.target.value})} className="bg-muted/50" placeholder="e.g., No onions" />
                      </div>
                      <div className="space-y-3 pt-2">
                        <Label>Payment Method</Label>
                        <RadioGroup value={checkoutData.paymentMethod} onValueChange={(v) => setCheckoutData({...checkoutData, paymentMethod: v as CreateOrderBodyPaymentMethod})}>
                          <div className="flex items-center space-x-2 bg-card border rounded-lg p-3 cursor-pointer hover:border-primary">
                            <RadioGroupItem value={CreateOrderBodyPaymentMethod.cash} id="cash" />
                            <Label htmlFor="cash" className="cursor-pointer font-medium ml-2">Cash</Label>
                          </div>
                          <div className="flex items-center space-x-2 bg-card border rounded-lg p-3 cursor-pointer hover:border-primary">
                            <RadioGroupItem value={CreateOrderBodyPaymentMethod.online} id="online" />
                            <Label htmlFor="online" className="cursor-pointer font-medium ml-2">Online Payment</Label>
                          </div>
                        </RadioGroup>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-6 bg-muted/20 border-t shrink-0">
                  <div className="space-y-2 mb-4 text-sm">
                    <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{formatIQD(subtotal)}</span></div>
                    {discountAmount > 0 && <div className="flex justify-between text-green-600"><span>Discount</span><span>-{formatIQD(discountAmount)}</span></div>}
                    <div className="flex justify-between font-bold text-lg pt-2 border-t mt-2"><span>Total</span><span>{formatIQD(total)}</span></div>
                  </div>
                  <Button className="w-full" size="lg" onClick={handleSubmitOrder} disabled={createOrder.isPending || !checkoutData.customerPhone}>
                    {createOrder.isPending ? "Processing..." : "Place Order"}
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      )}

      <Dialog open={isSuccessOpen} onOpenChange={setIsSuccessOpen}>
        <DialogContent className="sm:max-w-md text-center p-8">
          <div className="mx-auto w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-4">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <DialogTitle className="text-2xl mb-2 text-center">Order Confirmed!</DialogTitle>
          <p className="text-muted-foreground mb-6">Your order has been sent to the kitchen.</p>
          <div className="bg-muted p-4 rounded-lg mb-6 text-sm text-left mx-auto max-w-xs w-full">
            <div className="flex justify-between mb-1"><span className="text-muted-foreground">Order Number:</span> <span className="font-bold">#{successData?.id}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Estimated Time:</span> <span className="font-bold">~{successData?.estimatedTime || 15} mins</span></div>
          </div>
          <Button className="w-full" onClick={() => setIsSuccessOpen(false)}>Back to Menu</Button>
        </DialogContent>
      </Dialog>
    </CustomerLayout>
  );
}
