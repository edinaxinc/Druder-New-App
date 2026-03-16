import { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { RouteBid } from "@shared/schema";
import { cn } from "@/lib/utils";
import { Check, TrendingUp, TrendingDown, Minus, DollarSign, ChevronDown, ChevronUp, Gavel } from "lucide-react";
import { ActionButton } from "@/components/action-button";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { Badge } from "@/components/ui/badge";

interface ProjectionData {
  baseRates: { hourlyDrivingRate: number; hourlyWaitingRate: number; pricePerStop: number; roundTripPercent: number };
  basePrice: number;
  regularRates: { hourlyDrivingRate: number; hourlyWaitingRate: number; pricePerStop: number; roundTripPercent: number };
  regularPrice: number;
  tollCostUsd: number | null;
  tollHandling: "include" | "driver_absorbs" | "passthrough";
  senderReimbursesTolls?: boolean;
}

interface AllBidsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  routeTitle: string;
  bids: RouteBid[];
  projection: ProjectionData | null;
  projectionLoading: boolean;
  onAcceptBid: (bidId: string) => void;
  acceptBidPending: boolean;
}

export function AllBidsSheet({
  open,
  onOpenChange,
  routeTitle,
  bids,
  projection,
  projectionLoading,
  onAcceptBid,
  acceptBidPending,
}: AllBidsSheetProps) {
  const [confirmBidId, setConfirmBidId] = useState<string | null>(null);
  const [ratesOpen, setRatesOpen] = useState(false);

  const confirmingBid = bids.find(b => b.id === confirmBidId);
  const margin = projection
    ? Math.round((projection.regularPrice - projection.basePrice) * 100) / 100
    : 0;
  const marginPct = projection && projection.regularPrice > 0
    ? Math.round((margin / projection.regularPrice) * 100)
    : 0;

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          className="rounded-t-[28px] p-0 max-h-[90dvh] flex flex-col"
          overlayClassName="bg-black/40"
        >
          <SheetHeader className="px-4 pt-4 pb-2 shrink-0 text-left">
            <SheetTitle className="text-lg font-bold tracking-tight">
              All Bids — {routeTitle}
            </SheetTitle>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto px-4 pb-6 space-y-4">
            {/* Pricing Snapshot */}
            <section className="space-y-2">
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

            {/* All bids */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                  Bids Received ({bids.length})
                </h3>
                <Badge variant="outline" className="bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/30 text-xs">
                  <Gavel className="h-3 w-3 mr-1" />
                  Accept Bids
                </Badge>
              </div>

              <div className="space-y-2">
                {bids.map((bid) => {
                  const profit = projection
                    ? Math.round((projection.regularPrice - bid.bidAmount) * 100) / 100
                    : null;
                  const isGoodProfit = profit !== null && projection ? profit >= margin : true;

                  return (
                    <div
                      key={bid.id}
                      className="p-3 bg-muted/50 rounded-[16px] border border-border/50"
                      data-testid={`all-bids-card-${bid.id}`}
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
                        loading={acceptBidPending && confirmBidId === bid.id}
                        data-testid={`all-bids-accept-${bid.id}`}
                      >
                        <Check className="h-4 w-4 mr-1.5" />
                        Accept Bid
                      </ActionButton>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </SheetContent>
      </Sheet>

      <ConfirmSheet
        open={!!confirmBidId}
        onOpenChange={(open) => { if (!open) setConfirmBidId(null); }}
        title="Accept this bid?"
        description={
          confirmingBid
            ? `Accept ${confirmingBid.driverName}'s bid of $${confirmingBid.bidAmount.toFixed(2)} (${confirmingBid.adjustmentPercent > 0 ? "+" : ""}${confirmingBid.adjustmentPercent}% rate)? This will assign the driver and reject all other bids.`
            : ""
        }
        confirmLabel="Accept Bid"
        cancelLabel="Cancel"
        onConfirm={() => {
          if (confirmBidId) {
            onAcceptBid(confirmBidId);
            setConfirmBidId(null);
          }
        }}
        onCancel={() => setConfirmBidId(null)}
        loading={acceptBidPending}
      />
    </>
  );
}
