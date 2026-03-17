import { useState, useCallback, useEffect, useRef } from "react";
import { useNetworkStatus } from "@/hooks/use-network-status";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Route, Driver, RouteBid } from "@shared/schema";
import { cn, formatTime } from "@/lib/utils";
import { UserMinus, Users, Pencil, Clock, Repeat, RotateCcw, Check, Ban, StickyNote, Gavel, TrendingUp, TrendingDown, Minus, Trash2, DollarSign, ChevronDown, ChevronUp, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { AddressCard } from "@/components/address-card";
import { ClientContactCard } from "@/components/client-contact-card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { ActionButton } from "@/components/action-button";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { AllBidsSheet } from "@/components/all-bids-sheet";

interface ProjectionData {
  drivingMinutes: number;
  drivingSeconds: number;
  returnSeconds: number | null;
  baseRates: { hourlyDrivingRate: number; hourlyWaitingRate: number; pricePerStop: number; roundTripPercent: number };
  basePrice: number;
  regularRates: { hourlyDrivingRate: number; hourlyWaitingRate: number; pricePerStop: number; roundTripPercent: number };
  regularPrice: number;
  stopsCount: number;
  isRoundTrip: boolean;
  tollCostUsd: number | null;
  tollHandling: "include" | "driver_absorbs" | "passthrough";
  senderReimbursesTolls?: boolean;
}

interface AssignedRouteSheetProps {
  route: Route | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUnassign: (routeId: string) => void;
  onReassign: (routeId: string, newDriverId: string, newDriverName: string) => void;
  onEdit: (route: Route) => void;
  onDelete: (routeId: string) => void;
  drivers: Driver[];
  clientColors?: string[];
  onSnapChange?: (snap: number | string | null) => void;
}

export function AssignedRouteSheet({
  route,
  open,
  onOpenChange,
  onUnassign,
  onReassign,
  onEdit,
  onDelete,
  drivers,
  clientColors = [],
  onSnapChange,
}: AssignedRouteSheetProps) {
  const [showReassign, setShowReassign] = useState(false);
  const [selectedDriverId, setSelectedDriverId] = useState<string>("");
  const [snap, setSnapState] = useState<number | string | null>(0.55);
  const [confirmBidId, setConfirmBidId] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [ratesOpen, setRatesOpen] = useState(false);
  const [showAllBids, setShowAllBids] = useState(false);

  const BID_PREVIEW_LIMIT = 5;
  const { toast } = useToast();
  const { isOnline } = useNetworkStatus();

  const setSnap = useCallback((val: number | string | null) => {
    setSnapState(val);
    onSnapChange?.(val);
  }, [onSnapChange]);

  const prevOpenRefAssigned = useRef(open);
  useEffect(() => {
    if (open && !prevOpenRefAssigned.current) {
      setSnapState(0.55);
      onSnapChange?.(0.55);
    }
    prevOpenRefAssigned.current = open;
  }, [open, onSnapChange]);

  const isBidRoute = route?.assignmentType === "bid" && (!route?.driverId || route?.driverId === "none");

  const { data: bids = [] } = useQuery<RouteBid[]>({
    queryKey: ["/api/routes", route?.id, "bids"],
    queryFn: async () => {
      const res = await fetch(`/api/routes/${route!.id}/bids`, { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: open && isBidRoute && !!route?.id && isOnline,
  });

  const { data: projection, isLoading: projectionLoading } = useQuery<ProjectionData>({
    queryKey: ["/api/routes", route?.id, "projection"],
    queryFn: async () => {
      const res = await fetch(`/api/routes/${route!.id}/projection`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch projection");
      return res.json();
    },
    enabled: open && isBidRoute && !!route?.id && isOnline,
  });

  const acceptBidMutation = useMutation({
    mutationFn: async ({ routeId, bidId }: { routeId: string; bidId: string }) => {
      const res = await apiRequest("PATCH", `/api/routes/${routeId}/bids/${bidId}/accept`);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Bid accepted", description: "The driver has been assigned to this route." });
      queryClient.invalidateQueries({ queryKey: ["/api/routes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/routes", route?.id, "bids"] });
      onOpenChange(false);
    },
    onError: () => {
      toast({ title: "Failed to accept bid", variant: "destructive" });
    },
  });

  const handleUnassign = () => {
    if (!route) return;
    onUnassign(route.id);
    onOpenChange(false);
  };

  const handleReassign = () => {
    if (!route || !selectedDriverId) return;
    const driver = drivers.find(d => d.id === selectedDriverId);
    if (!driver) return;
    onReassign(route.id, driver.id, driver.name);
    setShowReassign(false);
    setSelectedDriverId("");
    onOpenChange(false);
  };

  const handleClose = (isOpen: boolean) => {
    if (!isOpen) {
      setShowReassign(false);
      setSelectedDriverId("");
    } else {
      setSnap(0.55);
    }
    onOpenChange(isOpen);
  };

  if (!route) return null;

  const availableDrivers = drivers.filter(d => d.id !== route.driverId);
  const displayNames = route.clientNames?.filter((n): n is string => !!n).join(", ") || "Unknown";
  const isRecurring = !route.isOneTime;
  const sheetTitle = `${displayNames}'s Route`;
  const pendingBids = bids.filter(b => b.status === "pending");
  const confirmingBid = bids.find(b => b.id === confirmBidId);

  const margin = projection ? Math.round((projection.regularPrice - projection.basePrice) * 100) / 100 : 0;
  const marginPct = projection && projection.regularPrice > 0
    ? Math.round((margin / projection.regularPrice) * 100)
    : 0;

  return (
    <>
    <Drawer open={open} onOpenChange={handleClose} snapPoints={[0.4, 0.55, 1]} fadeFromIndex={2} activeSnapPoint={snap} setActiveSnapPoint={setSnap} shouldScaleBackground={false} dismissible={false} modal={false}>
      <DrawerContent overlayClassName="bg-transparent pointer-events-none" noCloseOnOverlayClick>
        <DrawerHeader className="text-left pb-2 shrink-0">
          <DrawerTitle className="tracking-tight text-lg font-bold">{sheetTitle}</DrawerTitle>
        </DrawerHeader>
        
        <div className={cn("flex-1 overflow-x-hidden scrollbar-hide pb-4 px-4 space-y-6", snap === 1 ? "overflow-y-auto" : "overflow-hidden")}>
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
              {route.isCompleted && (
                <Badge variant="outline" className="flex items-center gap-1 text-green-600 border-green-600 font-semibold px-3 py-1">
                  <Check className="h-3.5 w-3.5" />
                  Completed
                </Badge>
              )}
              {route.isDisabled && (
                <Badge variant="outline" className="flex items-center gap-1 text-amber-600 border-amber-600 font-semibold px-3 py-1">
                  <Ban className="h-3.5 w-3.5" />
                  Disabled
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

              const stopCount = stops.length;
              const currentStop = route.currentStopIndex || 0;
              const isCompleted = route.timerState === "completed" && route.isCompleted;

              const getStepStatus = (itemType: "from" | "stop" | "to" | "return", stopIndex?: number): "reached" | "final" | null => {
                const ts = route.timerState;
                if (!ts || ts === "idle") return null;

                if (itemType === "from") {
                  return "reached";
                }

                if (itemType === "stop" && stopIndex !== undefined) {
                  if (isCompleted) return "reached";
                  if (stopIndex < currentStop) return "reached";
                  return null;
                }

                if (itemType === "to") {
                  if (isCompleted) {
                    return hasReturn ? "reached" : "final";
                  }
                  if (ts === "waiting_return" || ts === "driving_return") return "reached";
                  if (ts === "completed") return hasReturn ? "reached" : "final";
                  return null;
                }

                if (itemType === "return") {
                  if (isCompleted || ts === "completed") return "final";
                  return null;
                }

                return null;
              };

              const arrivalTimes = (route.arrivalTimes as { step: string; time: string }[] | null) || [];
              const getArrivalTime = (step: string) => {
                const entry = arrivalTimes.find(t => t.step === step);
                return entry ? entry.time : undefined;
              };

              const fromStatus = getStepStatus("from");
              const stopStatuses = stops.map((_, i) => getStepStatus("stop", i));
              const toStatus = getStepStatus("to");
              const returnStatus = hasReturn ? getStepStatus("return") : null;

              let itemIdx = 0;
              return (
                <div className="border border-border rounded-[16px] px-3">
                  <AddressCard
                    label="From"
                    addressName={route.fromAddressName}
                    address={route.fromAddress}
                    isCompleted={route.isCompleted}
                    showNavigate
                    position={getPos(itemIdx++)}
                    stepStatus={fromStatus}
                    arrivalTime={getArrivalTime("pickup")}
                    data-testid="address-from"
                  />
                  {stops.map((stop, index) => (
                    <AddressCard
                      key={index}
                      label={`Stop ${index + 1}`}
                      address={stop}
                      isCompleted={route.isCompleted}
                      showNavigate
                      variant="stop"
                      position={getPos(itemIdx++)}
                      stepStatus={stopStatuses[index]}
                      prevStepStatus={index === 0 ? fromStatus : stopStatuses[index - 1]}
                      arrivalTime={getArrivalTime(`stop_${index + 1}`)}
                      data-testid={`address-stop-${index}`}
                    />
                  ))}
                  <AddressCard
                    label="To"
                    addressName={route.toAddressName}
                    address={route.toAddress}
                    isCompleted={route.isCompleted}
                    showNavigate
                    position={getPos(itemIdx++)}
                    stepStatus={toStatus}
                    prevStepStatus={stops.length > 0 ? stopStatuses[stops.length - 1] : fromStatus}
                    arrivalTime={getArrivalTime("destination")}
                    data-testid="address-to"
                  />
                  {hasReturn && (
                    <AddressCard
                      label="Return"
                      addressName={route.fromAddressName}
                      address={route.fromAddress}
                      isCompleted={route.isCompleted}
                      showNavigate
                      position={getPos(itemIdx++)}
                      stepStatus={returnStatus}
                      prevStepStatus={toStatus}
                      arrivalTime={getArrivalTime("return")}
                      data-testid="address-return"
                    />
                  )}
                </div>
              );
            })()}
          </section>

          {route.sharedClientName && route.sharedClientPhone && (
            <>
              <Separator />
              <section className="space-y-3">
                <ClientContactCard
                  name={route.sharedClientName}
                  phone={route.sharedClientPhone}
                  label="Client"
                  isCompleted={route.isCompleted}
                  data-testid="contact-card-shared"
                />
              </section>
            </>
          )}

          {route.note && (
            <>
              <Separator />
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Note</h3>
                <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                  <StickyNote className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
                  <p className={cn("text-sm", route.isCompleted && "line-through text-muted-foreground")}>
                    {route.note}
                  </p>
                </div>
              </section>
            </>
          )}

          {isBidRoute && (
            <>
              <Separator />

              {/* Pricing Snapshot */}
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Pricing Snapshot</h3>
                <div className="rounded-[16px] border border-border overflow-hidden">
                  {projectionLoading ? (
                    <div className="grid grid-cols-2 divide-x divide-border">
                      <div className="px-4 py-3 space-y-1">
                        <div className="h-3 w-20 bg-muted animate-pulse rounded" />
                        <div className="h-6 w-16 bg-muted animate-pulse rounded" />
                        <div className="h-2.5 w-24 bg-muted animate-pulse rounded" />
                      </div>
                      <div className="px-4 py-3 space-y-1">
                        <div className="h-3 w-20 bg-muted animate-pulse rounded" />
                        <div className="h-6 w-16 bg-muted animate-pulse rounded" />
                        <div className="h-2.5 w-24 bg-muted animate-pulse rounded" />
                      </div>
                    </div>
                  ) : projection ? (
                    <>
                      <div className="grid grid-cols-2 divide-x divide-border">
                        <div className="px-4 py-3">
                          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-0.5">Client billing</p>
                          <p className="text-xl font-bold text-foreground leading-tight">${projection.regularPrice.toFixed(2)}</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">your regular rates</p>
                        </div>
                        <div className="px-4 py-3">
                          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-0.5">Driver baseline</p>
                          <p className="text-xl font-bold text-foreground leading-tight">${projection.basePrice.toFixed(2)}</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">your bid rates</p>
                        </div>
                      </div>

                      <div className="bg-green-50 dark:bg-green-950/30 border-t border-green-100 dark:border-green-900/50 px-4 py-2 flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <DollarSign className="h-3.5 w-3.5 text-green-600 dark:text-green-400" />
                          <p className="text-xs font-semibold text-green-700 dark:text-green-400">
                            Built-in margin: <span className="font-bold">${margin.toFixed(2)}</span>
                          </p>
                        </div>
                        <span className="text-[11px] font-bold text-green-700 dark:text-green-400 bg-green-100 dark:bg-green-900/50 px-2 py-0.5 rounded-full">
                          {marginPct}% margin
                        </span>
                      </div>

                      {projection.tollCostUsd !== null && (
                        <div className="border-t border-border px-4 py-2 flex items-center justify-between">
                          <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                            <DollarSign className="h-3.5 w-3.5" />
                            Estimated tolls
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold text-foreground">${projection.tollCostUsd.toFixed(2)}</span>
                            <span className={cn(
                              "text-[10px] font-medium px-1.5 py-0.5 rounded-full",
                              projection.tollHandling === "include"
                                ? "bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300"
                                : projection.tollHandling === "passthrough"
                                ? "bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300"
                                : "bg-muted text-muted-foreground"
                            )}>
                              {projection.tollHandling === "include"
                                ? "in price"
                                : projection.tollHandling === "passthrough"
                                ? "invoiced"
                                : "driver pays"}
                            </span>
                          </div>
                        </div>
                      )}
                      {projection.tollCostUsd !== null && projection.senderReimbursesTolls && (
                        <div className="border-t border-border px-4 py-1.5 flex items-center justify-between">
                          <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                            <span className="inline-block w-1.5 h-1.5 rounded-full bg-green-500" />
                            Toll reimbursement to driver
                          </span>
                          <span className="text-xs font-semibold text-green-700 dark:text-green-300">
                            + ${projection.tollCostUsd.toFixed(2)}
                          </span>
                        </div>
                      )}
                      {projection.tollCostUsd !== null && !projection.senderReimbursesTolls && (
                        <div className="border-t border-border px-4 py-1.5 flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">Driver toll reimbursement</span>
                          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground">
                            not reimbursed
                          </span>
                        </div>
                      )}

                      <button
                        onClick={() => setRatesOpen(o => !o)}
                        className="w-full flex items-center justify-between px-4 py-2 border-t border-border text-xs text-muted-foreground font-medium bg-muted/30 active:bg-muted/60 transition-colors"
                        data-testid="button-toggle-rates"
                      >
                        Rate details
                        {ratesOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                      </button>

                      {ratesOpen && (
                        <div className="border-t border-border grid grid-cols-2 divide-x divide-border text-[11px] text-muted-foreground">
                          <div className="px-4 py-2.5 space-y-1">
                            <p className="font-semibold text-foreground text-[10px] uppercase tracking-wide mb-1">Regular</p>
                            <p>${projection.regularRates.hourlyDrivingRate}/hr driving</p>
                            <p>${projection.regularRates.hourlyWaitingRate}/hr waiting</p>
                            <p>${projection.regularRates.pricePerStop}/stop</p>
                            <p>+{projection.regularRates.roundTripPercent}% round trip</p>
                          </div>
                          <div className="px-4 py-2.5 space-y-1">
                            <p className="font-semibold text-foreground text-[10px] uppercase tracking-wide mb-1">Bid</p>
                            <p>${projection.baseRates.hourlyDrivingRate}/hr driving</p>
                            <p>${projection.baseRates.hourlyWaitingRate}/hr waiting</p>
                            <p>${projection.baseRates.pricePerStop}/stop</p>
                            <p>+{projection.baseRates.roundTripPercent}% round trip</p>
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="px-4 py-3 text-xs text-muted-foreground text-center">Unable to load pricing projection</div>
                  )}
                </div>
              </section>

              {/* Bids */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    Bids Received ({pendingBids.length})
                  </h3>
                  <Badge variant="outline" className="bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/30 text-xs">
                    <Gavel className="h-3 w-3 mr-1" />
                    Accept Bids
                  </Badge>
                </div>

                {pendingBids.length === 0 ? (
                  <div className="p-4 bg-muted/50 rounded-[16px] text-center">
                    <Gavel className="h-8 w-8 mx-auto text-muted-foreground/40 mb-2" />
                    <p className="text-sm font-medium text-muted-foreground">Waiting for bids…</p>
                    <p className="text-xs text-muted-foreground/70 mt-1">Drivers will submit bids with their rate adjustments. You'll see them here to compare and accept.</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {pendingBids.slice(0, BID_PREVIEW_LIMIT).map((bid) => {
                      const profit = projection
                        ? Math.round((projection.regularPrice - bid.bidAmount) * 100) / 100
                        : null;
                      const isGoodProfit = profit !== null && projection ? profit >= margin : true;

                      return (
                        <div
                          key={bid.id}
                          className="p-3 bg-muted/50 rounded-[16px] border border-border/50"
                          data-testid={`bid-card-${bid.id}`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-full bg-foreground/10 flex items-center justify-center">
                                <span className="text-xs font-bold">{bid.driverName.charAt(0).toUpperCase()}</span>
                              </div>
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <p className="text-sm font-semibold">{bid.driverName}</p>
                                  <span className={cn(
                                    "text-[10px] font-bold flex items-center gap-0.5",
                                    bid.adjustmentPercent < 0 ? "text-green-600" : bid.adjustmentPercent > 0 ? "text-red-500" : "text-muted-foreground"
                                  )}>
                                    {bid.adjustmentPercent === 0 ? (
                                      <Minus className="h-3 w-3" />
                                    ) : bid.adjustmentPercent > 0 ? (
                                      <TrendingUp className="h-3 w-3" />
                                    ) : (
                                      <TrendingDown className="h-3 w-3" />
                                    )}
                                    {bid.adjustmentPercent > 0 ? "+" : ""}{bid.adjustmentPercent}%
                                  </span>
                                </div>
                                {profit !== null && (
                                  <span className={cn(
                                    "inline-block text-[10px] font-bold px-1.5 py-0.5 rounded-full mt-0.5",
                                    isGoodProfit
                                      ? "bg-green-100 dark:bg-green-950/50 text-green-700 dark:text-green-400"
                                      : "bg-orange-100 dark:bg-orange-950/50 text-orange-700 dark:text-orange-400"
                                  )}>
                                    +${profit.toFixed(2)} profit
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-base font-bold">${bid.bidAmount.toFixed(2)}</p>
                              <p className="text-[10px] text-muted-foreground">bid amount</p>
                            </div>
                          </div>
                          <div className="text-[11px] text-muted-foreground mb-2 pl-10">
                            ${bid.adjustedDrivingRate.toFixed(2)}/hr driving, ${bid.adjustedWaitingRate.toFixed(2)}/hr waiting, ${bid.adjustedPricePerStop.toFixed(2)}/stop
                          </div>
                          <ActionButton
                            variant="dark"
                            size="compact"
                            onClick={() => setConfirmBidId(bid.id)}
                            data-testid={`button-accept-bid-${bid.id}`}
                          >
                            <Check className="h-4 w-4 mr-1.5" />
                            Accept Bid
                          </ActionButton>
                        </div>
                      );
                    })}

                    {pendingBids.length > BID_PREVIEW_LIMIT && (
                      <ActionButton
                        variant="outline"
                        size="compact"
                        className="justify-between"
                        onClick={() => setShowAllBids(true)}
                        data-testid="button-view-all-bids"
                      >
                        <span className="flex items-center gap-2">
                          <Gavel className="h-4 w-4 text-muted-foreground" />
                          View all {pendingBids.length} bids
                        </span>
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </ActionButton>
                    )}
                  </div>
                )}
              </section>
            </>
          )}

          <Separator />

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Actions</h3>
          {showReassign ? (
            <div className="space-y-4">
              <Label>Select New Driver</Label>
              <Select value={selectedDriverId} onValueChange={setSelectedDriverId}>
                <SelectTrigger data-testid="select-reassign-driver">
                  <SelectValue placeholder="Choose a driver" />
                </SelectTrigger>
                <SelectContent>
                  {availableDrivers.map((driver) => (
                    <SelectItem key={driver.id} value={driver.id} data-testid={`option-driver-${driver.id}`}>
                      {driver.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex gap-3">
                <ActionButton
                  variant="outline"
                  size="compact"
                  fullWidth={false}
                  className="flex-1"
                  onClick={() => {
                    setShowReassign(false);
                    setSelectedDriverId("");
                  }}
                  data-testid="button-cancel-reassign"
                >
                  Cancel
                </ActionButton>
                <ActionButton
                  variant="dark"
                  size="compact"
                  fullWidth={false}
                  className="flex-1"
                  disabled={!selectedDriverId}
                  onClick={handleReassign}
                  data-testid="button-confirm-reassign"
                >
                  Confirm Reassign
                </ActionButton>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <ActionButton
                variant="outline"
                size="compact"
                className="justify-start gap-3"
                onClick={() => {
                  onEdit(route);
                  onOpenChange(false);
                }}
                data-testid="button-edit-route"
              >
                <Pencil className="h-5 w-5" />
                Edit Route
              </ActionButton>
              
              {!isBidRoute && (
                <>
                  <ActionButton
                    variant="outline"
                    size="compact"
                    className="justify-start gap-3"
                    onClick={() => setShowReassign(true)}
                    data-testid="button-reassign-route"
                  >
                    <Users className="h-5 w-5" />
                    Reassign to Different Driver
                  </ActionButton>
                  
                  <ActionButton
                    variant="outline"
                    size="compact"
                    className="justify-start gap-3 border-red-200 dark:border-red-800 text-red-600 dark:text-red-400"
                    onClick={handleUnassign}
                    data-testid="button-unassign-route"
                  >
                    <UserMinus className="h-5 w-5" />
                    Unassign Driver
                  </ActionButton>
                </>
              )}

              <ActionButton
                variant="outline"
                size="compact"
                className="justify-start gap-3 border-red-200 dark:border-red-800 text-red-600 dark:text-red-400"
                onClick={() => setShowDeleteConfirm(true)}
                data-testid="button-delete-route"
              >
                <Trash2 className="h-5 w-5" />
                Delete Route
              </ActionButton>
            </div>
          )}
          </section>
        </div>
      </DrawerContent>
    </Drawer>

    <ConfirmSheet
      open={!!confirmBidId}
      onOpenChange={(open) => { if (!open) setConfirmBidId(null); }}
      title="Accept this bid?"
      description={confirmingBid ? `Accept ${confirmingBid.driverName}'s bid of $${confirmingBid.bidAmount.toFixed(2)} (${confirmingBid.adjustmentPercent > 0 ? "+" : ""}${confirmingBid.adjustmentPercent}% rate)? This will assign the driver and reject all other bids.` : ""}
      confirmLabel="Accept Bid"
      cancelLabel="Cancel"
      onConfirm={() => {
        if (confirmBidId && route) {
          acceptBidMutation.mutate({ routeId: route.id, bidId: confirmBidId });
          setConfirmBidId(null);
        }
      }}
      onCancel={() => setConfirmBidId(null)}
      loading={acceptBidMutation.isPending}
    />

    <ConfirmSheet
      open={showDeleteConfirm}
      onOpenChange={setShowDeleteConfirm}
      title="Delete this route?"
      description="This action cannot be undone. The route will be permanently removed."
      confirmLabel="Delete Route"
      cancelLabel="Cancel"
      variant="destructive"
      onConfirm={() => {
        if (route) {
          onDelete(route.id);
          setShowDeleteConfirm(false);
          onOpenChange(false);
        }
      }}
      onCancel={() => setShowDeleteConfirm(false)}
    />

    <AllBidsSheet
      open={showAllBids}
      onOpenChange={setShowAllBids}
      routeTitle={sheetTitle}
      bids={pendingBids}
      projection={projection ?? null}
      projectionLoading={projectionLoading}
      onAcceptBid={(bidId) => {
        if (route) {
          acceptBidMutation.mutate({ routeId: route.id, bidId });
        }
      }}
      acceptBidPending={acceptBidMutation.isPending}
    />
    </>
  );
}
