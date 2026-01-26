import { useState, useEffect } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Route } from "@shared/schema";
import { Check, Ban, Trash2, X, Pencil, Clock, Play, Square, AlertTriangle, MapPin, Navigation, Phone, Copy, StickyNote, Repeat, Home, School, Church, UtensilsCrossed, Store, Building2, Trees, Hospital, Octagon, Car, Timer } from "lucide-react";
import { cn, formatTime } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Separator } from "@/components/ui/separator";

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
  clientColors?: string[];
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
  clientColors = [],
}: RouteActionsSheetProps) {
  const { toast } = useToast();
  const [showDurationInput, setShowDurationInput] = useState(false);
  const [showEarlyPrompt, setShowEarlyPrompt] = useState(false);
  const [hours, setHours] = useState("0");
  const [minutes, setMinutes] = useState("30");
  const [currentDuration, setCurrentDuration] = useState("");
  const [copiedPhone, setCopiedPhone] = useState<string | null>(null);

  useEffect(() => {
    // Handle multi-state timer - use drivingStartTime or waitingStartTime based on state
    if ((route?.timerState === "driving" || route?.timerState === "driving_return") && route?.drivingStartTime) {
      const updateDuration = () => {
        setCurrentDuration(formatDuration(new Date(route.drivingStartTime!), null));
      };
      updateDuration();
      const interval = setInterval(updateDuration, 1000);
      return () => clearInterval(interval);
    }
    
    if (route?.timerState === "waiting" && route?.waitingStartTime) {
      const updateDuration = () => {
        setCurrentDuration(formatDuration(new Date(route.waitingStartTime!), null));
      };
      updateDuration();
      const interval = setInterval(updateDuration, 1000);
      return () => clearInterval(interval);
    }
    
    // Handle legacy timer (uses timerStarted/timerEnded)
    if (!route?.timerStarted || route?.timerEnded) {
      setCurrentDuration("");
      return;
    }

    const updateDuration = () => {
      setCurrentDuration(formatDuration(route.timerStarted, null));
    };

    updateDuration();
    const interval = setInterval(updateDuration, 1000);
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
    }
    onOpenChange(isOpen);
  };

  if (!route) return null;

  const isTimerRunning = route.timerStarted && !route.timerEnded;
  const hasTimerCompleted = route.timerStarted && route.timerEnded;

  const renderActionButtons = () => (
    <div className="space-y-2">
      {/* Multi-state timer buttons for ONE-TIME routes */}
      {route.isOneTime && onStartDriving && onCompleteRoute && (
        <>
          {/* ONE-WAY: Start Driving → Complete Ride */}
          {!route.isRoundTrip && route.timerState === "idle" && !route.isCompleted && (
            <Button
              variant="default"
              className="w-full justify-start h-12 text-base bg-green-600 hover:bg-green-700"
              onClick={() => onStartDriving(route.id)}
              data-testid="button-start-driving"
            >
              <Play className="h-5 w-5 mr-3" />
              Start Driving
            </Button>
          )}

          {!route.isRoundTrip && route.timerState === "driving" && (
            <Button
              variant="default"
              className="w-full justify-start h-12 text-base bg-blue-600 hover:bg-blue-700"
              onClick={() => onCompleteRoute(route.id)}
              data-testid="button-complete-ride"
            >
              <Check className="h-5 w-5 mr-3" />
              Complete Ride
            </Button>
          )}

          {/* ROUND-TRIP: Start → Arrived → Resume → Complete */}
          {route.isRoundTrip && route.timerState === "idle" && !route.isCompleted && (
            <Button
              variant="default"
              className="w-full justify-start h-12 text-base bg-green-600 hover:bg-green-700"
              onClick={() => onStartDriving(route.id)}
              data-testid="button-start"
            >
              <Play className="h-5 w-5 mr-3" />
              Start
            </Button>
          )}

          {/* First leg: driving to destination - show "Arrived at Location" */}
          {route.isRoundTrip && route.timerState === "driving" && onArrived && (
            <Button
              variant="default"
              className="w-full justify-start h-12 text-base bg-amber-500 hover:bg-amber-600"
              onClick={() => onArrived(route.id)}
              data-testid="button-arrived"
            >
              <MapPin className="h-5 w-5 mr-3" />
              Arrived at Location
            </Button>
          )}

          {/* Waiting at destination - show "Resume Driving" */}
          {route.isRoundTrip && route.timerState === "waiting" && onResumeDriving && (
            <Button
              variant="default"
              className="w-full justify-start h-12 text-base bg-green-600 hover:bg-green-700"
              onClick={() => onResumeDriving(route.id)}
              data-testid="button-resume-driving"
            >
              <Car className="h-5 w-5 mr-3" />
              Resume Driving
            </Button>
          )}

          {/* Return leg: driving back - show "Complete Route" */}
          {route.isRoundTrip && route.timerState === "driving_return" && (
            <Button
              variant="default"
              className="w-full justify-start h-12 text-base bg-blue-600 hover:bg-blue-700"
              onClick={() => onCompleteRoute(route.id)}
              data-testid="button-complete-route"
            >
              <Check className="h-5 w-5 mr-3" />
              Complete Route
            </Button>
          )}
        </>
      )}

      {/* Timer buttons for RECURRING routes - Start Route → Complete Route */}
      {!route.isOneTime && onStartDriving && onCompleteRoute && (
        <>
          {(!route.timerState || route.timerState === "idle") && !route.isCompleted && (
            <Button
              variant="default"
              className="w-full justify-start h-12 text-base bg-green-600 hover:bg-green-700"
              onClick={() => onStartDriving(route.id)}
              data-testid="button-start-route"
            >
              <Play className="h-5 w-5 mr-3" />
              Start Route
            </Button>
          )}

          {route.timerState === "driving" && (
            <Button
              variant="default"
              className="w-full justify-start h-12 text-base bg-blue-600 hover:bg-blue-700"
              onClick={() => onCompleteRoute(route.id)}
              data-testid="button-complete-route-recurring"
            >
              <Check className="h-5 w-5 mr-3" />
              Complete Route
            </Button>
          )}
        </>
      )}

      <Button
        variant="ghost"
        className="w-full justify-start h-12 text-base"
        onClick={() => handleAction(() => onEdit(route))}
        data-testid="button-edit"
      >
        <Pencil className="h-5 w-5 mr-3" />
        Edit Route
      </Button>

      {/* Disable Route - only for recurring routes */}
      {!route.isOneTime && (
        <Button
          variant="ghost"
          className={cn(
            "w-full justify-start h-12 text-base",
            route.isDisabled && "bg-muted"
          )}
          onClick={() => handleAction(() => onDisable(route.id))}
          data-testid="button-disable"
        >
          {route.isDisabled ? (
            <>
              <X className="h-5 w-5 mr-3" />
              Enable Route
            </>
          ) : (
            <>
              <Ban className="h-5 w-5 mr-3" />
              Disable Route
            </>
          )}
        </Button>
      )}

      <Button
        variant="ghost"
        className="w-full justify-start h-12 text-base text-destructive hover:text-destructive"
        onClick={() => handleAction(() => onDelete(route.id))}
        data-testid="button-delete"
      >
        <Trash2 className="h-5 w-5 mr-3" />
        Delete Route
      </Button>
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
  
  const handleCopyPhone = (phone: string, contactId: string) => {
    navigator.clipboard.writeText(phone);
    setCopiedPhone(contactId);
    toast({ title: "Phone number copied", variant: "success" });
    setTimeout(() => setCopiedPhone(null), 2000);
  };

  return (
    <Sheet open={open} onOpenChange={handleClose}>
      <SheetContent 
        side="bottom" 
        className="rounded-t-xl h-[90vh] flex flex-col"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <SheetHeader className="text-left pb-2 shrink-0">
          <SheetTitle className="text-lg">{displayNames}'s Route</SheetTitle>
        </SheetHeader>
        
        <div className="flex-1 overflow-y-auto scrollbar-hide pb-4 space-y-6">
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
                  <Car className="h-3.5 w-3.5" />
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
            <div className="bg-muted/50 dark:bg-muted/30 rounded-lg p-3 space-y-3">
              {/* From */}
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-9 h-9 rounded-full bg-primary/10 dark:bg-primary/20">
                  {getAddressIcon(route.fromAddressIcon)}
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">From</span>
                  {route.fromAddressName ? (
                    <>
                      <p className={cn("font-semibold text-base truncate", route.isCompleted && "line-through text-muted-foreground")}>
                        {route.fromAddressName}
                      </p>
                      <p className={cn("text-xs text-muted-foreground truncate", route.isCompleted && "line-through")}>
                        {route.fromAddress}
                      </p>
                    </>
                  ) : (
                    <p className={cn("font-medium truncate", route.isCompleted && "line-through text-muted-foreground")}>
                      {route.fromAddress}
                    </p>
                  )}
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  className="shrink-0"
                  onClick={() => openGoogleMaps(route.fromAddress)}
                  data-testid="button-maps-from"
                >
                  <Navigation className="h-4 w-4 text-primary" />
                </Button>
              </div>

              {/* Stops */}
              {route.stops && route.stops.length > 0 && (
                <>
                  <div className="border-t border-border/50" />
                  {route.stops.filter((s): s is string => !!s).map((stop, index) => (
                    <div key={index} className="flex items-center gap-3">
                      <div className="flex items-center justify-center w-9 h-9 rounded-full bg-amber-500/10 dark:bg-amber-500/20">
                        <Octagon className="h-5 w-5 text-amber-500 shrink-0" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="text-xs font-medium text-amber-600 dark:text-amber-400 uppercase tracking-wide">Stop {index + 1}</span>
                        <p className={cn("font-medium truncate", route.isCompleted && "line-through text-muted-foreground")}>
                          {stop}
                        </p>
                      </div>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="shrink-0"
                        onClick={() => openGoogleMaps(stop)}
                        data-testid={`button-maps-stop-${index}`}
                      >
                        <Navigation className="h-4 w-4 text-primary" />
                      </Button>
                    </div>
                  ))}
                </>
              )}
              
              <div className="border-t border-border/50" />
              
              {/* To */}
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-9 h-9 rounded-full bg-primary/10 dark:bg-primary/20">
                  {getAddressIcon(route.toAddressIcon)}
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">To</span>
                  {route.toAddressName ? (
                    <>
                      <p className={cn("font-semibold text-base truncate", route.isCompleted && "line-through text-muted-foreground")}>
                        {route.toAddressName}
                      </p>
                      <p className={cn("text-xs text-muted-foreground truncate", route.isCompleted && "line-through")}>
                        {route.toAddress}
                      </p>
                    </>
                  ) : (
                    <p className={cn("font-medium truncate", route.isCompleted && "line-through text-muted-foreground")}>
                      {route.toAddress}
                    </p>
                  )}
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  className="shrink-0"
                  onClick={() => openGoogleMaps(route.toAddress)}
                  data-testid="button-maps-to"
                >
                  <Navigation className="h-4 w-4 text-primary" />
                </Button>
              </div>

              {/* Round-trip return indicator */}
              {route.isRoundTrip && (
                <>
                  <div className="border-t border-border/50" />
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center w-9 h-9 rounded-full bg-blue-500/10 dark:bg-blue-500/20">
                      <Car className="h-5 w-5 text-blue-500 shrink-0" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-xs font-medium text-blue-600 dark:text-blue-400 uppercase tracking-wide">Return</span>
                      <p className="font-medium text-muted-foreground">Back to pickup location</p>
                    </div>
                  </div>
                </>
              )}
            </div>
          </section>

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

          {/* Timer Section */}
          {route.isOneTime && (
            <>
              <Separator />
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Timer</h3>
                
                {/* Multi-state timer display */}
                {route.timerState === "driving" && (
                  <div className="bg-green-500/10 rounded-lg p-4 text-center">
                    <div className="flex items-center justify-center gap-2 text-green-600">
                      <Car className="h-5 w-5 animate-pulse" />
                      <span className="text-sm font-medium">
                        {route.isRoundTrip ? "In Route - Driving" : "Driving"}
                      </span>
                    </div>
                    <div className="text-2xl font-bold text-green-600 mt-1" data-testid="text-driving-duration">
                      {currentDuration}
                    </div>
                    {route.totalDrivingSeconds && route.totalDrivingSeconds > 0 && (
                      <div className="text-xs text-muted-foreground mt-1">
                        Previous driving: {Math.floor(route.totalDrivingSeconds / 60)}m {route.totalDrivingSeconds % 60}s
                      </div>
                    )}
                  </div>
                )}

                {route.timerState === "waiting" && (
                  <div className="bg-amber-500/10 rounded-lg p-4 text-center">
                    <div className="flex items-center justify-center gap-2 text-amber-600">
                      <Clock className="h-5 w-5 animate-pulse" />
                      <span className="text-sm font-medium">Waiting at Location</span>
                    </div>
                    <div className="text-2xl font-bold text-amber-600 mt-1" data-testid="text-waiting-duration">
                      {currentDuration}
                    </div>
                    {route.totalDrivingSeconds && route.totalDrivingSeconds > 0 && (
                      <div className="text-xs text-muted-foreground mt-1">
                        Driving time: {Math.floor(route.totalDrivingSeconds / 60)}m {route.totalDrivingSeconds % 60}s
                      </div>
                    )}
                  </div>
                )}

                {route.timerState === "completed" && route.price !== null && (
                  <div className="bg-blue-500/10 rounded-lg p-4 text-center">
                    <div className="flex items-center justify-center gap-2 text-blue-600">
                      <Check className="h-5 w-5" />
                      <span className="text-sm font-medium">Route Completed</span>
                    </div>
                    <div className="flex items-center justify-center gap-4 mt-2 text-xs text-muted-foreground">
                      {route.totalDrivingSeconds !== null && route.totalDrivingSeconds > 0 && (
                        <span>Driving: {Math.floor(route.totalDrivingSeconds / 60)}m {route.totalDrivingSeconds % 60}s</span>
                      )}
                      {route.totalWaitingSeconds !== null && route.totalWaitingSeconds > 0 && (
                        <span>Waiting: {Math.floor(route.totalWaitingSeconds / 60)}m {route.totalWaitingSeconds % 60}s</span>
                      )}
                    </div>
                    <div className="text-2xl font-bold text-blue-600 mt-2" data-testid="text-timer-price">
                      ${route.price.toFixed(2)}
                    </div>
                  </div>
                )}
                
                {/* Legacy timer display for backwards compatibility */}
                {!route.timerState && isTimerRunning && (
                  <div className="bg-primary/10 rounded-lg p-4 text-center">
                    <div className="flex items-center justify-center gap-2 text-primary">
                      <Clock className="h-5 w-5 animate-pulse" />
                      <span className="text-sm font-medium">Timer Running</span>
                    </div>
                    <div className="text-2xl font-bold text-primary mt-1" data-testid="text-timer-duration">
                      {currentDuration}
                    </div>
                  </div>
                )}
                
                {!route.timerState && hasTimerCompleted && route.price !== null && (
                  <div className="bg-green-500/10 rounded-lg p-4 text-center">
                    <div className="flex items-center justify-center gap-2 text-green-600">
                      <Check className="h-5 w-5" />
                      <span className="text-sm font-medium">Timer Completed</span>
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      Duration: {formatDuration(route.timerStarted, route.timerEnded)}
                    </div>
                    <div className="text-2xl font-bold text-green-600 mt-1" data-testid="text-timer-price">
                      ${route.price.toFixed(2)}
                    </div>
                  </div>
                )}
                
                {(route.timerState === "idle" || (!route.timerState && !isTimerRunning && !hasTimerCompleted)) && (
                  <div className="bg-muted/50 rounded-lg p-4 text-center">
                    <Timer className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">Timer not started</p>
                  </div>
                )}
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
      </SheetContent>
    </Sheet>
  );
}
