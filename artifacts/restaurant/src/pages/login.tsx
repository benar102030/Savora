import { useState, FormEvent } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLanguage, type Language } from "@/hooks/use-language";
import { Eye, EyeOff, UtensilsCrossed, Loader2, ShieldCheck } from "lucide-react";

export default function LoginPage() {
  const { login } = useAuth();
  const { t, language, setLanguage, isRtl } = useLanguage();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await login(username, password);
    setLoading(false);
    if (!res.success) setError(t("Invalid username or password"));
  }

  const langs: { value: Language; label: string }[] = [
    { value: "ku", label: "کوردی" },
    { value: "ar", label: "عربی" },
    { value: "en", label: "EN" },
  ];

  const roles = [
    { label: "Admin",   sub: t("Full access"),    icon: "⚡", accent: "#f59e0b" },
    { label: "Kitchen", sub: t("Kitchen panel"),   icon: "🍳", accent: "#3b82f6" },
    { label: "Waiter",  sub: t("Orders view"),     icon: "🛎️", accent: "#22c55e" },
  ];

  return (
    <div className="min-h-screen flex" dir={isRtl ? "rtl" : "ltr"}
      style={{ background: "linear-gradient(160deg, #04080f 0%, #07101e 50%, #030710 100%)" }}>

      {/* ── Left branding panel ─────────────────────── */}
      <div className="hidden lg:flex lg:w-[52%] relative flex-col items-center justify-center overflow-hidden">

        {/* Radial glows */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute w-[600px] h-[600px] rounded-full"
            style={{ top: "20%", left: "5%", background: "radial-gradient(circle, rgba(245,158,11,.12) 0%, transparent 70%)", filter: "blur(40px)" }} />
          <div className="absolute w-[400px] h-[400px] rounded-full"
            style={{ bottom: "10%", right: "10%", background: "radial-gradient(circle, rgba(59,130,246,.08) 0%, transparent 70%)", filter: "blur(40px)" }} />
        </div>

        {/* Subtle grid */}
        <div className="absolute inset-0 opacity-[.03]"
          style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.5) 1px, transparent 1px)", backgroundSize: "40px 40px" }} />

        <div className="relative z-10 flex flex-col items-center gap-10 px-16 text-center max-w-xl">
          {/* Logo */}
          <div className="relative">
            <div className="w-28 h-28 rounded-3xl flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)", boxShadow: "0 0 60px rgba(245,158,11,.4), 0 20px 40px rgba(0,0,0,.5)" }}>
              <UtensilsCrossed className="w-14 h-14 text-white" />
            </div>
            <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-xl flex items-center justify-center"
              style={{ background: "#22c55e", boxShadow: "0 0 12px rgba(34,197,94,.6)" }}>
              <ShieldCheck className="w-4 h-4 text-white" />
            </div>
          </div>

          <div>
            <h1 className="text-5xl font-black mb-3" style={{ color: "#fff", letterSpacing: "-0.03em" }}>
              QR <span style={{ background: "linear-gradient(135deg, #f59e0b, #fbbf24)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>مطعم</span>
            </h1>
            <p className="text-lg leading-relaxed" style={{ color: "rgba(255,255,255,.4)" }}>
              {t("Smart restaurant ordering system")}
            </p>
          </div>

          {/* Role cards */}
          <div className="flex gap-3 w-full">
            {roles.map(r => (
              <div key={r.label} className="flex-1 rounded-2xl p-4 flex flex-col items-center gap-2 transition-all duration-300 hover:scale-105"
                style={{ background: "rgba(255,255,255,.04)", border: "1px solid rgba(255,255,255,.07)" }}>
                <div className="text-2xl">{r.icon}</div>
                <div className="text-sm font-bold" style={{ color: r.accent }}>{r.label}</div>
                <div className="text-[10px] text-center leading-tight" style={{ color: "rgba(255,255,255,.3)" }}>{r.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right login panel ───────────────────────── */}
      <div className="flex-1 flex flex-col items-center justify-center relative px-6 py-12">

        {/* Glow behind form */}
        <div className="absolute pointer-events-none"
          style={{ width: 400, height: 400, top: "50%", left: "50%", transform: "translate(-50%,-50%)", background: "radial-gradient(circle, rgba(245,158,11,.06) 0%, transparent 70%)", filter: "blur(40px)" }} />

        {/* Language switcher */}
        <div className={`absolute top-6 ${isRtl ? "left-6" : "right-6"} flex gap-1 p-1 rounded-xl`}
          style={{ background: "rgba(255,255,255,.05)", border: "1px solid rgba(255,255,255,.08)" }}>
          {langs.map(l => (
            <button key={l.value} onClick={() => setLanguage(l.value)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200"
              style={language === l.value ? { background: "rgba(245,158,11,.2)", color: "#f59e0b" } : { color: "rgba(255,255,255,.35)" }}>
              {l.label}
            </button>
          ))}
        </div>

        {/* Mobile logo */}
        <div className="lg:hidden flex flex-col items-center gap-4 mb-10">
          <div className="w-20 h-20 rounded-3xl flex items-center justify-center"
            style={{ background: "linear-gradient(135deg, #f59e0b, #d97706)", boxShadow: "0 0 40px rgba(245,158,11,.4)" }}>
            <UtensilsCrossed className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-black text-white">QR مطعم</h1>
        </div>

        {/* Form card */}
        <div className="w-full max-w-sm relative z-10">
          <div className="rounded-3xl p-8"
            style={{ background: "rgba(255,255,255,.03)", border: "1px solid rgba(255,255,255,.08)", backdropFilter: "blur(20px)", boxShadow: "0 24px 64px rgba(0,0,0,.5)" }}>

            <div className="mb-8">
              <h2 className="text-3xl font-bold text-white mb-2" style={{ letterSpacing: "-0.02em" }}>
                {t("Sign in")}
              </h2>
              <p className="text-sm" style={{ color: "rgba(255,255,255,.35)" }}>
                {t("Enter your credentials to continue")}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Username */}
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: "rgba(255,255,255,.4)" }}>
                  {t("Username")}
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder={t("Enter username")}
                  autoComplete="username"
                  required
                  className="w-full px-4 py-3.5 rounded-2xl text-white placeholder-slate-600 transition-all duration-200 outline-none"
                  style={{
                    background: "rgba(255,255,255,.06)",
                    border: "1px solid rgba(255,255,255,.1)",
                    fontSize: "0.9375rem",
                  }}
                  onFocus={e => { e.currentTarget.style.borderColor = "rgba(245,158,11,.5)"; e.currentTarget.style.boxShadow = "0 0 0 3px rgba(245,158,11,.1)"; }}
                  onBlur={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,.1)"; e.currentTarget.style.boxShadow = "none"; }}
                />
              </div>

              {/* Password */}
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: "rgba(255,255,255,.4)" }}>
                  {t("Password")}
                </label>
                <div className="relative">
                  <input
                    type={showPw ? "text" : "password"}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder={t("Enter password")}
                    autoComplete="current-password"
                    required
                    className="w-full px-4 py-3.5 rounded-2xl text-white placeholder-slate-600 transition-all duration-200 outline-none"
                    style={{
                      background: "rgba(255,255,255,.06)",
                      border: "1px solid rgba(255,255,255,.1)",
                      fontSize: "0.9375rem",
                      paddingInlineEnd: "3rem",
                    }}
                    onFocus={e => { e.currentTarget.style.borderColor = "rgba(245,158,11,.5)"; e.currentTarget.style.boxShadow = "0 0 0 3px rgba(245,158,11,.1)"; }}
                    onBlur={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,.1)"; e.currentTarget.style.boxShadow = "none"; }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(v => !v)}
                    className="absolute inset-y-0 end-0 flex items-center px-4 transition-colors"
                    style={{ color: "rgba(255,255,255,.25)" }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = "rgba(255,255,255,.7)"; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = "rgba(255,255,255,.25)"; }}
                  >
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Error */}
              {error && (
                <div className="px-4 py-3 rounded-2xl text-sm"
                  style={{ background: "rgba(239,68,68,.1)", border: "1px solid rgba(239,68,68,.2)", color: "#f87171" }}>
                  {error}
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 rounded-2xl font-bold text-base transition-all duration-200 flex items-center justify-center gap-2 mt-2"
                style={{
                  background: loading ? "rgba(245,158,11,.5)" : "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
                  color: "#fff",
                  boxShadow: loading ? "none" : "0 8px 24px rgba(245,158,11,.35)",
                  transform: loading ? "scale(.98)" : "scale(1)",
                }}
                onMouseEnter={e => { if (!loading) (e.currentTarget as HTMLElement).style.boxShadow = "0 12px 32px rgba(245,158,11,.5)"; }}
                onMouseLeave={e => { if (!loading) (e.currentTarget as HTMLElement).style.boxShadow = "0 8px 24px rgba(245,158,11,.35)"; }}
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : t("Sign in")}
              </button>
            </form>

            <p className="text-center text-xs mt-6" style={{ color: "rgba(255,255,255,.2)" }}>
              {t("Contact your admin to get login credentials")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
