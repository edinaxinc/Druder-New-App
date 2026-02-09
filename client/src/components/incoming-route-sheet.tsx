import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Route } from "@shared/schema";
import { ActionButton } from "@/components/action-button";
import { Check, X, Clock, MapPin, Repeat, Car, Home, School, Church, UtensilsCrossed, Store, Building2, Trees, Hospital, Navigation } from "lucide-react";
import { cn, formatTime } from "@/lib/utils";

function getAddressIcon(iconId: string | null | undefined) {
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

function openGoogleMaps(address: string) {
  const encodedAddress = encodeURIComponent(address);
  window.open(`https://www.google.com/maps/search/?api=1&query=${encodedAddress}`, '_blank');
}

interface IncomingRouteSheetProps {
  route: Route | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAccept: (id: string) => void;
  onReject: (id: string) => void;
  isPending?: boolean;
  clientColors?: string[];
}

export function IncomingRouteSheet({
  route,
  open,
  onOpenChange,
  onAccept,
  onReject,
  isPending = false,
  clientColors = [],
}: IncomingRouteSheetProps) {
  if (!route) return null;

  const displayNames = route.clientNames?.filter((n): n is string => !!n).join(", ") || "Unknown";
  const isRecurring = !route.isOneTime;
  const stopCount = route.stops?.filter(s => s)?.length || 0;

  const handleAccept = () => {
    onAccept(route.id);
    onOpenChange(false);
  };

  const handleReject = () => {
    onReject(route.id);
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="rounded-t-xl h-[90vh] flex flex-col"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <SheetHeader className="text-left pb-2 shrink-0">
          <SheetTitle className="text-lg">Incoming Route Request</SheetTitle>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto scrollbar-hide pb-4 space-y-6">
          <section className="space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge className="flex items-center gap-1 bg-black text-white dark:bg-white dark:text-black font-semibold px-3 py-1">
                <Clock className="h-3.5 w-3.5" />
                {formatTime(route.pickupTime)}
              </Badge>
              {isRecurring && (
                <Badge variant="default" className="flex items-center gap-1 font-semibold px-3 py-1">
                  <Repeat className="h-3.5 w-3.5" />
                  Recurring
                </Badge>
              )}
              {route.isRoundTrip && (
                <Badge variant="secondary" className="flex items-center gap-1 font-semibold px-3 py-1">
                  <Car className="h-3.5 w-3.5" />
                  Round-trip
                </Badge>
              )}
              {route.assignmentStatus === "pending" && (
                <Badge variant="outline" className="bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/30 font-semibold px-3 py-1">
                  Pending
                </Badge>
              )}
            </div>
          </section>

          <Separator />

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Route</h3>
            <div className="bg-muted/50 dark:bg-muted/30 rounded-lg p-3 space-y-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-9 h-9 rounded-full bg-primary/10 dark:bg-primary/20">
                  {getAddressIcon(route.fromAddressIcon)}
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">From</span>
                  {route.fromAddressName ? (
                    <>
                      <p className="font-semibold text-base truncate">{route.fromAddressName}</p>
                      <p className="text-xs text-muted-foreground truncate">{route.fromAddress}</p>
                    </>
                  ) : (
                    <p className="font-semibold text-base truncate">{route.fromAddress}</p>
                  )}
                </div>
                <button
                  onClick={() => openGoogleMaps(route.fromAddress)}
                  className="shrink-0 w-9 h-9 rounded-full bg-primary/10 dark:bg-primary/20 flex items-center justify-center"
                  data-testid="button-navigate-from"
                >
                  <Navigation className="h-4 w-4 text-primary" />
                </button>
              </div>

              {stopCount > 0 && route.stops && (
                <>
                  <div className="border-t border-border/50" />
                  {route.stops.filter((s): s is string => !!s).map((stop, index) => (
                    <div key={index} className="flex items-center gap-3">
                      <div className="flex items-center justify-center w-9 h-9 rounded-full bg-amber-500/10 dark:bg-amber-500/20">
                        <MapPin className="h-5 w-5 text-amber-500 shrink-0" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Stop {index + 1}</span>
                        <p className="font-semibold text-sm truncate">{stop}</p>
                      </div>
                    </div>
                  ))}
                </>
              )}

              <div className="border-t border-border/50" />

              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-9 h-9 rounded-full bg-primary/10 dark:bg-primary/20">
                  {getAddressIcon(route.toAddressIcon)}
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">To</span>
                  {route.toAddressName ? (
                    <>
                      <p className="font-semibold text-base truncate">{route.toAddressName}</p>
                      <p className="text-xs text-muted-foreground truncate">{route.toAddress}</p>
                    </>
                  ) : (
                    <p className="font-semibold text-base truncate">{route.toAddress}</p>
                  )}
                </div>
                <button
                  onClick={() => openGoogleMaps(route.toAddress)}
                  className="shrink-0 w-9 h-9 rounded-full bg-primary/10 dark:bg-primary/20 flex items-center justify-center"
                  data-testid="button-navigate-to"
                >
                  <Navigation className="h-4 w-4 text-primary" />
                </button>
              </div>
            </div>
          </section>

          {displayNames && displayNames !== "Unknown" && (
            <>
              <Separator />
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Passengers</h3>
                <p className="text-base font-medium">{displayNames}</p>
              </section>
            </>
          )}

          {route.note && (
            <>
              <Separator />
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Notes</h3>
                <p className="text-sm text-muted-foreground">{route.note}</p>
              </section>
            </>
          )}

          <Separator />

          <section className="space-y-3">
            <ActionButton
              variant="dark"
              onClick={handleAccept}
              loading={isPending}
              data-testid="button-accept-incoming"
            >
              <Check className="h-5 w-5 mr-2" />
              Accept Route
            </ActionButton>
            <ActionButton
              variant="outline"
              onClick={handleReject}
              loading={isPending}
              className="text-red-600 border-red-200 dark:border-red-800"
              data-testid="button-reject-incoming"
            >
              <X className="h-5 w-5 mr-2" />
              Decline Route
            </ActionButton>
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}
