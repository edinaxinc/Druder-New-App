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
    const permanentFailureDetails: string[] = [];
    const permanentFailureUrls: string[] = [];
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
          permanentFailureDetails.push(detail);
          permanentFailureUrls.push(req.url);
        }

        await removeQueuedMutation(req.id);
      } catch {
        if (gotServerResponse) {
          await removeQueuedMutation(req.id);
          permanentFailureDetails.push(`${req.method} ${req.url} → parse error`);
          permanentFailureUrls.push(req.url);
        } else {
          transientFailed++;
        }
      }
    }

    queryClient.invalidateQueries();

    if (permanentFailureUrls.length > 0) {
      window.dispatchEvent(new CustomEvent("druder:sync-failed", { detail: { urls: permanentFailureUrls } }));
    }

    if (succeeded > 0) {
      toast({
        title: `Synced ${succeeded} action${succeeded > 1 ? "s" : ""} successfully`,
      });
      window.dispatchEvent(new Event("druder:sync-succeeded"));
    }
    if (permanentFailureDetails.length > 0) {
      toast({
        title: `${permanentFailureDetails.length} action${permanentFailureDetails.length > 1 ? "s" : ""} could not sync`,
        description: permanentFailureDetails.slice(0, 3).join("\n"),
        variant: "destructive",
      });
    }
    if (transientFailed > 0) {
      toast({
        title: `${transientFailed} action${transientFailed > 1 ? "s" : ""} kept for retry`,
        description: "Will retry automatically when you reconnect.",
      });
    }
  }, [toast]);

  useEffect(() => {
    const handler = () => replayQueue();
    window.addEventListener("druder:retry-sync", handler);
    return () => window.removeEventListener("druder:retry-sync", handler);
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
