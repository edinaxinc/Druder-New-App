import { useState, useEffect, useCallback } from "react";
import { getQueuedMutations, QueuedMutation } from "@/lib/offline-queue";

let listeners: Array<() => void> = [];

export function notifyPendingActionsChanged() {
  listeners.forEach(fn => fn());
}

let failedSyncUrls: string[] = [];
let failedSyncListeners: Array<() => void> = [];

function notifyFailedSyncChanged() {
  failedSyncListeners.forEach(fn => fn());
}

export function usePendingActions() {
  const [queue, setQueue] = useState<QueuedMutation[]>([]);
  const [failedUrls, setFailedUrls] = useState<string[]>(failedSyncUrls);

  const refresh = useCallback(async () => {
    try {
      const items = await getQueuedMutations();
      setQueue(items);
    } catch {
      setQueue([]);
    }
  }, []);

  useEffect(() => {
    refresh();
    listeners.push(refresh);

    window.addEventListener("druder:offline-queued", refresh);
    window.addEventListener("druder:queue-changed", refresh);
    window.addEventListener("online", refresh);

    return () => {
      listeners = listeners.filter(fn => fn !== refresh);
      window.removeEventListener("druder:offline-queued", refresh);
      window.removeEventListener("druder:queue-changed", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [refresh]);

  useEffect(() => {
    const handleFailed = (e: Event) => {
      const urls = (e as CustomEvent<{ urls: string[] }>).detail?.urls ?? [];
      failedSyncUrls = [...failedSyncUrls, ...urls];
      setFailedUrls([...failedSyncUrls]);
      notifyFailedSyncChanged();
    };
    const handleSucceeded = () => {
      failedSyncUrls = [];
      setFailedUrls([]);
      notifyFailedSyncChanged();
    };
    const handleRetry = () => {
      failedSyncUrls = [];
      setFailedUrls([]);
      notifyFailedSyncChanged();
    };

    const refreshFailed = () => setFailedUrls([...failedSyncUrls]);
    failedSyncListeners.push(refreshFailed);

    window.addEventListener("druder:sync-failed", handleFailed);
    window.addEventListener("druder:sync-succeeded", handleSucceeded);
    window.addEventListener("druder:retry-sync", handleRetry);

    return () => {
      failedSyncListeners = failedSyncListeners.filter(fn => fn !== refreshFailed);
      window.removeEventListener("druder:sync-failed", handleFailed);
      window.removeEventListener("druder:sync-succeeded", handleSucceeded);
      window.removeEventListener("druder:retry-sync", handleRetry);
    };
  }, []);

  const pendingUrls = queue.map(q => q.url);

  function hasPendingForUrl(urlPattern: string): boolean {
    return pendingUrls.some(u => u.includes(urlPattern));
  }

  function hasPendingForRouteId(routeId: string): boolean {
    return pendingUrls.some(u => u.includes(`/routes/${routeId}`));
  }

  function hasPendingForRideHistoryId(rideId: string): boolean {
    return pendingUrls.some(u => u.includes(`/ride-history/${rideId}`));
  }

  function hasSyncFailedForRouteId(routeId: string): boolean {
    return failedUrls.some(u => u.includes(`/routes/${routeId}`));
  }

  function hasSyncFailedForRideHistoryId(rideId: string): boolean {
    return failedUrls.some(u => u.includes(`/ride-history/${rideId}`));
  }

  return {
    queue,
    pendingCount: queue.length,
    hasPendingForUrl,
    hasPendingForRouteId,
    hasPendingForRideHistoryId,
    hasSyncFailedForRouteId,
    hasSyncFailedForRideHistoryId,
  };
}
