import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Driver, InsertDriver, generatePastelColor } from "@shared/schema";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";
import { ActionButton } from "@/components/action-button";
import { ActionInput } from "@/components/action-input";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { DollarSign, ChevronDown, ChevronUp, Radio } from "lucide-react";
import { Switch } from "@/components/ui/switch";

interface MatchedUser {
  id: string;
  fullName: string;
  phone: string;
  profilePhotoUrl?: string | null;
}

interface CreateDriverSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingDriver?: Driver | null;
  onCreated?: (driver: Driver) => void;
  onUpdated?: (driver: Driver) => void;
  prefillUser?: MatchedUser | null;
}

export function CreateDriverSheet({
  open,
  onOpenChange,
  editingDriver = null,
  onCreated,
  onUpdated,
  prefillUser = null,
}: CreateDriverSheetProps) {
  const { toast } = useToast();

  const [driverName, setDriverName] = useState("");
  const [driverPhone, setDriverPhone] = useState("");
  const [matchedUser, setMatchedUser] = useState<MatchedUser | null>(null);
  const [isLookingUpPhone, setIsLookingUpPhone] = useState(false);
  const [showMatchConfirm, setShowMatchConfirm] = useState(false);
  const [pendingMatch, setPendingMatch] = useState<MatchedUser | null>(null);

  const [pricingExpanded, setPricingExpanded] = useState(false);
  const [hourlyDrivingRate, setHourlyDrivingRate] = useState("");
  const [hourlyWaitingRate, setHourlyWaitingRate] = useState("");
  const [pricePerStop, setPricePerStop] = useState("");
  const [roundTripPercent, setRoundTripPercent] = useState("");
  const [showingDriverOwnPricing, setShowingDriverOwnPricing] = useState(false);
  const [includeInBroadcast, setIncludeInBroadcast] = useState(true);
  const [driverReimburseTolls, setDriverReimburseTolls] = useState<boolean | null>(null);

  const hasPerDriverPricing = editingDriver ? (editingDriver.hourlyDrivingRate != null || editingDriver.hourlyWaitingRate != null || editingDriver.pricePerStop != null || editingDriver.roundTripPercent != null) : false;

  const linkedUserId = editingDriver?.userId || matchedUser?.id || prefillUser?.id || null;
  const shouldFetchOwnPricing = open && !!linkedUserId && !hasPerDriverPricing;

  const { data: linkedUserPricing } = useQuery<{
    hourlyDrivingRate: number;
    hourlyWaitingRate: number;
    pricePerStop: number;
    roundTripPercent: number;
  } | null>({
    queryKey: ["/api/users", linkedUserId, "pricing"],
    queryFn: async () => {
      if (!linkedUserId) return null;
      const res = await fetch(`/api/users/${linkedUserId}/pricing`, { credentials: "include" });
      if (!res.ok) return null;
      return res.json();
    },
    enabled: shouldFetchOwnPricing,
  });

  useEffect(() => {
    if (open && linkedUserPricing && !hasPerDriverPricing) {
      setHourlyDrivingRate(linkedUserPricing.hourlyDrivingRate > 0 ? String(linkedUserPricing.hourlyDrivingRate) : "");
      setHourlyWaitingRate(linkedUserPricing.hourlyWaitingRate > 0 ? String(linkedUserPricing.hourlyWaitingRate) : "");
      setPricePerStop(linkedUserPricing.pricePerStop > 0 ? String(linkedUserPricing.pricePerStop) : "");
      setRoundTripPercent(linkedUserPricing.roundTripPercent > 0 ? String(linkedUserPricing.roundTripPercent) : "");
      const hasAny = linkedUserPricing.hourlyDrivingRate > 0 || linkedUserPricing.hourlyWaitingRate > 0 || linkedUserPricing.pricePerStop > 0;
      setPricingExpanded(hasAny);
      setShowingDriverOwnPricing(hasAny);
    }
  }, [open, linkedUserPricing, hasPerDriverPricing]);

  useEffect(() => {
    if (open) {
      if (editingDriver) {
        setDriverName(editingDriver.name);
        setDriverPhone(editingDriver.phone);
        setHourlyDrivingRate(editingDriver.hourlyDrivingRate != null ? String(editingDriver.hourlyDrivingRate) : "");
        setHourlyWaitingRate(editingDriver.hourlyWaitingRate != null ? String(editingDriver.hourlyWaitingRate) : "");
        setPricePerStop(editingDriver.pricePerStop != null ? String(editingDriver.pricePerStop) : "");
        setRoundTripPercent(editingDriver.roundTripPercent != null ? String(editingDriver.roundTripPercent) : "");
        const hasPricing = editingDriver.hourlyDrivingRate != null || editingDriver.hourlyWaitingRate != null || editingDriver.pricePerStop != null || editingDriver.roundTripPercent != null;
        setPricingExpanded(hasPricing);
        setShowingDriverOwnPricing(false);
        setIncludeInBroadcast(editingDriver.includeInBroadcast ?? true);
        setDriverReimburseTolls(editingDriver.reimburseTolls ?? null);
      } else if (prefillUser) {
        setDriverName(prefillUser.fullName);
        setDriverPhone(prefillUser.phone);
        setMatchedUser(prefillUser);
        setHourlyDrivingRate("");
        setHourlyWaitingRate("");
        setPricePerStop("");
        setRoundTripPercent("");
        setPricingExpanded(false);
        setShowingDriverOwnPricing(false);
        setIncludeInBroadcast(true);
        setDriverReimburseTolls(null);
      } else {
        setDriverName("");
        setDriverPhone("");
        setHourlyDrivingRate("");
        setHourlyWaitingRate("");
        setPricePerStop("");
        setRoundTripPercent("");
        setPricingExpanded(false);
        setShowingDriverOwnPricing(false);
        setIncludeInBroadcast(true);
        setDriverReimburseTolls(null);
      }
      setMatchedUser(editingDriver ? null : (prefillUser || null));
      setPendingMatch(null);
      setShowMatchConfirm(false);
    }
  }, [open, editingDriver, prefillUser]);

  useEffect(() => {
    if (editingDriver) return;
    if (prefillUser) return;
    if (!driverPhone.trim() || driverPhone.length < 3) {
      setMatchedUser(null);
      return;
    }

    const timeout = setTimeout(async () => {
      setIsLookingUpPhone(true);
      try {
        const res = await fetch(`/api/users/lookup-by-phone?phone=${encodeURIComponent(driverPhone.trim())}`);
        const data = await res.json();
        if (data.user) {
          setPendingMatch(data.user);
          setShowMatchConfirm(true);
        } else {
          setMatchedUser(null);
        }
      } catch {
        setMatchedUser(null);
      }
      setIsLookingUpPhone(false);
    }, 500);

    return () => clearTimeout(timeout);
  }, [driverPhone, editingDriver, prefillUser]);

  const createDriverMutation = useMutation({
    mutationFn: async (driver: InsertDriver) => {
      const res = await apiRequest("POST", "/api/drivers", driver);
      return res.json();
    },
    onSuccess: (newDriver: Driver & { queued?: boolean }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/drivers"] });
      toast({ title: "Driver added successfully", variant: "success" });
      onOpenChange(false);
      if (!newDriver?.queued) onCreated?.(newDriver);
    },
  });

  const updateDriverMutation = useMutation({
    mutationFn: async ({ id, driver }: { id: string; driver: InsertDriver }) => {
      const res = await apiRequest("PUT", `/api/drivers/${id}`, driver);
      return res.json();
    },
    onSuccess: (updatedDriver: Driver & { queued?: boolean }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/drivers"] });
      toast({ title: "Driver updated successfully", variant: "success" });
      onOpenChange(false);
      if (!updatedDriver?.queued) onUpdated?.(updatedDriver);
    },
  });

  const handleSave = () => {
    if (!driverName.trim()) return;
    const driverData: InsertDriver = {
      name: driverName.trim(),
      phone: driverPhone.trim(),
      userId: matchedUser?.id || editingDriver?.userId || null,
      hourlyDrivingRate: hourlyDrivingRate ? parseFloat(hourlyDrivingRate) : null,
      hourlyWaitingRate: hourlyWaitingRate ? parseFloat(hourlyWaitingRate) : null,
      pricePerStop: pricePerStop ? parseFloat(pricePerStop) : null,
      roundTripPercent: roundTripPercent ? parseFloat(roundTripPercent) : null,
      includeInBroadcast,
      reimburseTolls: driverReimburseTolls,
    };
    if (editingDriver) {
      updateDriverMutation.mutate({ id: editingDriver.id, driver: driverData });
    } else {
      createDriverMutation.mutate(driverData);
    }
  };

  const handleConfirmMatch = () => {
    if (pendingMatch) {
      setDriverName(pendingMatch.fullName);
      setDriverPhone(pendingMatch.phone);
      setMatchedUser(pendingMatch);
      setPendingMatch(null);
      setShowMatchConfirm(false);
    }
  };

  const handleDeclineMatch = () => {
    setPendingMatch(null);
    setShowMatchConfirm(false);
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="bottom" className="h-[85vh] rounded-t-3xl flex flex-col">
          <SheetHeader className="pb-4 shrink-0">
            <SheetTitle className="text-left">{editingDriver ? "Edit Driver" : "Add Driver"}</SheetTitle>
            <SheetDescription className="text-left">
              {editingDriver ? "Update the driver's information" : "Enter the driver's details"}
            </SheetDescription>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto scrollbar-hide pb-8 px-1 -mx-1">
            <div className="space-y-6">
              {matchedUser && !editingDriver && (
                <div className="flex items-center gap-3 p-3 bg-green-500/10 border border-green-500/30 rounded-[16px]">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 overflow-hidden"
                    style={{ backgroundColor: generatePastelColor(matchedUser.fullName) }}>
                    {matchedUser.profilePhotoUrl ? (
                      <img src={matchedUser.profilePhotoUrl} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-gray-700 text-sm font-bold">
                        {matchedUser.fullName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-green-700 dark:text-green-400">Linked to registered user</p>
                    <p className="text-xs text-muted-foreground truncate">{matchedUser.fullName}</p>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="driverName">Name</Label>
                <ActionInput
                  id="driverName"
                  value={driverName}
                  onChange={(e) => setDriverName(e.target.value)}
                  placeholder="Enter driver's name"
                  data-testid="input-driver-name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="driverPhone">Phone (optional)</Label>
                <ActionInput
                  id="driverPhone"
                  type="tel"
                  value={driverPhone}
                  onChange={(e) => setDriverPhone(e.target.value)}
                  placeholder="Enter phone number"
                  data-testid="input-driver-phone"
                />
                {isLookingUpPhone && driverPhone.length >= 3 && (
                  <p className="text-sm text-muted-foreground">Checking...</p>
                )}
              </div>

              <div className="border border-border rounded-[20px] overflow-hidden">
                <button
                  type="button"
                  className="w-full flex items-center justify-between p-4"
                  onClick={() => setPricingExpanded(!pricingExpanded)}
                  data-testid="button-toggle-driver-pricing"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-green-500/10 flex items-center justify-center">
                      <DollarSign className="h-4 w-4 text-green-600" />
                    </div>
                    <div className="text-left">
                      <p className="font-medium text-sm">Pricing</p>
                      <p className="text-xs text-muted-foreground">Set how much you pay this driver</p>
                    </div>
                  </div>
                  {pricingExpanded ? (
                    <ChevronUp className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  )}
                </button>

                {pricingExpanded && (
                  <div className="px-4 pb-4 space-y-4 border-t border-border pt-4">
                    {showingDriverOwnPricing && (
                      <p className="text-xs text-muted-foreground bg-blue-500/10 border border-blue-500/20 rounded-[12px] px-3 py-2">
                        Showing {editingDriver?.name || matchedUser?.fullName || driverName || "driver"}'s default rates. Adjust them to set your own rates for this driver.
                      </p>
                    )}
                    <div className="space-y-2">
                      <Label htmlFor="driverDrivingRate" className="text-xs text-muted-foreground">Hourly Driving Rate ($)</Label>
                      <ActionInput
                        id="driverDrivingRate"
                        type="number"
                        inputMode="decimal"
                        value={hourlyDrivingRate}
                        onChange={(e) => setHourlyDrivingRate(e.target.value)}
                        placeholder="0.00"
                        data-testid="input-driver-driving-rate"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="driverWaitingRate" className="text-xs text-muted-foreground">Hourly Waiting Rate ($)</Label>
                      <ActionInput
                        id="driverWaitingRate"
                        type="number"
                        inputMode="decimal"
                        value={hourlyWaitingRate}
                        onChange={(e) => setHourlyWaitingRate(e.target.value)}
                        placeholder="0.00"
                        data-testid="input-driver-waiting-rate"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="driverStopPrice" className="text-xs text-muted-foreground">Price Per Stop ($)</Label>
                      <ActionInput
                        id="driverStopPrice"
                        type="number"
                        inputMode="decimal"
                        value={pricePerStop}
                        onChange={(e) => setPricePerStop(e.target.value)}
                        placeholder="0.00"
                        data-testid="input-driver-stop-price"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="driverRoundTrip" className="text-xs text-muted-foreground">Round Trip Percent (%)</Label>
                      <ActionInput
                        id="driverRoundTrip"
                        type="number"
                        inputMode="decimal"
                        value={roundTripPercent}
                        onChange={(e) => setRoundTripPercent(e.target.value)}
                        placeholder="50"
                        data-testid="input-driver-round-trip"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between p-4 border border-border rounded-[20px]">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-blue-500/10 flex items-center justify-center">
                    <Radio className="h-4 w-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-medium text-sm">Broadcast routes</p>
                    <p className="text-xs text-muted-foreground">Receives "Open to All" routes</p>
                  </div>
                </div>
                <Switch
                  checked={includeInBroadcast}
                  onCheckedChange={setIncludeInBroadcast}
                  data-testid="toggle-driver-broadcast"
                />
              </div>

              <div className="flex items-center justify-between p-4 border border-border rounded-[20px]">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-amber-500/10 flex items-center justify-center">
                    <DollarSign className="h-4 w-4 text-amber-600" />
                  </div>
                  <div>
                    <p className="font-medium text-sm">Reimburse tolls</p>
                    <p className="text-xs text-muted-foreground">
                      {driverReimburseTolls === null ? "Inherit driver's own setting" : driverReimburseTolls ? "Tolls added to pay" : "Driver covers tolls"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {driverReimburseTolls !== null && (
                    <button
                      type="button"
                      onClick={() => setDriverReimburseTolls(null)}
                      className="text-[10px] text-muted-foreground underline"
                      data-testid="button-reset-driver-tolls"
                    >
                      Reset
                    </button>
                  )}
                  <Switch
                    checked={driverReimburseTolls ?? false}
                    onCheckedChange={(checked) => setDriverReimburseTolls(checked)}
                    data-testid="toggle-driver-reimburse-tolls"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <ActionButton variant="outline" fullWidth={false} className="flex-1" onClick={() => onOpenChange(false)} data-testid="button-cancel-driver">
                  Cancel
                </ActionButton>
                <ActionButton
                  variant="dark"
                  fullWidth={false}
                  className="flex-1"
                  onClick={handleSave}
                  loading={createDriverMutation.isPending || updateDriverMutation.isPending}
                  disabled={!driverName.trim()}
                  data-testid="button-save-driver"
                >
                  Save
                </ActionButton>
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <ConfirmSheet
        open={showMatchConfirm}
        onOpenChange={(open) => { if (!open) handleDeclineMatch(); }}
        title="We found a match!"
        description={pendingMatch ? `"${pendingMatch.fullName}" is a registered user with this phone number. Use their info?` : ""}
        confirmLabel="Yes, use this info"
        cancelLabel="No, enter manually"
        onConfirm={handleConfirmMatch}
        onCancel={handleDeclineMatch}
        data-testid-confirm="button-confirm-match"
        data-testid-cancel="button-decline-match"
      />
    </>
  );
}
