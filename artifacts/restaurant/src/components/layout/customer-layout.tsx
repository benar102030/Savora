import { ReactNode } from "react";
import { useLanguage, type Language } from "@/hooks/use-language";

const langs: { value: Language; label: string }[] = [
  { value: "ku", label: "کوردی" },
  { value: "ar", label: "عربی" },
  { value: "en", label: "EN" },
];

export function CustomerLayout({ children, showLangSwitcher = true }: { children: ReactNode; showLangSwitcher?: boolean }) {
  const { language, setLanguage, isRtl } = useLanguage();

  return (
    <div className="min-h-[100dvh] flex flex-col" dir={isRtl ? "rtl" : "ltr"}
      style={{ background: "hsl(var(--background))", color: "hsl(var(--foreground))" }}>

      {showLangSwitcher && (
        <header className="sticky top-0 z-50 shrink-0 px-4 py-2.5"
          style={{
            background: "hsl(var(--background) / 0.95)",
            backdropFilter: "blur(16px)",
            borderBottom: "1px solid hsl(var(--border))",
          }}>
          <div className="max-w-4xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-xl flex items-center justify-center text-sm"
                style={{ background: "linear-gradient(135deg, #f59e0b, #d97706)" }}>
                🍽️
              </div>
              <span className="font-bold text-sm" style={{ color: "hsl(var(--foreground))" }}>QR مطعم</span>
            </div>
            <div className="flex gap-1 p-1 rounded-xl"
              style={{ background: "hsl(var(--muted))", border: "1px solid hsl(var(--border))" }}>
              {langs.map(l => (
                <button key={l.value} onClick={() => setLanguage(l.value)}
                  className="px-2.5 py-1 rounded-lg text-xs font-medium transition-all duration-200"
                  style={language === l.value ? {
                    background: "linear-gradient(135deg, #f59e0b, #d97706)",
                    color: "#fff",
                  } : {
                    color: "hsl(var(--muted-foreground))",
                  }}>
                  {l.label}
                </button>
              ))}
            </div>
          </div>
        </header>
      )}

      <main className="flex-1 max-w-4xl mx-auto w-full">
        {children}
      </main>
    </div>
  );
}
