import { useState, useCallback } from "react";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Route, Driver } from "@shared/schema";
import { cn, formatTime } from "@/lib/utils";
import { UserMinus, Users, Pencil, Clock, Repeat, RotateCcw, Check, Ban, StickyNote } from "lucide-react";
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

interface AssignedRouteSheetProps {
  route: Route | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUnassign: (routeId: string) => void;
  onReassign: (routeId: string, newDriverId: string, newDriverName: string) => void;
  onEdit: (route: Route) => void;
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
  drivers,
  clientColors = [],
  onSnapChange,
}: AssignedRouteSheetProps) {
  const [showReassign, setShowReassign] = useState(false);
  const [selectedDriverId, setSelectedDriverId] = useState<string>("");
  const [snap, setSnapState] = useState<number | string | null>(0.55);
  const setSnap = useCallback((val: number | string | null) => {
    setSnapState(val);
    onSnapChange?.(val);
  }, [onSnapChange]);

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

  return (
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
            </div>
          )}
          </section>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
