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
    const failedDetails: string[] = [];

    for (const req of queued) {
      try {
        const res = await fetch(req.url, {
          method: req.method,
          headers: req.data ? { "Content-Type": "application/json" } : {},
          body: req.data ? JSON.stringify(req.data) : undefined,
          credentials: "include",
        });
        if (res.ok) {
          succeeded++;
        } else {
          let detail = `${req.method} ${req.url} → ${res.status}`;
          try {
            const body = await res.json();
            if (body?.message) detail = body.message;
          } catch {}
          failedDetails.push(detail);
        }
      } catch (err: any) {
        failedDetails.push(`${req.method} ${req.url} → ${err?.message || "network error"}`);
      }
      await removeQueuedMutation(req.id);
    }

    queryClient.invalidateQueries();

    if (succeeded > 0) {
      toast({
        title: `Synced ${succeeded} action${succeeded > 1 ? "s" : ""} successfully`,
      });
    }
    if (failedDetails.length > 0) {
      toast({
        title: `${failedDetails.length} action${failedDetails.length > 1 ? "s" : ""} could not sync`,
        description: failedDetails.slice(0, 3).join("\n"),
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
