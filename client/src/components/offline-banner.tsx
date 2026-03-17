import { WifiOff } from "lucide-react";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { cn } from "@/lib/utils";

export function OfflineBanner() {
  const { isOnline } = useNetworkStatus();

  return (
    <div
      className={cn(
        "fixed top-0 left-1/2 -translate-x-1/2 z-[9999] flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold shadow-lg transition-all duration-300",
        "bg-gray-900 text-white dark:bg-white dark:text-gray-900",
        isOnline
          ? "opacity-0 -translate-y-12 pointer-events-none"
          : "opacity-100 translate-y-3 pointer-events-auto"
      )}
      role="status"
      aria-live="polite"
      data-testid="offline-banner"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>No internet connection</span>
    </div>
  );
}
