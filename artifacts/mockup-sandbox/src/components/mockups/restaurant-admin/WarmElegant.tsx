import React from "react";
import { 
  LayoutDashboard, 
  UtensilsCrossed, 
  Tags, 
  MonitorDot, 
  Users, 
  Percent, 
  BarChart3, 
  LogOut,
  Clock,
  CheckCircle2,
  ChefHat,
  TrendingUp,
  Receipt,
  Search,
  Bell
} from "lucide-react";

const NAV_ITEMS = [
  { icon: LayoutDashboard, label: "Dashboard", active: true },
  { icon: UtensilsCrossed, label: "Menu Items", active: false },
  { icon: Tags, label: "Categories", active: false },
  { icon: MonitorDot, label: "Tables", active: false },
  { icon: Users, label: "Employees", active: false },
  { icon: Percent, label: "Discounts", active: false },
  { icon: BarChart3, label: "Reports", active: false },
];

const RECENT_ORDERS = [
  { id: "ORD-8901", table: "Table 4", items: 3, total: "$42.50", status: "pending", time: "2 min ago" },
  { id: "ORD-8900", table: "Table 12", items: 5, total: "$86.00", status: "preparing", time: "15 min ago" },
  { id: "ORD-8899", table: "Table 7", items: 2, total: "$24.00", status: "ready", time: "22 min ago" },
  { id: "ORD-8898", table: "Takeaway", items: 1, total: "$12.50", status: "completed", time: "1 hr ago" },
  { id: "ORD-8897", table: "Table 2", items: 4, total: "$65.00", status: "completed", time: "1.5 hrs ago" },
];

export function WarmElegant() {
  return (
    <div className="flex h-screen w-full bg-[#fafaf5] text-[#2c1810]" style={{ backgroundImage: 'radial-gradient(#f5f0e8 1px, transparent 1px)', backgroundSize: '20px 20px' }}>
      
      {/* Sidebar */}
      <aside className="w-64 bg-[#2c1810] text-[#f5f0e8] flex flex-col shadow-2xl z-10 relative">
        <div className="p-6 pb-2">
          <div className="flex items-center gap-3 text-[#c2713e]">
            <ChefHat className="h-8 w-8" />
            <h1 className="font-['Playfair_Display'] text-2xl font-bold tracking-tight text-white">Le Bistro</h1>
          </div>
          <p className="text-xs text-[#a0522d] mt-1 font-medium tracking-widest uppercase">Admin Portal</p>
        </div>

        <nav className="flex-1 px-4 py-8 space-y-2">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.label}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 ${
                item.active 
                  ? "bg-[#c2713e] text-white shadow-[0_4px_14px_rgba(194,113,62,0.4)]" 
                  : "text-[#d4c3b3] hover:bg-[#3d2418] hover:text-white"
              }`}
            >
              <item.icon className="h-5 w-5" />
              <span className="font-medium text-sm">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-[#3d2418]">
          <button className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[#d4c3b3] hover:bg-[#3d2418] hover:text-white transition-all">
            <LogOut className="h-5 w-5" />
            <span className="font-medium text-sm">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Header */}
        <header className="h-20 border-b border-[#e8dfd3] bg-[#fafaf5]/80 backdrop-blur-md px-8 flex items-center justify-between z-0 sticky top-0">
          <div>
            <h2 className="font-['Playfair_Display'] text-2xl font-semibold text-[#2c1810]">Dashboard Overview</h2>
            <p className="text-[#a0522d] text-sm">Welcome back, Chef. Here's what's happening today.</p>
          </div>
          
          <div className="flex items-center gap-4">
            <button className="p-2.5 rounded-full bg-white text-[#a0522d] shadow-sm hover:shadow-md transition-all border border-[#e8dfd3]">
              <Search className="h-5 w-5" />
            </button>
            <button className="p-2.5 rounded-full bg-white text-[#a0522d] shadow-sm hover:shadow-md transition-all border border-[#e8dfd3] relative">
              <span className="absolute top-0 right-0 h-2.5 w-2.5 rounded-full bg-[#c2713e] ring-2 ring-white"></span>
              <Bell className="h-5 w-5" />
            </button>
            <div className="h-10 w-10 rounded-full border-2 border-[#c2713e] overflow-hidden ml-2 shadow-md">
              <img src="https://api.dicebear.com/7.x/notionists/svg?seed=Felix&backgroundColor=f5f0e8" alt="Profile" className="h-full w-full object-cover bg-white" />
            </div>
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-auto p-8">
          
          {/* Stats Cards */}
          <div className="grid grid-cols-4 gap-6 mb-10">
            {[
              { label: "Total Orders Today", value: "142", icon: Receipt, trend: "+12%", bg: "bg-white", text: "text-[#2c1810]" },
              { label: "Revenue", value: "$3,450", icon: TrendingUp, trend: "+8%", bg: "bg-white", text: "text-[#2c1810]" },
              { label: "Active Tables", value: "18 / 24", icon: MonitorDot, trend: "75% Capacity", bg: "bg-white", text: "text-[#2c1810]" },
              { label: "Pending Orders", value: "6", icon: Clock, trend: "Needs attention", bg: "bg-gradient-to-br from-[#c2713e] to-[#a0522d]", text: "text-white" }
            ].map((stat, i) => (
              <div 
                key={i} 
                className={`p-6 rounded-2xl ${stat.bg} ${stat.text} shadow-[0_8px_30px_rgb(0,0,0,0.04)] border ${i === 3 ? 'border-[#a0522d]' : 'border-[#e8dfd3]'} relative overflow-hidden group hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-all`}
              >
                <div className="flex justify-between items-start mb-4">
                  <div className={`p-3 rounded-xl ${i === 3 ? 'bg-white/20 text-white' : 'bg-[#fafaf5] text-[#c2713e]'}`}>
                    <stat.icon className="h-6 w-6" />
                  </div>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${i === 3 ? 'bg-white/20 text-white' : 'bg-[#e8dfd3]/50 text-[#a0522d]'}`}>
                    {stat.trend}
                  </span>
                </div>
                <h3 className="text-3xl font-['Playfair_Display'] font-bold mb-1">{stat.value}</h3>
                <p className={`text-sm font-medium ${i === 3 ? 'text-white/80' : 'text-[#8c7362]'}`}>{stat.label}</p>
                
                {i === 3 && (
                  <div className="absolute -bottom-6 -right-6 h-32 w-32 bg-white opacity-5 rounded-full blur-2xl group-hover:opacity-10 transition-opacity"></div>
                )}
              </div>
            ))}
          </div>

          {/* Recent Orders Section */}
          <div className="bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-[#e8dfd3] overflow-hidden">
            <div className="p-6 border-b border-[#e8dfd3] flex justify-between items-center bg-[#fafaf5]/50">
              <h3 className="font-['Playfair_Display'] text-xl font-bold text-[#2c1810]">Recent Orders</h3>
              <button className="text-sm font-semibold text-[#c2713e] hover:text-[#a0522d] transition-colors">View All Orders &rarr;</button>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-[#8c7362] uppercase bg-white border-b border-[#e8dfd3]">
                  <tr>
                    <th className="px-6 py-4 font-semibold tracking-wider">Order ID</th>
                    <th className="px-6 py-4 font-semibold tracking-wider">Table</th>
                    <th className="px-6 py-4 font-semibold tracking-wider">Items</th>
                    <th className="px-6 py-4 font-semibold tracking-wider">Total</th>
                    <th className="px-6 py-4 font-semibold tracking-wider">Status</th>
                    <th className="px-6 py-4 font-semibold tracking-wider">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8dfd3]">
                  {RECENT_ORDERS.map((order) => (
                    <tr key={order.id} className="hover:bg-[#fafaf5] transition-colors group">
                      <td className="px-6 py-4 font-medium text-[#2c1810]">{order.id}</td>
                      <td className="px-6 py-4 text-[#5c4333] font-medium">{order.table}</td>
                      <td className="px-6 py-4 text-[#8c7362]">{order.items} items</td>
                      <td className="px-6 py-4 font-semibold text-[#2c1810]">{order.total}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${
                          order.status === 'pending' ? 'bg-[#fff5e6] text-[#c2713e] border-[#ffe6cc]' :
                          order.status === 'preparing' ? 'bg-[#f0f4fc] text-[#4f75c2] border-[#e1eaf8]' :
                          order.status === 'ready' ? 'bg-[#f0fbf4] text-[#3d8c56] border-[#e1f5eb]' :
                          'bg-[#f5f0e8] text-[#8c7362] border-[#e8dfd3]'
                        }`}>
                          {order.status === 'pending' && <Clock className="w-3 h-3 mr-1.5" />}
                          {order.status === 'preparing' && <ChefHat className="w-3 h-3 mr-1.5" />}
                          {order.status === 'ready' && <CheckCircle2 className="w-3 h-3 mr-1.5" />}
                          {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-[#8c7362]">{order.time}</td>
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
