import React, { useState } from 'react';
import { 
  LayoutDashboard, 
  UtensilsCrossed, 
  Layers, 
  Grid2X2, 
  Users, 
  Percent, 
  BarChart3, 
  LogOut, 
  Search,
  Bell,
  MoreVertical,
  CheckCircle2,
  Clock,
  XCircle,
  TrendingUp,
  CreditCard,
  ChefHat
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';

const stats = [
  {
    title: "Total Orders Today",
    value: "156",
    change: "+12%",
    icon: <UtensilsCrossed className="h-5 w-5 text-amber-500" />,
  },
  {
    title: "Revenue",
    value: "$4,231.00",
    change: "+8%",
    icon: <CreditCard className="h-5 w-5 text-amber-500" />,
  },
  {
    title: "Active Tables",
    value: "24/30",
    change: "80% Capacity",
    icon: <Grid2X2 className="h-5 w-5 text-amber-500" />,
  },
  {
    title: "Pending Orders",
    value: "12",
    change: "3 require attention",
    icon: <Clock className="h-5 w-5 text-amber-500" />,
  },
];

const recentOrders = [
  {
    id: "ORD-7352",
    table: "Table 14",
    items: "Qozy Gosh (قۆزی گۆشت), Dolma (دۆڵمە), 2x Ayran",
    total: "$42.50",
    status: "preparing",
    time: "10 mins ago"
  },
  {
    id: "ORD-7351",
    table: "Table 05",
    items: "Kebab Hawler (کەبابی هەولێر), Fattoush",
    total: "$28.00",
    status: "ready",
    time: "15 mins ago"
  },
  {
    id: "ORD-7350",
    table: "Takeaway",
    items: "3x Shawarma (شاورمە), Hummus",
    total: "$35.00",
    status: "delivered",
    time: "32 mins ago"
  },
  {
    id: "ORD-7349",
    table: "Table 08",
    items: "Tashreeb (تەشریب), Lentil Soup",
    total: "$22.00",
    status: "preparing",
    time: "40 mins ago"
  },
  {
    id: "ORD-7348",
    table: "Table 22",
    items: "Kufte (کوفته), 4x Chai",
    total: "$30.00",
    status: "cancelled",
    time: "1 hour ago"
  }
];

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'ready':
      return <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 hover:bg-emerald-500/20 px-2.5 py-0.5 rounded-full"><CheckCircle2 className="w-3 h-3 mr-1" /> Ready</Badge>;
    case 'preparing':
      return <Badge className="bg-amber-500/10 text-amber-500 border-amber-500/20 hover:bg-amber-500/20 px-2.5 py-0.5 rounded-full"><Clock className="w-3 h-3 mr-1" /> Preparing</Badge>;
    case 'delivered':
      return <Badge className="bg-blue-500/10 text-blue-500 border-blue-500/20 hover:bg-blue-500/20 px-2.5 py-0.5 rounded-full"><CheckCircle2 className="w-3 h-3 mr-1" /> Delivered</Badge>;
    case 'cancelled':
      return <Badge className="bg-red-500/10 text-red-500 border-red-500/20 hover:bg-red-500/20 px-2.5 py-0.5 rounded-full"><XCircle className="w-3 h-3 mr-1" /> Cancelled</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
};

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', active: true },
  { icon: UtensilsCrossed, label: 'Menu Items', active: false },
  { icon: Layers, label: 'Categories', active: false },
  { icon: Grid2X2, label: 'Tables', active: false },
  { icon: Users, label: 'Employees', active: false },
  { icon: Percent, label: 'Discounts', active: false },
  { icon: BarChart3, label: 'Reports', active: false },
];

export function DarkPremium() {
  return (
    <div className="flex h-screen bg-[#0f172a] text-slate-200 font-['Inter',sans-serif] overflow-hidden selection:bg-amber-500/30">
      
      {/* Sidebar */}
      <aside className="w-[240px] flex-shrink-0 bg-[#1e293b]/50 backdrop-blur-xl border-r border-slate-800/60 flex flex-col z-20">
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-[0_0_20px_rgba(245,158,11,0.3)]">
            <ChefHat className="text-slate-900 w-6 h-6" />
          </div>
          <div>
            <h1 className="font-bold text-lg text-white leading-tight tracking-tight">Erbil Palace</h1>
            <p className="text-xs text-amber-500 font-medium tracking-wide uppercase">Admin Portal</p>
          </div>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
          {navItems.map((item, index) => (
            <button
              key={index}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 group ${
                item.active 
                  ? 'bg-amber-500/10 text-amber-500 font-medium' 
                  : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
              }`}
            >
              <item.icon className={`w-5 h-5 transition-transform duration-300 ${item.active ? 'scale-110' : 'group-hover:scale-110'}`} />
              <span>{item.label}</span>
              {item.active && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.8)]" />
              )}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800/60 mt-auto">
          <button className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-slate-400 hover:bg-red-500/10 hover:text-red-400 transition-all duration-300">
            <LogOut className="w-5 h-5" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-[#0f172a] to-[#0f172a]">
        
        {/* Header */}
        <header className="h-20 px-8 flex items-center justify-between border-b border-slate-800/60 bg-[#1e293b]/30 backdrop-blur-md z-10 sticky top-0">
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-semibold text-white tracking-tight">Dashboard Overview</h2>
          </div>
          
          <div className="flex items-center gap-6">
            <div className="relative group">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 group-focus-within:text-amber-500 transition-colors" />
              <Input 
                placeholder="Search orders, tables..." 
                className="w-64 pl-10 bg-slate-900/50 border-slate-700/50 focus-visible:ring-amber-500/50 focus-visible:border-amber-500/50 rounded-full text-sm placeholder:text-slate-500 transition-all h-10"
              />
            </div>
            <button className="relative text-slate-400 hover:text-amber-400 transition-colors">
              <Bell className="w-5 h-5" />
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-[#1e293b]"></span>
            </button>
            <div className="flex items-center gap-3 pl-6 border-l border-slate-700/50">
              <Avatar className="h-9 w-9 border border-amber-500/30">
                <AvatarImage src="https://i.pravatar.cc/150?u=admin" />
                <AvatarFallback className="bg-slate-800 text-amber-500">AD</AvatarFallback>
              </Avatar>
              <div className="hidden md:block">
                <p className="text-sm font-medium text-white leading-none">Admin User</p>
                <p className="text-xs text-slate-400 mt-1">Manager</p>
              </div>
            </div>
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-auto p-8">
          <div className="max-w-7xl mx-auto space-y-8">
            
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {stats.map((stat, i) => (
                <Card key={i} className="bg-[#1e293b]/40 border-slate-700/50 backdrop-blur-sm overflow-hidden group hover:border-amber-500/30 transition-all duration-500 relative">
                  <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
                  <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                    <CardTitle className="text-sm font-medium text-slate-400">{stat.title}</CardTitle>
                    <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 group-hover:bg-amber-500/20 group-hover:scale-110 transition-all duration-500">
                      {stat.icon}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-white tracking-tight">{stat.value}</div>
                    <p className="text-xs text-slate-500 mt-1.5 flex items-center">
                      {stat.change.includes('+') ? (
                        <TrendingUp className="w-3 h-3 text-emerald-400 mr-1" />
                      ) : null}
                      <span className={stat.change.includes('+') ? 'text-emerald-400 font-medium' : ''}>
                        {stat.change}
                      </span>
                    </p>
                  </CardContent>
                  <div className="absolute bottom-0 left-0 h-[2px] bg-gradient-to-r from-amber-500/0 via-amber-500/50 to-amber-500/0 w-full transform scale-x-0 group-hover:scale-x-100 transition-transform duration-700 origin-left" />
                </Card>
              ))}
            </div>

            {/* Recent Orders Table */}
            <Card className="bg-[#1e293b]/40 border-slate-700/50 backdrop-blur-sm shadow-xl">
              <CardHeader className="flex flex-row items-center justify-between border-b border-slate-800/60 pb-4">
                <div>
                  <CardTitle className="text-xl text-white font-semibold">Active Orders</CardTitle>
                  <p className="text-sm text-slate-400 mt-1">Real-time kitchen queue & delivery status</p>
                </div>
                <Button variant="outline" className="border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white rounded-lg">
                  View All Orders
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader className="bg-slate-900/50">
                    <TableRow className="border-slate-800/60 hover:bg-transparent">
                      <TableHead className="text-slate-400 font-medium pl-6">Order ID</TableHead>
                      <TableHead className="text-slate-400 font-medium">Table / Type</TableHead>
                      <TableHead className="text-slate-400 font-medium">Items</TableHead>
                      <TableHead className="text-slate-400 font-medium text-right">Total</TableHead>
                      <TableHead className="text-slate-400 font-medium text-center">Status</TableHead>
                      <TableHead className="text-slate-400 font-medium text-right pr-6">Time</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentOrders.map((order) => (
                      <TableRow key={order.id} className="border-slate-800/60 hover:bg-slate-800/30 transition-colors group">
                        <TableCell className="font-medium text-amber-500 pl-6">{order.id}</TableCell>
                        <TableCell className="text-slate-200">{order.table}</TableCell>
                        <TableCell className="text-slate-400 max-w-[300px] truncate" title={order.items}>
                          {order.items}
                        </TableCell>
                        <TableCell className="text-right text-slate-200 font-medium">{order.total}</TableCell>
                        <TableCell className="text-center">{getStatusBadge(order.status)}</TableCell>
                        <TableCell className="text-right text-slate-500 pr-6">
                          <div className="flex items-center justify-end gap-3">
                            {order.time}
                            <button className="text-slate-600 hover:text-amber-500 transition-colors opacity-0 group-hover:opacity-100">
                              <MoreVertical className="w-4 h-4" />
                            </button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

          </div>
        </div>
      </main>
    </div>
  );
}
