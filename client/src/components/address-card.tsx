import { cn } from "@/lib/utils";
import { MapPin, Navigation, Home, School, Church, UtensilsCrossed, Store, Building2, Trees, Hospital, Octagon } from "lucide-react";

export function getAddressIcon(iconId: string | null | undefined) {
  const iconClass = "h-5 w-5 text-primary shrink-0";
  switch (iconId) {
    case "home": return <Home className={iconClass} />;
    case "school": return <School className={iconClass} />;
    case "synagogue": return <Church className={iconClass} />;
    case "restaurant": return <UtensilsCrossed className={iconClass} />;
    case "store": return <Store className={iconClass} />;
    case "office": return <Building2 className={iconClass} />;
    case "park": return <Trees className={iconClass} />;
    case "hospital": return <Hospital className={iconClass} />;
    case "other":
    default: return <MapPin className={iconClass} />;
  }
}

export function openGoogleMaps(address: string) {
  const encodedAddress = encodeURIComponent(address);
  window.open(`https://www.google.com/maps/search/?api=1&query=${encodedAddress}`, '_blank');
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
  "data-testid"?: string;
}

export function AddressCard({
  label,
  addressName,
  address,
  iconId,
  isCompleted = false,
  showNavigate = false,
  onNavigate,
  variant = "default",
  "data-testid": testId,
}: AddressCardProps) {
  const isStop = variant === "stop";

  const handleNavigate = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onNavigate) {
      onNavigate();
    } else {
      openGoogleMaps(address);
    }
  };

  return (
    <div
      className="border border-border rounded-[12px] p-3 flex items-center gap-3"
      data-testid={testId}
    >
      <div className={cn(
        "flex items-center justify-center w-9 h-9 rounded-full shrink-0",
        isStop ? "bg-amber-500/10 dark:bg-amber-500/20" : "bg-primary/10 dark:bg-primary/20"
      )}>
        {isStop ? (
          <Octagon className="h-5 w-5 text-amber-500 shrink-0" />
        ) : (
          getAddressIcon(iconId)
        )}
      </div>
      <div className="flex-1 min-w-0">
        <span className={cn(
          "text-xs font-medium uppercase tracking-wide",
          isStop ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground"
        )}>
          {label}
        </span>
        {addressName ? (
          <>
            <p className={cn("font-semibold text-base truncate", isCompleted && "line-through text-muted-foreground")}>
              {addressName}
            </p>
            <p className={cn("text-xs text-muted-foreground truncate", isCompleted && "line-through")}>
              {address}
            </p>
          </>
        ) : (
          <p className={cn("font-semibold text-base truncate", isCompleted && "line-through text-muted-foreground")}>
            {address}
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
