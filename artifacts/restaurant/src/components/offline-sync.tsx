import { useQueryClient } from "@tanstack/react-query";
import { getListOrdersQueryKey } from "@workspace/api-client-react";
import { useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLanguage } from "@/hooks/use-language";
import { useToast } from "@/hooks/use-toast";
import { flushQueuedOrderStatusUpdates, getQueuedOrderStatusCount } from "@/lib/offline-queue";

export function OfflineSync() {
  const { token } = useAuth();
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  useEffect(() => {
    let isSyncing = false;

    const sync = async () => {
      if (!navigator.onLine || isSyncing || getQueuedOrderStatusCount() === 0) return;
      isSyncing = true;
      const synced = await flushQueuedOrderStatusUpdates(token);
      isSyncing = false;

      if (synced > 0) {
        queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() });
        toast({ title: t("Offline changes synced"), description: `${synced}` });
      }
    };

    window.addEventListener("online", sync);
    sync();

    return () => window.removeEventListener("online", sync);
  }, [queryClient, t, toast, token]);

  return null;
}
