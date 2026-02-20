import { useState, useCallback } from "react";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Route } from "@shared/schema";
import { ActionButton } from "@/components/action-button";
import { Check, X, Clock, Repeat, RotateCcw, StickyNote } from "lucide-react";
import { cn, formatTime } from "@/lib/utils";
import { AddressCard } from "@/components/address-card";

interface IncomingRouteSheetProps {
  route: Route | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAccept: (id: string) => void;
  onReject: (id: string) => void;
  isPending?: boolean;
  clientColors?: string[];
  onSnapChange?: (snap: number | string | null) => void;
}

export function IncomingRouteSheet({
  route,
  open,
  onOpenChange,
  onAccept,
  onReject,
  isPending = false,
  clientColors = [],
  onSnapChange,
}: IncomingRouteSheetProps) {
  const [snap, setSnapState] = useState<number | string | null>(0.55);
  const setSnap = useCallback((val: number | string | null) => {
    setSnapState(val);
    onSnapChange?.(val);
  }, [onSnapChange]);

  if (!route) return null;

  const senderName = route.assignerName || "Sender";
  const isRecurring = !route.isOneTime;

  const handleAccept = () => {
    onAccept(route.id);
  };

  const handleReject = () => {
    onReject(route.id);
    onOpenChange(false);
  };

  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen) setSnap(0.55);
    onOpenChange(isOpen);
  };

  return (
    <Drawer open={open} onOpenChange={handleOpenChange} snapPoints={[0.4, 0.55, 1]} fadeFromIndex={2} activeSnapPoint={snap} setActiveSnapPoint={setSnap} shouldScaleBackground={false} dismissible={false} modal={false}>
      <DrawerContent overlayClassName="bg-transparent pointer-events-none" noCloseOnOverlayClick>
        <DrawerHeader className="text-left pb-2 shrink-0">
          <DrawerTitle className="tracking-tight text-lg font-bold">
            {`${senderName}'s Route`}
          </DrawerTitle>
        </DrawerHeader>

        <div className={cn("flex-1 scrollbar-hide pb-4 px-4 space-y-6", snap === 1 ? "overflow-y-auto" : "overflow-hidden")}>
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
                  <RotateCcw className="h-3.5 w-3.5" />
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
            {(() => {
              const stops = route.stops?.filter((s): s is string => !!s) || [];
              const hasReturn = route.isRoundTrip;
              const totalItems = 2 + stops.length + (hasReturn ? 1 : 0);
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
                    label="From"
                    addressName={route.fromAddressName}
                    address={route.fromAddress}
                    showNavigate
                    showCityOnly
                    position={getPos(itemIdx++)}
                    data-testid="address-from"
                  />
                  {stops.map((stop, index) => (
                    <AddressCard
                      key={index}
                      label={`Stop ${index + 1}`}
                      address={stop}
                      showNavigate
                      showCityOnly
                      variant="stop"
                      position={getPos(itemIdx++)}
                      data-testid={`address-stop-${index}`}
                    />
                  ))}
                  <AddressCard
                    label="To"
                    addressName={route.toAddressName}
                    address={route.toAddress}
                    showNavigate
                    showCityOnly
                    position={getPos(itemIdx++)}
                    data-testid="address-to"
                  />
                  {hasReturn && (
                    <AddressCard
                      label="Return"
                      addressName={route.fromAddressName}
                      address={route.fromAddress}
                      showNavigate
                      showCityOnly
                      position={getPos(itemIdx++)}
                      data-testid="address-return"
                    />
                  )}
                </div>
              );
            })()}
          </section>


          {route.note && (
            <>
              <Separator />
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Notes</h3>
                <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                  <StickyNote className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
                  <p className="text-sm text-muted-foreground">{route.note}</p>
                </div>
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
      </DrawerContent>
    </Drawer>
  );
}
