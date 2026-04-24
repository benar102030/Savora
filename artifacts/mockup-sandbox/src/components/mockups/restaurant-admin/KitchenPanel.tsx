import React, { useState, useEffect } from "react";
import { Bell, Clock, ChefHat, CheckCircle2, Globe, Flame, AlertTriangle } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

// Types
type OrderStatus = "new" | "in-progress" | "ready";
type Urgency = "fresh" | "warning" | "urgent";

interface OrderItem {
  id: string;
  nameEn: string;
  nameKu: string;
  nameAr: string;
  quantity: number;
  notes?: string;
}

interface Order {
  id: string;
  table: string;
  status: OrderStatus;
  createdAt: Date;
  items: OrderItem[];
}

// Mock Data
const MOCK_ORDERS: Order[] = [
  {
    id: "ORD-001",
    table: "T-04",
    status: "new",
    createdAt: new Date(Date.now() - 2 * 60000), // 2 mins ago
    items: [
      { id: "i1", nameEn: "Shawarma Plate", nameKu: "قاپ شاورما", nameAr: "صحن شاورما", quantity: 2 },
      { id: "i2", nameEn: "Fries", nameKu: "پەتاتە", nameAr: "بطاطا", quantity: 1, notes: "No salt / بێ خوێ" }
    ]
  },
  {
    id: "ORD-002",
    table: "T-12",
    status: "new",
    createdAt: new Date(Date.now() - 16 * 60000), // 16 mins ago
    items: [
      { id: "i3", nameEn: "Biryani Meat", nameKu: "بریانی گۆشت", nameAr: "برياني لحم", quantity: 4 },
      { id: "i4", nameEn: "Salad", nameKu: "زەڵاتە", nameAr: "سلطة", quantity: 2 }
    ]
  },
  {
    id: "ORD-003",
    table: "T-08",
    status: "in-progress",
    createdAt: new Date(Date.now() - 8 * 60000), // 8 mins ago
    items: [
      { id: "i5", nameEn: "Grilled Chicken", nameKu: "مریشکی برژاو", nameAr: "دجاج مشوي", quantity: 1 },
      { id: "i6", nameEn: "Rice", nameKu: "برنج", nameAr: "رز", quantity: 2 }
    ]
  },
  {
    id: "ORD-004",
    table: "T-15",
    status: "ready",
    createdAt: new Date(Date.now() - 25 * 60000), // 25 mins ago
    items: [
      { id: "i7", nameEn: "Lentil Soup", nameKu: "شۆربای نیسک", nameAr: "شوربة عدس", quantity: 3 }
    ]
  }
];

export function KitchenPanel() {
  const [orders, setOrders] = useState<Order[]>(MOCK_ORDERS);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [lang, setLang] = useState<"en" | "ku" | "ar">("ku");
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Update clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const getMinutesAgo = (date: Date) => {
    return Math.floor((currentTime.getTime() - date.getTime()) / 60000);
  };

  const getUrgency = (minutes: number): Urgency => {
    if (minutes > 15) return "urgent";
    if (minutes >= 5) return "warning";
    return "fresh";
  };

  const getUrgencyColors = (urgency: Urgency) => {
    switch (urgency) {
      case "urgent": return "bg-red-950 border-red-500 text-red-100";
      case "warning": return "bg-amber-950 border-amber-500 text-amber-100";
      case "fresh": return "bg-zinc-900 border-zinc-700 text-zinc-100";
    }
  };

  const updateOrderStatus = (orderId: string, newStatus: OrderStatus) => {
    setOrders(orders.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
  };

  const columns: { id: OrderStatus; title: string; color: string }[] = [
    { id: "new", title: lang === "ku" ? "داواکاری نوێ" : lang === "ar" ? "طلبات جديدة" : "New Orders", color: "text-blue-400" },
    { id: "in-progress", title: lang === "ku" ? "لە ئامادەکردندایە" : lang === "ar" ? "قيد التحضير" : "In Progress", color: "text-amber-400" },
    { id: "ready", title: lang === "ku" ? "ئامادەیە" : lang === "ar" ? "جاهز" : "Ready", color: "text-green-400" }
  ];

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 font-sans dark selection:bg-zinc-800">
      {/* Header */}
      <header className="bg-zinc-900 border-b border-zinc-800 p-4 sticky top-0 z-10">
        <div className="flex justify-between items-center max-w-[1920px] mx-auto">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <ChefHat className="w-8 h-8 text-amber-500" />
              Kitchen Panel <span className="text-zinc-500 font-normal">|</span> <span className="font-serif">لۆژمان</span>
            </h1>
            <Badge variant="outline" className="bg-zinc-800 border-zinc-700 text-lg px-3 py-1 font-mono">
              {currentTime.toLocaleTimeString()}
            </Badge>
          </div>

          <div className="flex items-center gap-4">
            <Button 
              variant="outline" 
              size="icon"
              className={`border-zinc-700 hover:bg-zinc-800 ${soundEnabled ? 'text-green-400' : 'text-zinc-500'}`}
              onClick={() => setSoundEnabled(!soundEnabled)}
            >
              <Bell className="w-5 h-5" />
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="border-zinc-700 bg-zinc-800 hover:bg-zinc-700 flex items-center gap-2">
                  <Globe className="w-4 h-4" />
                  {lang.toUpperCase()}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="bg-zinc-800 border-zinc-700 text-zinc-100">
                <DropdownMenuItem onClick={() => setLang("en")}>English</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setLang("ku")}>Kurdish (کوردی)</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setLang("ar")}>Arabic (عربي)</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Kanban Board */}
      <main className="p-6 max-w-[1920px] mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
          {columns.map(col => (
            <div key={col.id} className="flex flex-col gap-4">
              {/* Column Header */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4 flex justify-between items-center shadow-lg">
                <h2 className={`text-xl font-bold ${col.color}`}>{col.title}</h2>
                <Badge variant="secondary" className="bg-zinc-800 text-zinc-300 font-mono text-lg">
                  {orders.filter(o => o.status === col.id).length}
                </Badge>
              </div>

              {/* Column Cards */}
              <div className="flex flex-col gap-4">
                {orders.filter(o => o.status === col.id).map(order => {
                  const minsAgo = getMinutesAgo(order.createdAt);
                  const urgency = getUrgency(minsAgo);
                  const urgencyColors = getUrgencyColors(urgency);

                  return (
                    <Card key={order.id} className={`border-2 ${urgencyColors} shadow-xl transition-all duration-300`}>
                      <CardHeader className="p-4 border-b border-white/10 flex flex-row items-center justify-between space-y-0">
                        <div className="flex items-center gap-3">
                          <div className="bg-white/10 px-3 py-1 rounded-md text-2xl font-black tabular-nums tracking-wider">
                            {order.table}
                          </div>
                          <div className="text-sm opacity-70 font-mono">#{order.id}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          {urgency === "urgent" && <AlertTriangle className="w-5 h-5 text-red-500 animate-pulse" />}
                          <Badge variant="outline" className="bg-black/20 border-white/20 font-mono text-base px-2 py-1 flex items-center gap-1.5">
                            <Clock className="w-4 h-4" />
                            {minsAgo}m ago
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="p-4 bg-black/20">
                        <ul className="space-y-3">
                          {order.items.map(item => (
                            <li key={item.id} className="flex items-start justify-between gap-4 text-lg">
                              <div className="flex items-start gap-3 flex-1">
                                <span className="font-mono font-bold text-xl min-w-[1.5rem] mt-0.5">{item.quantity}x</span>
                                <div className="flex flex-col">
                                  <span className="font-bold leading-tight">
                                    {lang === "ku" ? item.nameKu : lang === "ar" ? item.nameAr : item.nameEn}
                                  </span>
                                  {item.notes && (
                                    <span className="text-sm text-red-300 mt-1 bg-red-950/50 px-2 py-0.5 rounded border border-red-900/50 inline-block w-fit">
                                      ⚠️ {item.notes}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                      <CardFooter className="p-4 bg-black/40">
                        {order.status === "new" && (
                          <Button 
                            className="w-full bg-amber-500 hover:bg-amber-600 text-black font-bold text-lg h-14"
                            onClick={() => updateOrderStatus(order.id, "in-progress")}
                          >
                            <Flame className="w-5 h-5 mr-2" />
                            {lang === "ku" ? "دەستپێکردن" : lang === "ar" ? "ابدأ التحضير" : "Start Cooking"}
                          </Button>
                        )}
                        {order.status === "in-progress" && (
                          <Button 
                            className="w-full bg-green-500 hover:bg-green-600 text-black font-bold text-lg h-14"
                            onClick={() => updateOrderStatus(order.id, "ready")}
                          >
                            <CheckCircle2 className="w-5 h-5 mr-2" />
                            {lang === "ku" ? "تەواو" : lang === "ar" ? "جاهز" : "Mark Ready"}
                          </Button>
                        )}
                        {order.status === "ready" && (
                          <Button 
                            variant="outline"
                            className="w-full border-zinc-500 text-zinc-300 hover:bg-zinc-800 hover:text-white font-bold text-lg h-14"
                            onClick={() => updateOrderStatus(order.id, "new")} // Just for demo loop
                          >
                            {lang === "ku" ? "لابردن" : lang === "ar" ? "إزالة" : "Clear"}
                          </Button>
                        )}
                      </CardFooter>
                    </Card>
                  );
                })}
                {orders.filter(o => o.status === col.id).length === 0 && (
                  <div className="h-32 border-2 border-dashed border-zinc-800 rounded-lg flex items-center justify-center text-zinc-600">
                    No orders
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
