import { useState, useEffect, useCallback, useRef } from "react";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Route } from "@shared/schema";
import { Check, Ban, Trash2, X, Clock, AlertTriangle, StickyNote, Repeat, RotateCcw, CircleCheckBig } from "lucide-react";
import { cn, formatTime } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Separator } from "@/components/ui/separator";
import { AddressCard } from "@/components/address-card";
import { ClientContactCard } from "@/components/client-contact-card";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { SlideToStart } from "@/components/slide-to-start";
import { ActionButton } from "@/components/action-button";

interface ContactInfo {
  name: string;
  phone: string;
}

interface RouteActionsSheetProps {
  route: Route | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onMarkComplete: (id: string, durationMinutes?: number) => void;
  onDisable: (id: string) => void;
  onDelete: (id: string) => void;
  onEdit: (route: Route) => void;
  onStartTimer?: (id: string) => void;
  onStopTimer?: (id: string) => void;
  onStartDriving?: (id: string) => void;
  onArrived?: (id: string) => void;
  onResumeDriving?: (id: string) => void;
  onCompleteRoute?: (id: string) => void;
  isAssignedToOther?: boolean;
  clientColors?: string[];
  contactInfo?: ContactInfo | null;
  secondaryContactInfo?: ContactInfo | null;
  onSnapChange?: (snap: number | string | null) => void;
}

function formatDuration(startTime: Date | null, endTime: Date | null): string {
  if (!startTime) return "";
  const end = endTime ? new Date(endTime) : new Date();
  const durationMs = end.getTime() - new Date(startTime).getTime();
  const hours = Math.floor(durationMs / (1000 * 60 * 60));
  const minutes = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((durationMs % (1000 * 60)) / 1000);
  
  if (hours > 0) {
    return `${hours}h ${minutes}m ${seconds}s`;
  } else if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }
  return `${seconds}s`;
}

function formatTimerDisplay(startTime: Date | null, endTime: Date | null): string {
  if (!startTime) return "00:00:00";
  const end = endTime ? new Date(endTime) : new Date();
  const durationMs = Math.max(0, end.getTime() - new Date(startTime).getTime());
  const hours = Math.floor(durationMs / (1000 * 60 * 60));
  const minutes = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((durationMs % (1000 * 60)) / 1000);
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function formatSecondsToDisplay(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

function isBeforeScheduledTime(route: Route): boolean {
  if (!route.pickupTime) return false;
  
  const now = new Date();
  const [hours, minutes] = route.pickupTime.split(':').map(Number);
  
  if (route.scheduledDate) {
    const [year, month, day] = route.scheduledDate.split('-').map(Number);
    const scheduledTime = new Date(year, month - 1, day, hours, minutes, 0, 0);
    return now < scheduledTime;
  }
  
  const scheduledTime = new Date();
  scheduledTime.setHours(hours, minutes, 0, 0);
  
  return now < scheduledTime;
}

export function RouteActionsSheet({
  route,
  open,
  onOpenChange,
  onMarkComplete,
  onDisable,
  onDelete,
  onEdit,
  onStartTimer,
  onStopTimer,
  onStartDriving,
  onArrived,
  onResumeDriving,
  onCompleteRoute,
  isAssignedToOther = false,
  clientColors = [],
  contactInfo,
  secondaryContactInfo,
  onSnapChange,
}: RouteActionsSheetProps) {
  const { toast } = useToast();
  const [showDurationInput, setShowDurationInput] = useState(false);
  const [showEarlyPrompt, setShowEarlyPrompt] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [hours, setHours] = useState("0");
  const [minutes, setMinutes] = useState("30");
  const [currentDuration, setCurrentDuration] = useState("");
  const [, setTick] = useState(0);
  const [snap, setSnapState] = useState<number | string | null>(0.55);
  const setSnap = useCallback((val: number | string | null) => {
    setSnapState(val);
    onSnapChange?.(val);
  }, [onSnapChange]);

  const prevOpenRefActions = useRef(open);
  useEffect(() => {
    if (open && !prevOpenRefActions.current) {
      setSnapState(0.55);
      onSnapChange?.(0.55);
    }
    prevOpenRefActions.current = open;
  }, [open, onSnapChange]);

  useEffect(() => {
    const isTimerActive = 
      ((route?.timerState === "driving" || route?.timerState === "driving_return") && route?.drivingStartTime) ||
      ((route?.timerState === "waiting" || route?.timerState === "waiting_return") && route?.waitingStartTime) ||
      (route?.timerStarted && !route?.timerEnded);
    
    if (!isTimerActive) {
      setCurrentDuration("");
      return;
    }

    const update = () => {
      setTick(t => t + 1);
      if ((route?.timerState === "driving" || route?.timerState === "driving_return") && route?.drivingStartTime) {
        setCurrentDuration(formatDuration(new Date(route.drivingStartTime), null));
      } else if ((route?.timerState === "waiting" || route?.timerState === "waiting_return") && route?.waitingStartTime) {
        setCurrentDuration(formatDuration(new Date(route.waitingStartTime), null));
      } else if (route?.timerStarted) {
        setCurrentDuration(formatDuration(route.timerStarted, null));
      }
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [route?.timerStarted, route?.timerEnded, route?.timerState, route?.drivingStartTime, route?.waitingStartTime]);

  const handleAction = (action: () => void) => {
    action();
    onOpenChange(false);
  };

  const handleMarkComplete = () => {
    if (!route) return;
    
    if (!route.isCompleted && isBeforeScheduledTime(route)) {
      setShowEarlyPrompt(true);
      return;
    }
    
    if (route.isOneTime && !route.isCompleted && !route.timerStarted) {
      setShowDurationInput(true);
    } else {
      handleAction(() => onMarkComplete(route.id));
    }
  };

  const handleEarlyDelete = () => {
    if (!route) return;
    onDelete(route.id);
    setShowEarlyPrompt(false);
    onOpenChange(false);
  };

  const handleEarlyDisable = () => {
    if (!route) return;
    onDisable(route.id);
    setShowEarlyPrompt(false);
    onOpenChange(false);
  };

  const handleContinueComplete = () => {
    if (!route) return;
    setShowEarlyPrompt(false);
    
    if (route.isOneTime && !route.timerStarted) {
      setShowDurationInput(true);
    } else {
      handleAction(() => onMarkComplete(route.id));
    }
  };

  const handleSubmitDuration = () => {
    const totalMinutes = parseInt(hours) * 60 + parseInt(minutes);
    onMarkComplete(route!.id, totalMinutes);
    setShowDurationInput(false);
    setHours("0");
    setMinutes("30");
    onOpenChange(false);
  };

  const handleClose = (isOpen: boolean) => {
    if (!isOpen) {
      setShowDurationInput(false);
      setShowEarlyPrompt(false);
      setHours("0");
      setMinutes("30");
    } else {
      setSnap(0.55);
    }
    onOpenChange(isOpen);
  };

  if (!route) return null;

  const isTimerRunning = route.timerStarted && !route.timerEnded;
  const hasTimerCompleted = route.timerStarted && route.timerEnded;

  const timerDisplay = (() => {
    if ((route.timerState === "driving" || route.timerState === "driving_return") && route.drivingStartTime) {
      return formatTimerDisplay(new Date(route.drivingStartTime), null);
    }
    if ((route.timerState === "waiting" || route.timerState === "waiting_return") && route.waitingStartTime) {
      return formatTimerDisplay(new Date(route.waitingStartTime), null);
    }
    if (isTimerRunning && route.timerStarted) {
      return formatTimerDisplay(route.timerStarted, null);
    }
    return "00:00:00";
  })();

  const stopCount = route.stops?.filter(s => s)?.length || 0;
  const currentStop = route.currentStopIndex || 0;
  const allStopsVisited = currentStop >= stopCount;

  const isIdle = (!route.timerState || route.timerState === "idle") && !route.isCompleted;
  const isWaitingAtPickup = route.timerState === "waiting" && currentStop === 0;
  const isDrivingToStop = route.timerState === "driving" && !allStopsVisited;
  const isWaitingAtStop = route.timerState === "waiting" && currentStop > 0;
  const isDrivingToDestination = route.timerState === "driving" && allStopsVisited;
  const isWaitingAtDestination = route.timerState === "waiting_return";
  const isDrivingReturn = route.timerState === "driving_return";
  const isCompleted = route.timerState === "completed" && route.isCompleted;

  const StatusTimerPill = ({ statusLabel }: { statusLabel: string }) => (
    <div className="bg-muted flex flex-1 gap-2.5 items-center min-w-0 px-4 py-2.5 rounded-[20px] self-stretch" data-testid="status-timer-pill">
      <div className="flex gap-2.5 items-center shrink-0">
        <Clock className="h-5 w-5 text-muted-foreground" />
        <span className="font-medium text-base text-muted-foreground" data-testid="text-status-label">
          {statusLabel}
        </span>
      </div>
      <div className="bg-background flex flex-1 items-center justify-center min-w-0 px-2 py-0.5 rounded-[12px]">
        <span className="font-bold text-base text-foreground tabular-nums" data-testid="text-timer-display">
          {timerDisplay}
        </span>
      </div>
    </div>
  );

  const renderActionButtons = () => (
    <div className="space-y-2">
      {!isAssignedToOther && onStartDriving && onCompleteRoute && (
        <>
          {isIdle && (
            <SlideToStart
              onSlideComplete={() => onStartDriving(route.id)}
              label="Start your route"
              color="#4285F4"
              data-testid="button-start"
            />
          )}

          {isWaitingAtPickup && onResumeDriving && (
            <div className="flex gap-2 items-stretch w-full">
              <ActionButton
                variant="dark"
                fullWidth={false}
                className="shrink-0 whitespace-nowrap px-5"
                onClick={() => onResumeDriving(route.id)}
                data-testid="button-start-driving"
              >
                Start Driving
              </ActionButton>
              <StatusTimerPill statusLabel="Waiting" />
            </div>
          )}

          {isDrivingToStop && onArrived && (
            <div className="flex gap-2 items-stretch w-full">
              <ActionButton
                variant="dark"
                fullWidth={false}
                className="shrink-0 whitespace-nowrap px-5"
                onClick={() => onArrived(route.id)}
                data-testid="button-arrive-stop"
              >
                {`Arrive at Stop ${currentStop + 1}`}
              </ActionButton>
              <StatusTimerPill statusLabel="Driving" />
            </div>
          )}

          {isWaitingAtStop && onResumeDriving && (
            <div className="flex gap-2 items-stretch w-full">
              <ActionButton
                variant="dark"
                fullWidth={false}
                className="shrink-0 whitespace-nowrap px-5"
                onClick={() => onResumeDriving(route.id)}
                data-testid="button-continue"
              >
                Continue
              </ActionButton>
              <StatusTimerPill statusLabel="Waiting" />
            </div>
          )}

          {isDrivingToDestination && (
            <div className="flex gap-2 items-stretch w-full">
              <ActionButton
                variant="dark"
                fullWidth={false}
                className="shrink-0 whitespace-nowrap px-5 !bg-[#469542] !border-[#469542]"
                onClick={() => onCompleteRoute(route.id)}
                data-testid="button-arrived"
              >
                Arrived
              </ActionButton>
              <StatusTimerPill statusLabel="Driving" />
            </div>
          )}

          {isWaitingAtDestination && onResumeDriving && (
            <div className="flex gap-2 items-stretch w-full">
              <ActionButton
                variant="dark"
                fullWidth={false}
                className="shrink-0 whitespace-nowrap px-5"
                onClick={() => onResumeDriving(route.id)}
                data-testid="button-head-back"
              >
                Head Back
              </ActionButton>
              <StatusTimerPill statusLabel="Waiting" />
            </div>
          )}

          {isDrivingReturn && (
            <div className="flex gap-2 items-stretch w-full">
              <ActionButton
                variant="dark"
                fullWidth={false}
                className="shrink-0 whitespace-nowrap px-5 !bg-[#469542] !border-[#469542]"
                onClick={() => onCompleteRoute(route.id)}
                data-testid="button-arrived-return"
              >
                Arrived
              </ActionButton>
              <StatusTimerPill statusLabel="Driving" />
            </div>
          )}

          {isCompleted && route.price !== null && (
            <div className="bg-green-500/10 dark:bg-green-500/15 rounded-lg p-4 w-full space-y-2.5" data-testid="trip-completed-card">
              <div className="flex gap-2.5 items-center justify-center w-full">
                <CircleCheckBig className="h-6 w-6 text-green-600" />
                <span className="font-medium text-base text-muted-foreground">Trip completed</span>
              </div>
              <div className="bg-background rounded-md px-2 py-2.5 flex flex-col gap-1 items-center justify-center w-full">
                <p className="text-xs text-foreground text-center" data-testid="text-trip-breakdown">
                  {route.totalDrivingSeconds && route.totalDrivingSeconds > 0
                    ? `Driving ${formatSecondsToDisplay(route.totalDrivingSeconds)}`
                    : ""}
                  {route.totalWaitingSeconds && route.totalWaitingSeconds > 0
                    ? ` → Waiting ${formatSecondsToDisplay(route.totalWaitingSeconds)}`
                    : ""}
                  {stopCount > 0 ? ` → ${stopCount} stop${stopCount > 1 ? "s" : ""}` : ""}
                  {route.isRoundTrip ? ` → Rt ${((route as any).roundTripPercent || 35)}%` : ""}
                </p>
                <p className="font-bold text-2xl text-foreground" data-testid="text-trip-price">
                  ${route.price.toFixed(2)}
                </p>
              </div>
            </div>
          )}
        </>
      )}

      <ActionButton
        variant="outline"
        onClick={() => handleAction(() => onEdit(route))}
        data-testid="button-edit"
      >
        Edit Route
      </ActionButton>

      {!route.isOneTime && (
        <ActionButton
          variant="outline"
          onClick={() => handleAction(() => onDisable(route.id))}
          data-testid="button-disable"
        >
          {route.isDisabled ? "Enable Route" : "Disable Route"}
        </ActionButton>
      )}

      <ActionButton
        variant="outline"
        className="text-red-600"
        onClick={() => setShowDeleteConfirm(true)}
        data-testid="button-delete"
      >
        Delete Route
      </ActionButton>
    </div>
  );

  const renderEarlyPrompt = () => (
    <div className="space-y-4">
      <div className="bg-amber-500/10 rounded-lg p-4 text-center">
        <AlertTriangle className="h-8 w-8 mx-auto text-amber-500 mb-2" />
        <p className="font-medium">This route is scheduled for later</p>
        <p className="text-sm text-muted-foreground">
          Pickup time: {route.pickupTime}
        </p>
      </div>

      <div className="space-y-2">
        {route.isOneTime ? (
          <Button
            variant="destructive"
            className="w-full h-12"
            onClick={handleEarlyDelete}
            data-testid="button-early-delete"
          >
            <Trash2 className="h-5 w-5 mr-2" />
            Delete This Route
          </Button>
        ) : (
          <Button
            variant="default"
            className="w-full h-12 bg-amber-500 hover:bg-amber-600"
            onClick={handleEarlyDisable}
            data-testid="button-early-disable"
          >
            <Ban className="h-5 w-5 mr-2" />
            Disable for This Week
          </Button>
        )}
        
        <Button
          variant="outline"
          className="w-full h-12"
          onClick={handleContinueComplete}
          data-testid="button-continue-complete"
        >
          <Check className="h-5 w-5 mr-2" />
          Complete Anyway
        </Button>
        
        <Button
          variant="ghost"
          className="w-full h-12"
          onClick={() => setShowEarlyPrompt(false)}
          data-testid="button-cancel-early"
        >
          Cancel
        </Button>
      </div>
    </div>
  );

  const renderDurationInput = () => (
    <div className="space-y-4">
      <div className="bg-muted/50 rounded-lg p-4 text-center">
        <Clock className="h-8 w-8 mx-auto text-primary mb-2" />
        <p className="font-medium">How long did this ride take?</p>
        <p className="text-sm text-muted-foreground">Enter the duration for billing</p>
      </div>

      <div className="flex gap-4">
        <div className="flex-1">
          <Label htmlFor="hours" className="text-sm text-muted-foreground">Hours</Label>
          <Input
            id="hours"
            type="number"
            min="0"
            max="12"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            className="text-center text-lg h-14"
            data-testid="input-hours"
          />
        </div>
        <div className="flex-1">
          <Label htmlFor="minutes" className="text-sm text-muted-foreground">Minutes</Label>
          <Input
            id="minutes"
            type="number"
            min="0"
            max="59"
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
            className="text-center text-lg h-14"
            data-testid="input-minutes"
          />
        </div>
      </div>

      <div className="flex gap-2">
        <Button
          variant="outline"
          className="flex-1 h-12"
          onClick={() => setShowDurationInput(false)}
          data-testid="button-cancel-duration"
        >
          Cancel
        </Button>
        <Button
          className="flex-1 h-12"
          onClick={handleSubmitDuration}
          data-testid="button-submit-duration"
        >
          <Check className="h-5 w-5 mr-2" />
          Complete Ride
        </Button>
      </div>
    </div>
  );

  const renderContent = () => {
    if (showEarlyPrompt) return renderEarlyPrompt();
    if (showDurationInput) return renderDurationInput();
    return renderActionButtons();
  };

  const displayNames = route.clientNames?.filter((n): n is string => !!n).join(", ") || "Unknown";
  const isRecurring = !route.isOneTime;
  
  const sheetTitle = route.assignerName
    ? `${route.assignerName}'s Route`
    : `${displayNames}'s Route`;

  return (
    <Drawer open={open} onOpenChange={handleClose} snapPoints={[0.4, 0.55, 1]} fadeFromIndex={2} activeSnapPoint={snap} setActiveSnapPoint={setSnap} shouldScaleBackground={false} dismissible={false} modal={false}>
      <DrawerContent
        overlayClassName="bg-transparent pointer-events-none"
        noCloseOnOverlayClick
      >
        <DrawerHeader className="text-left pb-2 shrink-0">
          <DrawerTitle className="tracking-tight text-lg font-bold">{sheetTitle}</DrawerTitle>
        </DrawerHeader>
        
        <div className={cn("flex-1 overflow-x-hidden scrollbar-hide pb-4 px-4 space-y-6", snap === 1 ? "overflow-y-auto" : "overflow-hidden")}>
          {/* Status Section */}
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
          
          {/* Route Details Section */}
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

          {/* Client Contact Section */}
          {(contactInfo?.phone || secondaryContactInfo?.phone) && (
            <>
              <Separator />
              <section className="space-y-3">
                {contactInfo?.phone && (
                  <ClientContactCard
                    name={contactInfo.name}
                    phone={contactInfo.phone}
                    label={secondaryContactInfo?.phone ? "Dispatcher" : "Contact"}
                    isCompleted={route.isCompleted}
                    data-testid="contact-card-primary"
                  />
                )}
                {secondaryContactInfo?.phone && (
                  <ClientContactCard
                    name={secondaryContactInfo.name}
                    phone={secondaryContactInfo.phone}
                    sharedFrom={route.assignerName}
                    isCompleted={route.isCompleted}
                    data-testid="contact-card-secondary"
                  />
                )}
              </section>
            </>
          )}

          {/* Note Section */}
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

          {/* Actions Section */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Actions</h3>
            {renderContent()}
          </section>
        </div>
      </DrawerContent>

      <ConfirmSheet
        open={showDeleteConfirm}
        onOpenChange={setShowDeleteConfirm}
        title="Delete this route?"
        description={`This route${route.clientNames?.length ? ` for ${route.clientNames.join(", ")}` : ""} will be permanently deleted. This action cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={() => {
          onDelete(route.id);
          setShowDeleteConfirm(false);
          onOpenChange(false);
        }}
        variant="destructive"
        data-testid-confirm="button-confirm-delete-route"
        data-testid-cancel="button-cancel-delete-route"
      />
    </Drawer>
  );
}
