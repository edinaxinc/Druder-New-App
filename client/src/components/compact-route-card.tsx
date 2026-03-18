import { Route } from "@shared/schema";
import { Badge } from "@/components/ui/badge";
import { cn, formatTime, shortenAddress } from "@/lib/utils";
import { Clock, Repeat, Check, RotateCcw, DollarSign, Gavel, WifiOff, RefreshCw } from "lucide-react";
import carImage from "@assets/ChatGPT_Image_Feb_4,_2026,_10_43_00_PM_1770588622403.png";

interface CompactRouteCardProps {
  route: Route;
  onClick: () => void;
  showAssignmentStatus?: boolean;
  showCompletedStatus?: boolean;
  clientColors?: string[];
  displayLabel?: string;
  hasRateOverride?: boolean;
  bidCount?: number;
  projectedPrice?: number;
  hasPendingSync?: boolean;
  hasSyncFailed?: boolean;
}

function ColorStripe({ colors }: { colors: string[] }) {
  if (colors.length === 0) return null;
  const bg = colors.length === 1
    ? colors[0]
    : `linear-gradient(to bottom, ${colors.map((c, i) => `${c} ${(i / colors.length) * 100}%, ${c} ${((i + 1) / colors.length) * 100}%`).join(', ')})`;
  return (
    <div
      className="absolute left-0 top-0 bottom-0 w-1.5 rounded-l-[20px]"
      style={{ background: bg }}
    />
  );
}

export function CompactRouteCard({ 
  route, 
  onClick, 
  showAssignmentStatus = false,
  showCompletedStatus = false,
  clientColors = [],
  displayLabel,
  hasRateOverride = false,
  bidCount,
  projectedPrice,
  hasPendingSync = false,
  hasSyncFailed = false,
}: CompactRouteCardProps) {
  const isCompleted = route.isCompleted;
  const isDisabled = route.isDisabled;
  const isRecurring = !route.isOneTime;
  
  const fromCity = shortenAddress(route.fromAddress);
  const toCity = shortenAddress(route.toAddress);
  
  const stopsCount = route.stops?.length || 0;
  
  const clientNames = displayLabel || route.clientNames?.filter((n): n is string => !!n).join(", ");
  
  const hasColors = clientColors.length > 0;
  
  return (
    <div 
      className={cn(
        "rounded-[20px] hover-elevate active-elevate-2 cursor-pointer relative overflow-hidden",
        "bg-muted/50 dark:bg-muted/30",
        "shadow-sm",
        isDisabled && "opacity-50",
        isCompleted && "bg-green-500/5"
      )}
      onClick={onClick}
      data-testid={`compact-route-${route.id}`}
    >
      <ColorStripe colors={clientColors} />
      <div className={cn("flex gap-4 items-start p-4", hasColors && "pl-5")}>
      <div className="shrink-0 w-[72px] h-[72px] rounded-[10px] bg-muted dark:bg-muted/50 flex items-center justify-center overflow-hidden">
        <img 
          src={carImage} 
          alt="" 
          className="w-[64px] h-[64px] object-contain pointer-events-none"
        />
      </div>

      <div className="flex-1 min-w-0 flex flex-col gap-1.5">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white dark:bg-card border border-border/60 rounded-lg">
            <Clock className="h-3.5 w-3.5 text-foreground/70" />
            <span className="text-sm font-medium text-foreground">{formatTime(route.pickupTime)}</span>
            {route.scheduledDate && (
              <span className="text-sm font-light text-foreground/70">
                {new Date(route.scheduledDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </span>
            )}
          </div>

          {isRecurring && (
            <Badge variant="default" className="flex items-center gap-1 text-xs px-2 py-0.5">
              <Repeat className="h-3 w-3" />
            </Badge>
          )}
          
          {route.isRoundTrip && (
            <Badge variant="secondary" className="flex items-center gap-1 text-xs px-2 py-0.5">
              <RotateCcw className="h-3 w-3" />
            </Badge>
          )}

          {hasRateOverride && (
            <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 text-xs px-1.5 py-0.5 shrink-0">
              <DollarSign className="h-3 w-3" />
            </Badge>
          )}

          {hasPendingSync && !hasSyncFailed && (
            <Badge variant="outline" className="bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/30 text-xs px-1.5 py-0.5 shrink-0" data-testid="badge-pending-sync">
              <WifiOff className="h-3 w-3 mr-1" />
              Pending sync
            </Badge>
          )}

          {hasSyncFailed && (
            <button
              onClick={(e) => { e.stopPropagation(); window.dispatchEvent(new Event("druder:retry-sync")); }}
              className="inline-flex items-center gap-1 text-xs px-1.5 py-0.5 rounded-full border bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30 shrink-0 hover:bg-red-500/20 transition-colors"
              data-testid="badge-sync-failed-retry"
            >
              <RefreshCw className="h-3 w-3 mr-0.5" />
              Sync failed — Retry
            </button>
          )}

          {showCompletedStatus && isCompleted && (
            <Badge variant="outline" className="bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/30 text-xs shrink-0">
              <Check className="h-3 w-3 mr-1" />
              Done
            </Badge>
          )}
          
          {(route.assignmentType === "open" || route.assignmentType === "bid") && (!route.driverId || route.driverId === "none") && (
            <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 text-xs shrink-0" data-testid="badge-waiting">
              {route.assignmentType === "open" ? "Open" : "Bids"} — Waiting
            </Badge>
          )}
          {route.assignmentType === "bid" && (!route.driverId || route.driverId === "none") && bidCount !== undefined && bidCount > 0 && (
            <Badge variant="outline" className="bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/30 text-xs shrink-0" data-testid="badge-bid-count">
              <Gavel className="h-3 w-3 mr-1" />
              {bidCount} {bidCount === 1 ? "bid" : "bids"}
            </Badge>
          )}
          {route.assignmentType === "bid" && projectedPrice !== undefined && projectedPrice > 0 && (
            <Badge variant="outline" className="bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/30 text-xs shrink-0" data-testid="badge-projected-price">
              <Gavel className="h-3 w-3 mr-1" />
              ${projectedPrice.toFixed(2)}
            </Badge>
          )}
          {(route.assignmentType === "open" || route.assignmentType === "bid") && route.driverId && route.driverId !== "none" && route.driverName && (
            <Badge variant="outline" className="bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/30 text-xs shrink-0" data-testid="badge-driver-claimed">
              {route.driverName}
            </Badge>
          )}
          {showAssignmentStatus && route.assignmentStatus === "pending" && route.driverId && route.driverId !== "none" && (
            <Badge variant="outline" className="bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/30 text-xs shrink-0">
              Pending
            </Badge>
          )}
          {showAssignmentStatus && route.assignmentStatus === "accepted" && (
            <Badge variant="outline" className="bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/30 text-xs shrink-0">
              Accepted
            </Badge>
          )}
          {showAssignmentStatus && route.assignmentStatus === "rejected" && (
            <Badge variant="outline" className="bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30 text-xs shrink-0">
              Rejected
            </Badge>
          )}
          {showAssignmentStatus && !route.assignmentStatus && route.driverId && route.driverId !== "none" && route.assignmentType !== "open" && route.assignmentType !== "bid" && (
            <Badge variant="outline" className="text-xs shrink-0">
              Assigned
            </Badge>
          )}
        </div>

        <p className={cn(
          "text-sm font-bold text-foreground tracking-tight",
          isCompleted && "line-through text-muted-foreground"
        )}>
          {fromCity}
          {stopsCount > 0 && (
            <span className="text-xs text-muted-foreground font-medium"> +{stopsCount}</span>
          )}
          {" → "}
          {toCity}
        </p>
        
        {clientNames && (
          <p className="text-sm font-medium text-muted-foreground truncate">
            {clientNames}
          </p>
        )}
      </div>
      </div>
    </div>
  );
}
