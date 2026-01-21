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
import { Route } from "@shared/schema";
import { Check, Ban, Trash2, X, Pencil, Clock, Play, Square, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { RouteCard } from "./route-card";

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
  kidColors?: string[];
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
  kidColors = [],
}: RouteActionsSheetProps) {
  const [showDurationInput, setShowDurationInput] = useState(false);
  const [showEarlyPrompt, setShowEarlyPrompt] = useState(false);
  const [hours, setHours] = useState("0");
  const [minutes, setMinutes] = useState("30");
  const [currentDuration, setCurrentDuration] = useState("");

  useEffect(() => {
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
  }, [route?.timerStarted, route?.timerEnded]);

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

  return (
    <Sheet open={open} onOpenChange={handleClose}>
      <SheetContent 
        side="bottom" 
        className="rounded-t-xl h-[85vh] flex flex-col"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <SheetHeader className="text-left pb-2 shrink-0">
          <SheetTitle className="text-lg">{route.kidNames && route.kidNames.length > 0 ? `${route.kidNames.join(", ")}'s Route` : "Route Details"}</SheetTitle>
        </SheetHeader>
        
        <div className="flex-1 overflow-y-auto scrollbar-hide mb-4">
          <RouteCard
            route={route}
            onToggleComplete={() => {}}
            onOpenActions={() => {}}
            kidColors={kidColors}
            showDetails={true}
          />
        </div>

        <div className="shrink-0 space-y-2 pb-4">
        {showEarlyPrompt ? (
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
        ) : showDurationInput ? (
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
        ) : (
          <div className="space-y-2">
            {route.isOneTime && onStartTimer && onStopTimer && (
              <>
                {isTimerRunning && (
                  <div className="bg-primary/10 rounded-lg p-3 mb-2 text-center">
                    <div className="flex items-center justify-center gap-2 text-primary">
                      <Clock className="h-4 w-4 animate-pulse" />
                      <span className="text-sm font-medium">Timer Running</span>
                    </div>
                    <div className="text-xl font-bold text-primary" data-testid="text-timer-duration">
                      {currentDuration}
                    </div>
                  </div>
                )}
                
                {hasTimerCompleted && route.price !== null && (
                  <div className="bg-green-500/10 rounded-lg p-3 mb-2 text-center">
                    <div className="flex items-center justify-center gap-2 text-green-600">
                      <Check className="h-4 w-4" />
                      <span className="text-sm font-medium">Timer Completed</span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Duration: {formatDuration(route.timerStarted, route.timerEnded)}
                    </div>
                    <div className="text-lg font-bold text-green-600" data-testid="text-timer-price">
                      ${route.price.toFixed(2)}
                    </div>
                  </div>
                )}

                {!isTimerRunning && !route.isCompleted && !hasTimerCompleted && (
                  <Button
                    variant="default"
                    className="w-full justify-start h-12 text-base bg-green-600 hover:bg-green-700"
                    onClick={() => handleAction(() => onStartTimer(route.id))}
                    data-testid="button-start-timer"
                  >
                    <Play className="h-5 w-5 mr-3" />
                    Start Timer
                  </Button>
                )}

                {isTimerRunning && (
                  <Button
                    variant="default"
                    className="w-full justify-start h-12 text-base bg-red-600 hover:bg-red-700"
                    onClick={() => handleAction(() => onStopTimer(route.id))}
                    data-testid="button-stop-timer"
                  >
                    <Square className="h-5 w-5 mr-3" />
                    Stop Timer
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

            <Button
              variant="ghost"
              className={cn(
                "w-full justify-start h-12 text-base",
                route.isCompleted && "bg-muted"
              )}
              onClick={handleMarkComplete}
              disabled={route.isDisabled}
              data-testid="button-mark-complete"
            >
              <Check className="h-5 w-5 mr-3" />
              {route.isCompleted ? "Mark as Incomplete" : "Mark as Complete"}
            </Button>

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
        )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
