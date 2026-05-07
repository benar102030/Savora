import { useState, FormEvent } from "react";
import { BackgroundColorPicker } from "@/components/background-color-picker";
import { useAuth } from "@/hooks/use-auth";
import { useLanguage, type Language } from "@/hooks/use-language";
import {
  ArrowRight,
  ChefHat,
  ConciergeBell,
  Eye,
  EyeOff,
  Languages,
  LayoutDashboard,
  Loader2,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  UserRound,
  UtensilsCrossed,
} from "lucide-react";
import { useLocation } from "wouter";

export default function LoginPage() {
  const { login } = useAuth();
  const { t, language, setLanguage, isRtl } = useLanguage();
  const [, navigate] = useLocation();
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

    if (!res.success) {
      setError(t("Invalid username or password"));
      return;
    }

    if (res.role === "admin") {
      navigate("/admin");
      return;
    }

    if (res.role === "kitchen") {
      navigate("/kitchen");
      return;
    }

    navigate("/employee");
  }

  const langs: { value: Language; label: string }[] = [
    { value: "ku", label: "کوردی" },
    { value: "ar", label: "العربية" },
    { value: "en", label: "EN" },
  ];

  const modules = [
    { label: t("Dashboard"), icon: LayoutDashboard, tone: "#f59e0b" },
    { label: t("Kitchen Panel"), icon: ChefHat, tone: "#10b981" },
    { label: t("Waiter Panel"), icon: ConciergeBell, tone: "#f472b6" },
    { label: t("Menu Items"), icon: UtensilsCrossed, tone: "#60a5fa" },
  ];

  return (
    <main className="app-shell min-h-screen overflow-hidden" dir={isRtl ? "rtl" : "ltr"}>
      <div className="relative min-h-screen px-4 py-5 sm:px-6 lg:px-8">
        <div className="animate-grid-drift absolute inset-0 opacity-[.06]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,.95) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.95) 1px, transparent 1px)",
            backgroundSize: "52px 52px",
          }}
        />

        <header className="animate-settle-in relative z-10 mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/savora-logo.jpg"
              alt="Savora logo"
              className="animate-float-soft h-11 w-11 rounded-lg object-cover ring-1 ring-white/15"
            />
            <div>
              <div className="font-serif text-xl font-semibold leading-none text-white">Savora</div>
              <div className="mt-1 text-[10px] font-bold uppercase text-amber-200/65">Restaurant OS</div>
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/[.055] p-1 shadow-xl shadow-black/20 backdrop-blur-xl">
            <Languages className="mx-2 hidden h-4 w-4 text-white/35 sm:block" />
            <BackgroundColorPicker />
            {langs.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setLanguage(item.value)}
                className="rounded-md px-3 py-1.5 text-xs font-black transition"
                style={language === item.value
                  ? { background: "linear-gradient(135deg, #f59e0b, #10b981)", color: "#fff" }
                  : { color: "rgba(255,255,255,.45)" }}
              >
                {item.label}
              </button>
            ))}
          </div>
        </header>

        <section className="relative z-10 mx-auto grid min-h-[calc(100vh-88px)] max-w-7xl items-center gap-8 py-8 lg:grid-cols-[1fr_460px] xl:grid-cols-[1fr_500px]">
          <div className="hidden lg:block">
            <div className="animate-fade-lift mb-7 inline-flex items-center gap-2 rounded-lg border border-amber-200/18 bg-amber-200/10 px-3 py-2 text-xs font-black text-amber-100">
              <Sparkles className="h-4 w-4" />
              {t("Smart restaurant ordering system")}
            </div>

            <div className="mt-10 grid max-w-2xl grid-cols-2 gap-3">
              {modules.map((item, index) => (
                <div key={item.label} className="animate-fade-lift group rounded-lg border border-white/10 bg-white/[.045] p-4 shadow-2xl shadow-black/20 transition duration-300 hover:-translate-y-1 hover:scale-[1.015] hover:bg-white/[.07]"
                  style={{ animationDelay: `${180 + index * 70}ms` }}>
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg border"
                      style={{ color: item.tone, borderColor: `${item.tone}45`, background: `${item.tone}18` }}>
                      <item.icon className="animate-icon-pop h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-black text-white">{item.label}</div>
                      <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-white/8">
                        <div className="animate-breathe h-full rounded-full" style={{ width: "68%", background: item.tone }} />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="animate-fade-lift mt-10 overflow-hidden rounded-lg border border-white/10 bg-black/20 shadow-2xl shadow-black/25 backdrop-blur-xl" style={{ animationDelay: "520ms" }}>
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                <div>
                  <div className="text-sm font-black text-white">{t("Live floor overview")}</div>
                  <div className="mt-1 text-xs text-white/38">{t("Today")} · {t("Active Orders")}</div>
                </div>
                <div className="rounded-md border border-emerald-300/20 bg-emerald-300/10 px-2.5 py-1 text-xs font-black text-emerald-200">
                  {t("Active")}
                </div>
              </div>
              <div className="h-px bg-gradient-to-r from-transparent via-amber-300/70 to-transparent animate-glow-line" />
              <div className="grid grid-cols-3 gap-px bg-white/10">
                {[
                  [t("Today's Revenue"), "1,245,000 IQD"],
                  [t("Active Orders"), "18"],
                  [t("Low Stock"), "4"],
                ].map(([label, value]) => (
                  <div key={label} className="bg-[#0d1512]/95 p-5">
                    <div className="text-xs text-white/40">{label}</div>
                    <div className="mt-2 text-xl font-black text-white">{value}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mx-auto w-full max-w-[460px]">
            <div className="mb-7 text-center lg:hidden">
              <img
                src="/savora-logo.jpg"
                alt="Savora logo"
                className="animate-float-soft mx-auto h-20 w-20 rounded-lg object-cover ring-1 ring-white/15"
              />
              <h1 className="mt-4 font-serif text-3xl font-semibold text-white">Savora</h1>
              <p className="mt-2 text-sm text-white/45">{t("Smart restaurant ordering system")}</p>
            </div>

            <div className="animated-border animate-fade-lift relative overflow-hidden rounded-lg border border-white/12 bg-white/[.07] p-1 shadow-2xl shadow-black/40 backdrop-blur-2xl">
              <div className="animate-quiet-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/10 to-transparent" />
              <div className="rounded-md border border-white/8 bg-[#08110f]/80 p-6 sm:p-8">
                <div className="mb-7 flex items-start justify-between gap-4">
                  <div>
                    <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg border border-amber-300/20 bg-amber-300/10 text-amber-200">
                      <LockKeyhole className="animate-icon-pop h-5 w-5" />
                    </div>
                    <h2 className="text-3xl font-black text-white">{t("Sign in")}</h2>
                    <p className="mt-2 text-sm leading-6 text-white/45">
                      {t("Enter your credentials to continue")}
                    </p>
                  </div>
                  <div className="hidden rounded-lg border border-white/10 bg-white/[.04] px-3 py-2 text-right sm:block">
                    <div className="text-[10px] font-bold uppercase text-white/30">Secure</div>
                    <div className="mt-1 text-xs font-black text-emerald-200">{t("Full access")}</div>
                  </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="animate-fade-lift" style={{ animationDelay: "120ms" }}>
                  <Field
                    label={t("Username")}
                    icon={<UserRound className="h-4 w-4" />}
                    isRtl={isRtl}
                  >
                    <input
                      type="text"
                      value={username}
                      onChange={(event) => setUsername(event.target.value)}
                      placeholder={t("Enter username")}
                      autoComplete="username"
                      required
                      className={`h-12 w-full rounded-lg border border-white/10 bg-white/[.055] text-sm text-white outline-none transition placeholder:text-white/22 focus:border-amber-300/55 focus:ring-4 focus:ring-amber-300/10 ${isRtl ? "pr-11 pl-4" : "pl-11 pr-4"}`}
                    />
                  </Field>
                  </div>

                  <div className="animate-fade-lift" style={{ animationDelay: "210ms" }}>
                  <Field
                    label={t("Password")}
                    icon={<LockKeyhole className="h-4 w-4" />}
                    isRtl={isRtl}
                  >
                    <input
                      type={showPw ? "text" : "password"}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder={t("Enter password")}
                      autoComplete="current-password"
                      required
                      className={`h-12 w-full rounded-lg border border-white/10 bg-white/[.055] text-sm text-white outline-none transition placeholder:text-white/22 focus:border-amber-300/55 focus:ring-4 focus:ring-amber-300/10 ${isRtl ? "pr-11 pl-12" : "pl-11 pr-12"}`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((value) => !value)}
                      className={`absolute top-1/2 -translate-y-1/2 rounded-md p-2 text-white/35 transition hover:bg-white/10 hover:text-white ${isRtl ? "left-2" : "right-2"}`}
                      aria-label={showPw ? "Hide password" : "Show password"}
                    >
                      {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </Field>
                  </div>

                  {error && (
                    <div className="rounded-lg border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm font-medium text-red-200">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="group relative flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-lg bg-[linear-gradient(135deg,#f59e0b,#10b981)] text-sm font-black text-white shadow-xl shadow-amber-950/25 transition hover:-translate-y-0.5 hover:shadow-2xl hover:shadow-amber-950/35 disabled:translate-y-0 disabled:opacity-60"
                  >
                    <span className="animate-press-shine pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-white/20" />
                    {loading ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <>
                        {t("Sign in")}
                        <ArrowRight className={`animate-micro-wiggle h-4 w-4 transition group-hover:translate-x-1 ${isRtl ? "rotate-180 group-hover:-translate-x-1" : ""}`} />
                      </>
                    )}
                  </button>
                </form>

                <div className="mt-6 rounded-lg border border-white/10 bg-white/[.035] px-4 py-3 text-center text-xs leading-5 text-white/35">
                  {t("Contact your admin to get login credentials")}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

function Field({
  label,
  icon,
  isRtl,
  children,
}: {
  label: string;
  icon: React.ReactNode;
  isRtl: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <label className="text-xs font-black uppercase text-white/42">{label}</label>
      <div className="relative">
        <div className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-white/30 ${isRtl ? "right-4" : "left-4"}`}>
          {icon}
        </div>
        {children}
      </div>
    </div>
  );
}
