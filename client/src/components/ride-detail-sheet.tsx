import { RideHistory, Client } from "@shared/schema";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { AddressCard } from "./address-card";
import { ActionButton } from "./action-button";
import { Clock, Repeat, RotateCcw, Pencil, DollarSign } from "lucide-react";
import { format } from "date-fns";
import carImage from "@assets/ChatGPT_Image_Feb_4,_2026,_10_43_00_PM_1770588622403.png";

interface RideDetailSheetProps {
  ride: RideHistory | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEditRide: (ride: RideHistory) => void;
  clients?: Client[];
  invoiceStatus?: { status: string; invoiceId: string } | null;
}

export function RideDetailSheet({
  ride,
  open,
  onOpenChange,
  onEditRide,
  clients = [],
  invoiceStatus,
}: RideDetailSheetProps) {
  if (!ride) return null;

  const clientNames = ride.clientNames?.filter((n): n is string => !!n).join(", ") || "Unknown";
  const clientColors = (ride.clientIds || [])
    .map(id => clients.find(c => c.id === id)?.color)
    .filter((c): c is string => !!c);
  const primaryColor = clientColors[0] || "#6B7280";

  const formatDuration = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    if (hrs > 0) return `${hrs}h ${mins}m`;
    return `${mins}m`;
  };

  const stops = ride.stops?.filter((s): s is string => !!s) || [];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-auto max-h-[85vh] rounded-t-xl flex flex-col">
        <SheetHeader>
          <SheetTitle className="text-left">Trip Details</SheetTitle>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto scrollbar-hide pb-4 space-y-4">
          <div className="flex items-center gap-4 p-4 bg-muted/50 dark:bg-muted/30 rounded-[20px]">
            <div className="shrink-0 w-[72px] h-[72px] rounded-[10px] bg-muted dark:bg-muted/50 flex items-center justify-center overflow-hidden">
              <img
                src={carImage}
                alt=""
                className="w-[64px] h-[64px] object-contain pointer-events-none"
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-lg">{clientNames}</p>
              <div className="flex items-center gap-2 flex-wrap mt-1">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-white dark:bg-card border border-border/60 rounded-lg">
                  <Clock className="h-3.5 w-3.5 text-foreground/70" />
                  <span className="text-sm font-medium">{format(new Date(ride.completedAt), "MMM d, h:mm a")}</span>
                </div>
                {ride.isRecurring && (
                  <Badge variant="default" className="flex items-center gap-1 text-xs px-2 py-0.5">
                    <Repeat className="h-3 w-3" />
                  </Badge>
                )}
                {ride.isRoundTrip && (
                  <Badge variant="secondary" className="flex items-center gap-1 text-xs px-2 py-0.5">
                    <RotateCcw className="h-3 w-3" />
                  </Badge>
                )}
              </div>
            </div>
          </div>

          {(() => {
            const totalItems = 2 + stops.length;
            const getPos = (idx: number): "first" | "middle" | "last" | "only" => {
              if (totalItems === 1) return "only";
              if (idx === 0) return "first";
              if (idx === totalItems - 1) return "last";
              return "middle";
            };
            let itemIdx = 0;
            return (
              <div className="border border-border rounded-[16px] px-3">
                <AddressCard
                  label="Pickup"
                  addressName={ride.fromAddressName}
                  address={ride.fromAddress}
                  showNavigate
                  position={getPos(itemIdx++)}
                  data-testid="ride-detail-from"
                />
                {stops.map((stop, index) => {
                  let stopData: { address: string; name?: string };
                  try {
                    stopData = JSON.parse(stop);
                  } catch {
                    stopData = { address: stop };
                  }
                  return (
                    <AddressCard
                      key={index}
                      label={`Stop ${index + 1}`}
                      addressName={stopData.name}
                      address={stopData.address}
                      variant="stop"
                      showNavigate
                      position={getPos(itemIdx++)}
                      data-testid={`ride-detail-stop-${index}`}
                    />
                  );
                })}
                <AddressCard
                  label="Drop-off"
                  addressName={ride.toAddressName}
                  address={ride.toAddress}
                  showNavigate
                  position={getPos(itemIdx++)}
                  data-testid="ride-detail-to"
                />
              </div>
            );
          })()}

          {(() => {
            const hasDuration = (ride.duration ?? 0) > 0;
            const hasPrice = ride.price !== null && ride.price !== undefined;
            const hasDriving = (ride.drivingSeconds ?? 0) > 1;
            const hasWaiting = (ride.waitingSeconds ?? 0) > 1;
            const visibleCount = [hasDuration, hasPrice, hasDriving, hasWaiting].filter(Boolean).length;
            if (visibleCount === 0) return null;
            const spanFull = visibleCount === 1 ? "col-span-2" : "";
            return (
              <>
                <Separator />
                <div className="grid grid-cols-2 gap-3">
                  {hasDuration && (
                    <div className={`p-3 bg-muted/50 dark:bg-muted/30 rounded-[14px] ${spanFull}`}>
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">Duration</p>
                      <p className="font-semibold text-lg">{ride.duration} min</p>
                    </div>
                  )}
                  {hasPrice && (
                    <div className={`p-3 bg-muted/50 dark:bg-muted/30 rounded-[14px] ${spanFull}`}>
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">Price</p>
                      <p className="font-semibold text-lg">${ride.price!.toFixed(2)}</p>
                    </div>
                  )}
                  {hasDriving && (
                    <div className={`p-3 bg-muted/50 dark:bg-muted/30 rounded-[14px] ${spanFull}`}>
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">Driving</p>
                      <p className="font-semibold text-lg">{formatDuration(ride.drivingSeconds!)}</p>
                    </div>
                  )}
                  {hasWaiting && (
                    <div className={`p-3 bg-muted/50 dark:bg-muted/30 rounded-[14px] ${spanFull}`}>
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">Waiting</p>
                      <p className="font-semibold text-lg">{formatDuration(ride.waitingSeconds!)}</p>
                    </div>
                  )}
                </div>
              </>
            );
          })()}

          {ride.driverName && (
            <>
              <Separator />
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0 bg-muted-foreground/80"
                >
                  {ride.driverName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">Driver</p>
                  <p className="font-semibold">{ride.driverName}</p>
                </div>
              </div>
            </>
          )}

          {invoiceStatus && (
            <>
              <Separator />
              <div className="flex items-center gap-3">
                <DollarSign className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">Invoice</p>
                  <Badge
                    variant={invoiceStatus.status === "paid" ? "default" : "secondary"}
                    className={
                      invoiceStatus.status === "paid" ? "bg-green-600 text-white" :
                      invoiceStatus.status === "sent" ? "bg-blue-600 text-white" : ""
                    }
                  >
                    {invoiceStatus.status === "paid" ? "Paid" :
                     invoiceStatus.status === "sent" ? "Invoiced" : "Draft"}
                  </Badge>
                </div>
              </div>
            </>
          )}

          <Separator />

          <ActionButton
            variant="dark"
            size="compact"
            className="justify-center gap-3"
            onClick={() => {
              onEditRide(ride);
              onOpenChange(false);
            }}
            data-testid="button-edit-ride"
          >
            <Pencil className="h-5 w-5" />
            Edit Trip
          </ActionButton>
        </div>
      </SheetContent>
    </Sheet>
  );
}
