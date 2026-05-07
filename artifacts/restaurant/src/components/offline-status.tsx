import { WifiOff } from "lucide-react";
import { useEffect, useState } from "react";
import { useLanguage } from "@/hooks/use-language";

export function OfflineStatus() {
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const { t } = useLanguage();

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="fixed inset-x-0 top-0 z-[100] flex justify-center px-3 pt-3 pointer-events-none">
      <div
        className="pointer-events-auto flex max-w-[calc(100vw-24px)] items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium shadow-lg"
        style={{
          background: "rgba(15,23,42,.96)",
          borderColor: "rgba(245,158,11,.35)",
          color: "#f8fafc",
        }}
      >
        <WifiOff className="h-4 w-4 shrink-0" style={{ color: "#f59e0b" }} />
        <span>{t("Offline mode active")}</span>
      </div>
    </div>
  );
}
