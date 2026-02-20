import { useState } from "react";
import { cn, shortenAddress } from "@/lib/utils";
import { Navigation } from "lucide-react";

export function openGoogleMaps(address: string) {
  const encodedAddress = encodeURIComponent(address);
  window.open(`https://www.google.com/maps/search/?api=1&query=${encodedAddress}`, '_blank');
}

function extractStreetName(address: string, addressName?: string | null): { primary: string; secondary: string | null } {
  if (addressName) {
    return { primary: addressName, secondary: address };
  }
  const parts = address.split(",");
  if (parts.length > 1) {
    return { primary: parts[0].trim(), secondary: address };
  }
  return { primary: address, secondary: null };
}

function formatArrivalTime(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

interface AddressCardProps {
  label: string;
  addressName?: string | null;
  address: string;
  iconId?: string | null;
  isCompleted?: boolean;
  showNavigate?: boolean;
  onNavigate?: () => void;
  variant?: "default" | "stop";
  position?: "first" | "middle" | "last" | "only";
  stepStatus?: "reached" | "final" | null;
  prevStepStatus?: "reached" | "final" | null;
  arrivalTime?: string;
  showCityOnly?: boolean;
  "data-testid"?: string;
}

export function AddressCard({
  label,
  addressName,
  address,
  isCompleted = false,
  showNavigate = false,
  onNavigate,
  variant = "default",
  position,
  stepStatus,
  prevStepStatus,
  arrivalTime,
  showCityOnly = false,
  "data-testid": testId,
}: AddressCardProps) {
  const [showTimestamp, setShowTimestamp] = useState(false);
  const isStop = variant === "stop";
  const { primary, secondary } = showCityOnly
    ? { primary: shortenAddress(address, addressName), secondary: null }
    : extractStreetName(address, addressName);

  const handleNavigate = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onNavigate) {
      onNavigate();
    } else {
      openGoogleMaps(address);
    }
  };

  const handleDotTap = (e: React.MouseEvent) => {
    if (stepStatus && arrivalTime) {
      e.stopPropagation();
      setShowTimestamp(prev => !prev);
    }
  };

  const isTimeline = position !== undefined;

  if (isTimeline) {
    const isFirst = position === "first" || position === "only";
    const isLast = position === "last" || position === "only";

    const dotColor = stepStatus === "reached"
      ? "bg-[#4285F4]"
      : stepStatus === "final"
        ? "bg-[#469542]"
        : isStop
          ? "bg-amber-500"
          : isFirst
            ? "bg-foreground"
            : isLast
              ? "border-2 border-foreground"
              : "bg-foreground";

    const topLineColor = stepStatus === "final"
      ? "bg-[#469542]"
      : stepStatus === "reached"
        ? "bg-[#4285F4]"
        : prevStepStatus === "reached"
          ? "bg-[#4285F4]"
          : prevStepStatus === "final"
            ? "bg-[#469542]"
            : "bg-border";

    const bottomLineColor = stepStatus === "reached"
      ? "bg-[#4285F4]"
      : stepStatus === "final"
        ? "bg-[#469542]"
        : "bg-border";

    const canTap = !!stepStatus && !!arrivalTime;

    return (
      <div className="flex gap-3" data-testid={testId}>
        <div className="flex flex-col items-center shrink-0 w-5 relative">
          {!isFirst && <div className={cn("w-0.5 flex-1 transition-colors duration-300", topLineColor)} />}
          {isFirst && <div className="flex-1" />}
          <div
            className={cn(
              "w-3 h-3 rounded-full shrink-0 my-0.5 transition-colors duration-300",
              canTap && "cursor-pointer w-4 h-4 -mx-0.5",
              dotColor
            )}
            onClick={handleDotTap}
          />
          {showTimestamp && arrivalTime && (
            <div
              className={cn(
                "absolute left-7 z-50 px-2.5 py-1 rounded-lg text-white text-[11px] font-semibold whitespace-nowrap shadow-lg animate-in fade-in zoom-in-95 duration-150",
                stepStatus === "final" ? "bg-[#469542]" : "bg-[#4285F4]"
              )}
              style={{ top: isFirst ? '0' : '50%', transform: isFirst ? 'none' : 'translateY(-50%)' }}
            >
              {formatArrivalTime(arrivalTime)}
            </div>
          )}
          {!isLast && <div className={cn("w-0.5 flex-1 transition-colors duration-300", bottomLineColor)} />}
          {isLast && <div className="flex-1" />}
        </div>
        <div className="flex-1 min-w-0 py-2">
          <span className={cn(
            "text-[11px] font-medium uppercase tracking-wider",
            isStop ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground"
          )}>
            {label}
          </span>
          <p className={cn("font-semibold text-[15px] truncate leading-tight", isCompleted && "line-through text-muted-foreground")}>
            {primary}
          </p>
          {secondary && (
            <p className={cn("text-xs text-muted-foreground truncate mt-0.5", isCompleted && "line-through")}>
              {secondary}
            </p>
          )}
        </div>
        {showNavigate && (
          <button
            onClick={handleNavigate}
            className="shrink-0 w-9 h-9 rounded-full bg-primary/10 dark:bg-primary/20 flex items-center justify-center self-center"
            data-testid={testId ? `${testId}-navigate` : undefined}
          >
            <Navigation className="h-4 w-4 text-primary" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className="border border-border rounded-[12px] p-3 flex items-center gap-3"
      data-testid={testId}
    >
      <div className={cn(
        "flex items-center justify-center w-3 h-3 rounded-full shrink-0",
        isStop ? "bg-amber-500" : "bg-foreground"
      )} />
      <div className="flex-1 min-w-0">
        <span className={cn(
          "text-[11px] font-medium uppercase tracking-wider",
          isStop ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground"
        )}>
          {label}
        </span>
        <p className={cn("font-semibold text-[15px] truncate leading-tight", isCompleted && "line-through text-muted-foreground")}>
          {primary}
        </p>
        {secondary && (
          <p className={cn("text-xs text-muted-foreground truncate mt-0.5", isCompleted && "line-through")}>
            {secondary}
          </p>
        )}
      </div>
      {showNavigate && (
        <button
          onClick={handleNavigate}
          className="shrink-0 w-9 h-9 rounded-full bg-primary/10 dark:bg-primary/20 flex items-center justify-center"
          data-testid={testId ? `${testId}-navigate` : undefined}
        >
          <Navigation className="h-4 w-4 text-primary" />
        </button>
      )}
    </div>
  );
}
