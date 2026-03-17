import { useEffect, useCallback } from "react";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { getQueuedMutations, removeQueuedMutation } from "@/lib/offline-queue";

export function useOfflineSync() {
  const { toast } = useToast();

  const replayQueue = useCallback(async () => {
    let queued: Awaited<ReturnType<typeof getQueuedMutations>>;
    try {
      queued = await getQueuedMutations();
    } catch {
      return;
    }
    if (queued.length === 0) return;

    toast({
      title: `Syncing ${queued.length} offline action${queued.length > 1 ? "s" : ""}…`,
    });

    let succeeded = 0;
    let failed = 0;

    for (const req of queued) {
      try {
        const res = await fetch(req.url, {
          method: req.method,
          headers: req.data ? { "Content-Type": "application/json" } : {},
          body: req.data ? JSON.stringify(req.data) : undefined,
          credentials: "include",
        });
        if (res.ok) {
          await removeQueuedMutation(req.id);
          succeeded++;
        } else {
          failed++;
        }
      } catch {
        failed++;
      }
    }

    if (succeeded > 0) {
      queryClient.invalidateQueries();
      toast({
        title: `Synced ${succeeded} action${succeeded > 1 ? "s" : ""} successfully`,
      });
    }
    if (failed > 0) {
      toast({
        title: `${failed} action${failed > 1 ? "s" : ""} failed to sync`,
        description: "Please check your data and try again.",
        variant: "destructive",
      });
    }
  }, [toast]);

  useEffect(() => {
    const handler = () => {
      toast({
        title: "Saved offline",
        description: "This action will sync automatically when you reconnect.",
      });
    };
    window.addEventListener("druder:offline-queued", handler);
    return () => window.removeEventListener("druder:offline-queued", handler);
  }, [toast]);

  useEffect(() => {
    window.addEventListener("online", replayQueue);
    return () => window.removeEventListener("online", replayQueue);
  }, [replayQueue]);

  useEffect(() => {
    if (navigator.onLine) {
      replayQueue();
    }
  }, [replayQueue]);
}
