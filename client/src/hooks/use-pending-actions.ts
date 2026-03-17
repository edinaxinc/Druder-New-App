import { useState, useEffect, useCallback } from "react";
import { getQueuedMutations, QueuedMutation } from "@/lib/offline-queue";

let listeners: Array<() => void> = [];

export function notifyPendingActionsChanged() {
  listeners.forEach(fn => fn());
}

export function usePendingActions() {
  const [queue, setQueue] = useState<QueuedMutation[]>([]);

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

  return {
    queue,
    pendingCount: queue.length,
    hasPendingForUrl,
    hasPendingForRouteId,
    hasPendingForRideHistoryId,
  };
}
