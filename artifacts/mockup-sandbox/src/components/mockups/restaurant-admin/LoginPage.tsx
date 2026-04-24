import React, { useState } from "react";
import { 
  UtensilsCrossed, 
  Eye, 
  EyeOff, 
  Globe, 
  ShieldAlert, 
  ChefHat, 
  Coffee 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [language, setLanguage] = useState("EN");

  return (
    <div className="min-h-screen w-full flex bg-zinc-50 font-sans selection:bg-amber-500/30">
      {/* Left Panel - Imagery / Branding */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-zinc-950 items-center justify-center">
        {/* Gradient Overlay simulating dark food photography lighting */}
        <div className="absolute inset-0 bg-gradient-to-br from-rose-950 via-zinc-950 to-amber-950 opacity-90 z-0" />
        
        {/* Atmospheric noise/texture */}
        <div className="absolute inset-0 opacity-[0.03] mix-blend-overlay z-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')]" />
        
        {/* Subtle radial glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-amber-500/10 rounded-full blur-[120px] z-0 pointer-events-none" />

        <div className="relative z-10 flex flex-col items-center text-center p-12">
          <div className="h-24 w-24 bg-amber-500 rounded-3xl rotate-3 flex items-center justify-center shadow-2xl shadow-amber-500/20 mb-8 border border-amber-400/20">
            <UtensilsCrossed className="w-12 h-12 text-zinc-950 -rotate-3" strokeWidth={2} />
          </div>
          <h1 className="text-5xl font-bold text-white tracking-tight mb-4">
            QR <span className="text-amber-500 font-serif italic pr-1">Restaurant</span>
          </h1>
          <p className="text-zinc-400 text-lg max-w-md leading-relaxed font-light">
            Staff management, orders, and culinary excellence in one unified platform.
          </p>

          <div className="mt-16 flex items-center gap-6 text-zinc-500 text-sm font-medium">
            <div className="flex items-center gap-2 bg-zinc-900/50 px-4 py-2 rounded-full border border-zinc-800/50 backdrop-blur-sm">
              <ShieldAlert className="w-4 h-4 text-emerald-400" />
              <span>Admin</span>
            </div>
            <div className="flex items-center gap-2 bg-zinc-900/50 px-4 py-2 rounded-full border border-zinc-800/50 backdrop-blur-sm">
              <ChefHat className="w-4 h-4 text-amber-400" />
              <span>Kitchen</span>
            </div>
            <div className="flex items-center gap-2 bg-zinc-900/50 px-4 py-2 rounded-full border border-zinc-800/50 backdrop-blur-sm">
              <Coffee className="w-4 h-4 text-sky-400" />
              <span>Waiter</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="w-full lg:w-1/2 flex flex-col relative bg-white">
        {/* Top bar */}
        <div className="absolute top-0 right-0 left-0 p-6 flex justify-between items-center z-10">
          <div className="lg:hidden flex items-center gap-2">
             <div className="h-8 w-8 bg-amber-500 rounded-lg flex items-center justify-center">
              <UtensilsCrossed className="w-4 h-4 text-zinc-950" />
            </div>
            <span className="font-bold text-zinc-900 tracking-tight">QR Restaurant</span>
          </div>
          <div className="hidden lg:block" /> {/* Spacer for flex-between */}
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="gap-2 text-zinc-600 hover:text-zinc-900 rounded-full">
                <Globe className="w-4 h-4" />
                <span className="font-medium text-xs">{language}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-32 rounded-xl border-zinc-200 shadow-xl shadow-zinc-200/50">
              <DropdownMenuItem onClick={() => setLanguage("EN")} className="justify-between cursor-pointer">
                English <span className="text-xs text-zinc-400">EN</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setLanguage("AR")} className="justify-between cursor-pointer font-sans" dir="rtl">
                العربية <span className="text-xs text-zinc-400">AR</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setLanguage("KU")} className="justify-between cursor-pointer font-sans" dir="rtl">
                کوردی <span className="text-xs text-zinc-400">KU</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Form Container */}
        <div className="flex-1 flex flex-col justify-center px-8 sm:px-16 md:px-24 max-w-xl mx-auto w-full mt-12 lg:mt-0">
          <div className="mb-10 text-center lg:text-left">
            <h2 className="text-3xl font-bold text-zinc-900 tracking-tight mb-2">Welcome back</h2>
            <p className="text-zinc-500 text-sm">Enter your credentials to access the system.</p>
          </div>

          <form className="space-y-6" onSubmit={(e) => e.preventDefault()}>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="username" className="text-xs font-semibold text-zinc-600 uppercase tracking-wider">Username</Label>
                <Input 
                  id="username" 
                  placeholder="admin, chef, or waiter" 
                  className="h-12 px-4 bg-zinc-50/50 border-zinc-200 rounded-xl focus-visible:ring-amber-500 focus-visible:border-amber-500 transition-all shadow-sm"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <Label htmlFor="password" className="text-xs font-semibold text-zinc-600 uppercase tracking-wider">Password</Label>
                  <a href="#" className="text-xs font-medium text-amber-600 hover:text-amber-700 transition-colors">Forgot password?</a>
                </div>
                <div className="relative">
                  <Input 
                    id="password" 
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••" 
                    className="h-12 px-4 bg-zinc-50/50 border-zinc-200 rounded-xl focus-visible:ring-amber-500 focus-visible:border-amber-500 transition-all shadow-sm pr-12"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-1 top-1 h-10 w-10 text-zinc-400 hover:text-zinc-600 rounded-lg"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </Button>
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox id="remember" className="border-zinc-300 text-amber-600 focus-visible:ring-amber-500 rounded-sm" />
              <Label htmlFor="remember" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-zinc-600">
                Remember me for 30 days
              </Label>
            </div>

            <Button className="w-full h-12 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl font-medium shadow-xl shadow-zinc-900/10 transition-all">
              Sign In
            </Button>
          </form>

          {/* RTL Hint */}
          <div className="mt-12 p-4 bg-amber-50 border border-amber-100 rounded-xl flex items-start gap-3">
            <div className="mt-0.5">
              <Globe className="w-4 h-4 text-amber-600" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-amber-900">Multilingual & RTL Support</h4>
              <p className="text-xs text-amber-700/80 mt-1 leading-relaxed">
                The interface fully supports Right-to-Left (RTL) layouts for Arabic and Kurdish languages. Try selecting them from the top right.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
