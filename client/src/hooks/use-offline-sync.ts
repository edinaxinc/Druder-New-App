import { useEffect, useCallback } from "react";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { getQueuedMutations, removeQueuedMutation } from "@/lib/offline-queue";

let globalRetrySync: (() => void) | null = null;

export function getGlobalRetrySync() {
  return globalRetrySync;
}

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
    const permanentFailures: string[] = [];
    let transientFailed = 0;

    for (const req of queued) {
      let gotServerResponse = false;
      try {
        const res = await fetch(req.url, {
          method: req.method,
          headers: req.data ? { "Content-Type": "application/json" } : {},
          body: req.data ? JSON.stringify(req.data) : undefined,
          credentials: "include",
        });
        gotServerResponse = true;

        if (res.ok) {
          succeeded++;
        } else {
          let detail = `${req.method} ${req.url} → ${res.status}`;
          try {
            const body = await res.json();
            if (body?.message) detail = body.message;
          } catch {}
          permanentFailures.push(detail);
        }

        await removeQueuedMutation(req.id);
      } catch {
        if (gotServerResponse) {
          await removeQueuedMutation(req.id);
          permanentFailures.push(`${req.method} ${req.url} → parse error`);
        } else {
          transientFailed++;
        }
      }
    }

    queryClient.invalidateQueries();

    if (succeeded > 0) {
      toast({
        title: `Synced ${succeeded} action${succeeded > 1 ? "s" : ""} successfully`,
      });
    }
    if (permanentFailures.length > 0) {
      toast({
        title: `${permanentFailures.length} action${permanentFailures.length > 1 ? "s" : ""} could not sync`,
        description: permanentFailures.slice(0, 3).join("\n"),
        variant: "destructive",
      });
    }
    if (transientFailed > 0) {
      toast({
        title: `${transientFailed} action${transientFailed > 1 ? "s" : ""} kept for retry`,
        description: "Will retry automatically when you reconnect. Tap the sync icon in settings to retry now.",
      });
    }
  }, [toast]);

  useEffect(() => {
    globalRetrySync = replayQueue;
    return () => {
      globalRetrySync = null;
    };
  }, [replayQueue]);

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

  return { replayQueue };
}
