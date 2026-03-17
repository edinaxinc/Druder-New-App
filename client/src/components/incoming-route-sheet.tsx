import { useState, useCallback, useEffect, useRef } from "react";
import { useNetworkStatus } from "@/hooks/use-network-status";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Route, RouteBid } from "@shared/schema";
import { ActionButton } from "@/components/action-button";
import { Check, X, Clock, Repeat, RotateCcw, StickyNote, Gavel, Info } from "lucide-react";
import { cn, formatTime } from "@/lib/utils";
import { AddressCard } from "@/components/address-card";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Slider } from "@/components/ui/slider";

interface RouteProjection {
  drivingMinutes: number;
  drivingSeconds: number;
  baseRates: {
    hourlyDrivingRate: number;
    hourlyWaitingRate: number;
    pricePerStop: number;
    roundTripPercent: number;
  };
  basePrice: number;
  stopsCount: number;
  isRoundTrip: boolean;
  tollCostUsd: number | null;
  tollHandling: "include" | "driver_absorbs" | "passthrough";
  senderReimbursesTolls?: boolean;
}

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
  const [adjustmentPercent, setAdjustmentPercent] = useState(0);
  const { toast } = useToast();
  const { isOnline } = useNetworkStatus();

  const setSnap = useCallback((val: number | string | null) => {
    setSnapState(val);
    onSnapChange?.(val);
  }, [onSnapChange]);

  // Reset snap to default whenever the sheet opens
  const prevOpenRef = useRef(open);
  useEffect(() => {
    if (open && !prevOpenRef.current) {
      setSnapState(0.55);
      setAdjustmentPercent(0);
      onSnapChange?.(0.55);
    }
    prevOpenRef.current = open;
  }, [open, onSnapChange]);

  const isBidRoute = route?.assignmentType === "bid";

  const { data: projection, isLoading: projectionLoading } = useQuery<RouteProjection>({
    queryKey: ["/api/routes", route?.id, "projection"],
    queryFn: async () => {
      const res = await fetch(`/api/routes/${route!.id}/projection`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to get projection");
      return res.json();
    },
    enabled: open && !!route?.id && isOnline,
  });

  const { data: platformSettings } = useQuery<{ bidMinPercent: number; bidMaxPercent: number }>({
    queryKey: ["/api/admin/platform-settings/bid-range"],
    enabled: open && isBidRoute && isOnline,
  });

  const { data: existingBid } = useQuery<RouteBid | null>({
    queryKey: ["/api/routes", route?.id, "my-bid"],
    queryFn: async () => {
      const res = await fetch(`/api/routes/${route!.id}/my-bid`, { credentials: "include" });
      if (!res.ok) return null;
      return res.json();
    },
    enabled: open && isBidRoute && !!route?.id && isOnline,
  });

  const submitBidMutation = useMutation({
    mutationFn: async (data: { routeId: string; bid: any }) => {
      const res = await apiRequest("POST", `/api/routes/${data.routeId}/bids`, data.bid);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Bid submitted", description: "Your bid has been sent to the route owner." });
      queryClient.invalidateQueries({ queryKey: ["/api/routes", route?.id, "my-bid"] });
      queryClient.invalidateQueries({ queryKey: ["/api/routes"] });
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({ title: "Failed to submit bid", description: error.message || "Please try again.", variant: "destructive" });
    },
  });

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
    if (isOpen) {
      setSnap(0.55);
      setAdjustmentPercent(0);
    }
    onOpenChange(isOpen);
  };

  const minPercent = platformSettings?.bidMinPercent ?? -30;
  const maxPercent = platformSettings?.bidMaxPercent ?? 20;

  const multiplier = 1 + adjustmentPercent / 100;
  const baseRates = projection?.baseRates || { hourlyDrivingRate: 0, hourlyWaitingRate: 0, pricePerStop: 0, roundTripPercent: 50 };
  const adjustedRates = {
    hourlyDrivingRate: +(baseRates.hourlyDrivingRate * multiplier).toFixed(2),
    hourlyWaitingRate: +(baseRates.hourlyWaitingRate * multiplier).toFixed(2),
    pricePerStop: +(baseRates.pricePerStop * multiplier).toFixed(2),
    roundTripPercent: baseRates.roundTripPercent,
  };

  const projectedBasePrice = projection?.basePrice || 0;
  const projectedPrice = +(projectedBasePrice * multiplier).toFixed(2);

  const handleSubmitBid = () => {
    if (!route || !projection) return;
    submitBidMutation.mutate({
      routeId: route.id,
      bid: {
        adjustmentPercent,
        adjustedDrivingRate: adjustedRates.hourlyDrivingRate,
        adjustedWaitingRate: adjustedRates.hourlyWaitingRate,
        adjustedPricePerStop: adjustedRates.pricePerStop,
        adjustedRoundTripPercent: adjustedRates.roundTripPercent,
        bidAmount: projectedPrice,
      },
    });
  };

  const alreadyBid = !!existingBid;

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
              {isBidRoute && (
                <Badge variant="outline" className="bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/30 font-semibold px-3 py-1">
                  <Gavel className="h-3.5 w-3.5 mr-1" />
                  Accept Bids
                </Badge>
              )}
              {route.assignmentStatus === "pending" && !isBidRoute && (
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

          {isBidRoute && projection && (
            <>
              <Separator />
              <section className="space-y-2">
                <div className="flex items-center gap-2">
                  <Gavel className="h-4 w-4 text-violet-500" />
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Projected Price</h3>
                </div>
                <div className="p-3 bg-violet-500/5 border border-violet-500/20 rounded-[16px]">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-2xl font-bold">${projectedBasePrice.toFixed(2)}</span>
                    <span className="text-sm text-muted-foreground">
                      ~{projection.drivingMinutes} min drive
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground space-y-0.5">
                    <p>Your rate: ${baseRates.hourlyDrivingRate.toFixed(2)}/hr driving, ${baseRates.hourlyWaitingRate.toFixed(2)}/hr waiting</p>
                    {projection.stopsCount > 0 && <p>{projection.stopsCount} stop{projection.stopsCount > 1 ? "s" : ""} x ${baseRates.pricePerStop.toFixed(2)}</p>}
                    {projection.isRoundTrip && <p>Round-trip: +{baseRates.roundTripPercent}% driving</p>}
                    {projection.tollCostUsd !== null && (
                      <p className="flex items-center justify-between pt-1 border-t border-violet-500/10 mt-1">
                        <span>Estimated tolls</span>
                        <span className="font-semibold text-foreground">
                          ${projection.tollCostUsd.toFixed(2)}
                          <span className="ml-1 font-normal text-muted-foreground">
                            ({projection.tollHandling === "include"
                              ? "in price"
                              : projection.tollHandling === "passthrough"
                              ? "invoiced separately"
                              : "driver pays"})
                          </span>
                        </span>
                      </p>
                    )}
                    {projection.tollCostUsd !== null && (
                      <p className={cn(
                        "flex items-center gap-1.5 text-xs pt-0.5",
                        projection.senderReimbursesTolls ? "text-green-600 dark:text-green-400" : "text-amber-600 dark:text-amber-400"
                      )}>
                        <span className={cn(
                          "inline-block w-1.5 h-1.5 rounded-full",
                          projection.senderReimbursesTolls ? "bg-green-500" : "bg-amber-500"
                        )} />
                        {projection.senderReimbursesTolls ? "Tolls included in your pay" : "Tolls not reimbursed"}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-start gap-1.5 px-1">
                  <Info className="h-3 w-3 text-muted-foreground/60 shrink-0 mt-0.5" />
                  <p className="text-[11px] text-muted-foreground/60 leading-tight">
                    Projected price is based on estimated driving time and toll data from Google Maps and your bid pricing rates. Excludes waiting & traffic.
                  </p>
                </div>
              </section>
            </>
          )}

          {!isBidRoute && projection && projection.tollCostUsd !== null && (
            <>
              <Separator />
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Toll Information</h3>
                <div className="p-3 bg-muted/50 rounded-[16px] space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Estimated tolls</span>
                    <span className="font-semibold text-foreground">${projection.tollCostUsd.toFixed(2)}</span>
                  </div>
                  <p className={cn(
                    "flex items-center gap-1.5 text-xs",
                    projection.senderReimbursesTolls ? "text-green-600 dark:text-green-400" : "text-amber-600 dark:text-amber-400"
                  )}>
                    <span className={cn(
                      "inline-block w-1.5 h-1.5 rounded-full",
                      projection.senderReimbursesTolls ? "bg-green-500" : "bg-amber-500"
                    )} />
                    {projection.senderReimbursesTolls ? "Tolls included in your pay" : "Tolls not reimbursed"}
                  </p>
                </div>
              </section>
            </>
          )}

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

          {isBidRoute ? (
            <section className="space-y-4">
              {alreadyBid ? (
                <div className="space-y-3">
                  <div className="p-4 bg-green-500/10 border border-green-500/30 rounded-[16px] text-center">
                    <Check className="h-6 w-6 text-green-600 dark:text-green-400 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-green-700 dark:text-green-300">
                      Bid Submitted
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {existingBid.adjustmentPercent > 0 ? "+" : ""}{existingBid.adjustmentPercent}% adjustment — ${existingBid.bidAmount.toFixed(2)} projected
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Status: <span className="font-medium capitalize">{existingBid.status}</span>
                    </p>
                  </div>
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
                </div>
              ) : (
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Your Bid</h3>

                  <div className="p-4 bg-muted/50 rounded-[16px] space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Rate Adjustment</span>
                      <span className={cn(
                        "text-lg font-bold tabular-nums",
                        adjustmentPercent > 0 && "text-green-600 dark:text-green-400",
                        adjustmentPercent < 0 && "text-red-600 dark:text-red-400",
                        adjustmentPercent === 0 && "text-foreground"
                      )}>
                        {adjustmentPercent > 0 ? "+" : ""}{adjustmentPercent}%
                      </span>
                    </div>

                    <Slider
                      value={[adjustmentPercent]}
                      onValueChange={(val) => setAdjustmentPercent(val[0])}
                      min={minPercent}
                      max={maxPercent}
                      step={1}
                      className="w-full"
                      data-testid="slider-adjustment"
                    />

                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{minPercent}%</span>
                      <span>Base</span>
                      <span>+{maxPercent}%</span>
                    </div>
                  </div>

                  <div className="p-4 bg-muted/50 rounded-[16px] space-y-2">
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Adjusted Rates</h4>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Driving/hr</span>
                        <span className="font-medium">${adjustedRates.hourlyDrivingRate.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Waiting/hr</span>
                        <span className="font-medium">${adjustedRates.hourlyWaitingRate.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Per stop</span>
                        <span className="font-medium">${adjustedRates.pricePerStop.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Round-trip</span>
                        <span className="font-medium">{adjustedRates.roundTripPercent}%</span>
                      </div>
                    </div>
                    <Separator className="my-2" />
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">Projected Total</span>
                      <span className="text-lg font-bold">${projectedPrice.toFixed(2)}</span>
                    </div>
                    {adjustmentPercent !== 0 && (
                      <p className="text-xs text-muted-foreground text-right">
                        Base: ${projectedBasePrice.toFixed(2)} {adjustmentPercent > 0 ? "+" : ""}{adjustmentPercent}%
                      </p>
                    )}
                  </div>

                  <ActionButton
                    variant="dark"
                    onClick={handleSubmitBid}
                    loading={submitBidMutation.isPending}
                    disabled={projectionLoading || !projection}
                    data-testid="button-submit-bid"
                  >
                    <Gavel className="h-5 w-5 mr-2" />
                    Submit Bid — ${projectedPrice.toFixed(2)}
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
                </div>
              )}
            </section>
          ) : (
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
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
