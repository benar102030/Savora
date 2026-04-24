import { ReactNode } from "react";
import { useLanguage, type Language } from "@/hooks/use-language";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Link } from "wouter";

export function CustomerLayout({ children, showLangSwitcher = true }: { children: ReactNode; showLangSwitcher?: boolean }) {
  const { language, setLanguage, isRtl } = useLanguage();

  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex flex-col" dir={isRtl ? "rtl" : "ltr"}>
      {showLangSwitcher && (
        <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border/40 shrink-0">
          <div className="container max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
            <Link href="/" className="font-bold text-lg text-primary tracking-tight">QR Menu</Link>
            <Select value={language} onValueChange={(val: string) => setLanguage(val as Language)}>
              <SelectTrigger className="w-[110px] h-8 text-xs border-muted">
                <SelectValue placeholder="Language" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="ar">العربية</SelectItem>
                <SelectItem value="ku">کوردی</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </header>
      )}
      <main className="flex-1 container max-w-4xl mx-auto w-full pb-24">
        {children}
      </main>
    </div>
  );
}
