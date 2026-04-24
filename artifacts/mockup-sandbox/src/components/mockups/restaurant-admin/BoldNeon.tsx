import React from "react";
import {
  LayoutDashboard,
  UtensilsCrossed,
  Tags,
  QrCode,
  Users,
  Percent,
  LineChart,
  LogOut,
  Bell,
  Search,
  ChevronDown
} from "lucide-react";
import { cn } from "@/lib/utils";

const stats = [
  { label: "Total Orders Today", value: "342", trend: "+12%", color: "text-[#00ff88]", border: "border-[#00ff88]" },
  { label: "Revenue", value: "$4,289", trend: "+8%", color: "text-[#00e5ff]", border: "border-[#00e5ff]" },
  { label: "Active Tables", value: "18", trend: "4 open", color: "text-[#ff6b35]", border: "border-[#ff6b35]" },
  { label: "Pending Orders", value: "12", trend: "Urgent", color: "text-[#ff0055]", border: "border-[#ff0055]" }
];

const recentOrders = [
  { id: "#ORD-882", table: "Table 12", items: 4, total: "$48.50", status: "Preparing", time: "10 min ago" },
  { id: "#ORD-881", table: "Table 04", items: 2, total: "$22.00", status: "Ready", time: "15 min ago" },
  { id: "#ORD-880", table: "Takeaway", items: 5, total: "$65.20", status: "Delivered", time: "25 min ago" },
  { id: "#ORD-879", table: "Table 09", items: 1, total: "$12.00", status: "Preparing", time: "30 min ago" },
  { id: "#ORD-878", table: "Table 02", items: 3, total: "$35.80", status: "Ready", time: "42 min ago" },
];

export function BoldNeon() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white font-sans selection:bg-[#00ff88] selection:text-black flex">
      {/* Sidebar */}
      <aside className="w-64 border-r border-[#222] bg-[#111] flex flex-col h-screen sticky top-0">
        <div className="p-6 border-b border-[#222]">
          <h1 className="text-2xl font-black tracking-tighter uppercase text-[#00ff88] drop-shadow-[0_0_10px_rgba(0,255,136,0.5)]">
            NEON<span className="text-white">BITE</span>
          </h1>
          <p className="text-xs text-gray-500 mt-1 font-mono uppercase tracking-widest">Admin Portal</p>
        </div>
        
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {[
            { icon: LayoutDashboard, label: "Dashboard", active: true },
            { icon: UtensilsCrossed, label: "Menu Items" },
            { icon: Tags, label: "Categories" },
            { icon: QrCode, label: "Tables" },
            { icon: Users, label: "Employees" },
            { icon: Percent, label: "Discounts" },
            { icon: LineChart, label: "Reports" },
          ].map((item, idx) => (
            <a
              key={idx}
              href="#"
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-none font-medium transition-all group border border-transparent",
                item.active 
                  ? "bg-[#00ff88]/10 text-[#00ff88] border-[#00ff88]/30 shadow-[inset_4px_0_0_0_#00ff88]" 
                  : "text-gray-400 hover:text-white hover:bg-[#222] hover:border-[#333]"
              )}
            >
              <item.icon className={cn("w-5 h-5", item.active ? "text-[#00ff88]" : "text-gray-500 group-hover:text-white")} />
              {item.label}
            </a>
          ))}
        </nav>

        <div className="p-4 border-t border-[#222]">
          <button className="flex items-center gap-3 px-4 py-3 w-full text-left text-gray-400 hover:text-[#ff0055] hover:bg-[#ff0055]/10 border border-transparent hover:border-[#ff0055]/30 transition-all">
            <LogOut className="w-5 h-5" />
            <span className="font-medium">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden bg-[#0a0a0a]">
        {/* Header */}
        <header className="h-20 border-b border-[#222] flex items-center justify-between px-8 bg-[#111]/50 backdrop-blur-md shrink-0">
          <div className="relative w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input 
              type="text" 
              placeholder="Search orders, items..." 
              className="w-full bg-[#1a1a1a] border border-[#333] rounded-none py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:border-[#00ff88] focus:shadow-[0_0_15px_rgba(0,255,136,0.2)] transition-all placeholder:text-gray-600 font-mono"
            />
          </div>

          <div className="flex items-center gap-6">
            <button className="relative text-gray-400 hover:text-white transition-colors">
              <Bell className="w-6 h-6" />
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-[#ff0055] border-2 border-[#111] rounded-full shadow-[0_0_10px_rgba(255,0,85,0.8)]"></span>
            </button>
            <div className="flex items-center gap-3 pl-6 border-l border-[#333]">
              <div className="w-10 h-10 bg-[#222] border border-[#444] flex items-center justify-center font-bold text-[#00e5ff]">
                AD
              </div>
              <div>
                <p className="text-sm font-bold">Admin User</p>
                <p className="text-xs text-gray-500 font-mono">Manager</p>
              </div>
              <ChevronDown className="w-4 h-4 text-gray-500 ml-2" />
            </div>
          </div>
        </header>

        {/* Dashboard Content */}
        <div className="flex-1 overflow-y-auto p-8 space-y-8">
          <div className="flex justify-between items-end">
            <div>
              <h2 className="text-3xl font-black uppercase tracking-tight">Overview</h2>
              <p className="text-gray-500 font-mono text-sm mt-1">Real-time restaurant metrics</p>
            </div>
            <div className="flex gap-2">
              <button className="px-4 py-2 border border-[#333] text-sm font-mono hover:bg-[#222] hover:border-[#444] transition-colors">Last 7 Days</button>
              <button className="px-4 py-2 bg-[#00ff88] text-black font-bold text-sm uppercase tracking-wider hover:bg-[#00ff88]/80 hover:shadow-[0_0_20px_rgba(0,255,136,0.4)] transition-all border border-[#00ff88]">Today</button>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-4 gap-6">
            {stats.map((stat, idx) => (
              <div key={idx} className={cn("bg-[#111] border p-6 relative group overflow-hidden transition-all hover:-translate-y-1", stat.border)}>
                {/* Glow effect */}
                <div className={cn("absolute -right-8 -top-8 w-32 h-32 blur-[50px] opacity-20 rounded-full", "bg-current", stat.color)}></div>
                
                <p className="text-gray-400 text-sm font-medium uppercase tracking-wider mb-4">{stat.label}</p>
                <div className="flex items-baseline gap-4">
                  <h3 className={cn("text-5xl font-black tracking-tighter font-mono", stat.color)}>
                    {stat.value}
                  </h3>
                </div>
                <div className="mt-4 flex items-center gap-2 text-xs font-mono">
                  <span className={cn("px-2 py-0.5 border bg-black/50", stat.border, stat.color)}>
                    {stat.trend}
                  </span>
                  <span className="text-gray-600">vs yesterday</span>
                </div>
              </div>
            ))}
          </div>

          {/* Recent Orders */}
          <div className="bg-[#111] border border-[#222]">
            <div className="p-6 border-b border-[#222] flex justify-between items-center">
              <h3 className="text-xl font-bold uppercase tracking-wide">Live Orders</h3>
              <button className="text-[#00e5ff] text-sm font-mono hover:underline decoration-[#00e5ff] underline-offset-4">View All &rarr;</button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#222] text-xs uppercase tracking-widest text-gray-500 font-mono bg-[#161616]">
                    <th className="p-4 font-medium">Order ID</th>
                    <th className="p-4 font-medium">Table</th>
                    <th className="p-4 font-medium text-right">Items</th>
                    <th className="p-4 font-medium text-right">Total</th>
                    <th className="p-4 font-medium text-right">Time</th>
                    <th className="p-4 font-medium text-right">Status</th>
                    <th className="p-4 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="font-mono text-sm">
                  {recentOrders.map((order, idx) => (
                    <tr key={idx} className="border-b border-[#1a1a1a] hover:bg-[#161616] transition-colors group">
                      <td className="p-4 font-bold text-white">{order.id}</td>
                      <td className="p-4 text-gray-400">{order.table}</td>
                      <td className="p-4 text-right text-gray-400">{order.items}</td>
                      <td className="p-4 text-right text-white font-bold">{order.total}</td>
                      <td className="p-4 text-right text-gray-500">{order.time}</td>
                      <td className="p-4 text-right">
                        <span className={cn(
                          "px-3 py-1 text-xs uppercase tracking-wider font-bold border",
                          order.status === "Preparing" && "text-[#ff6b35] border-[#ff6b35] bg-[#ff6b35]/10",
                          order.status === "Ready" && "text-[#00ff88] border-[#00ff88] bg-[#00ff88]/10",
                          order.status === "Delivered" && "text-gray-400 border-gray-600 bg-gray-800",
                        )}>
                          {order.status}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <button className="text-gray-500 hover:text-white transition-colors uppercase tracking-widest text-xs border border-transparent hover:border-[#333] px-3 py-1">
                          Manage
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
