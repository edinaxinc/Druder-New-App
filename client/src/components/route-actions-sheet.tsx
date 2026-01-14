import { useState, useEffect } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Route } from "@shared/schema";
import { Check, Ban, Trash2, X, Pencil, Play, Square, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

interface RouteActionsSheetProps {
  route: Route | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onMarkComplete: (id: string) => void;
  onDisable: (id: string) => void;
  onDelete: (id: string) => void;
  onEdit: (route: Route) => void;
  onStartTimer?: (id: string) => void;
  onStopTimer?: (id: string) => void;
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
}: RouteActionsSheetProps) {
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

  if (!route) return null;

  const handleAction = (action: () => void) => {
    action();
    onOpenChange(false);
  };

  const isTimerRunning = route.timerStarted && !route.timerEnded;
  const hasTimerCompleted = route.timerStarted && route.timerEnded;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-xl">
        <SheetHeader className="text-left pb-4">
          <SheetTitle className="text-lg">{route.kidName}'s Route</SheetTitle>
        </SheetHeader>

        <div className="space-y-2">
          {route.isOneTime && onStartTimer && onStopTimer && (
            <>
              {isTimerRunning && (
                <div className="bg-primary/10 rounded-lg p-4 mb-4 text-center">
                  <div className="flex items-center justify-center gap-2 text-primary mb-1">
                    <Clock className="h-5 w-5 animate-pulse" />
                    <span className="font-medium">Timer Running</span>
                  </div>
                  <div className="text-2xl font-bold text-primary" data-testid="text-timer-duration">
                    {currentDuration}
                  </div>
                </div>
              )}
              
              {hasTimerCompleted && route.price !== null && (
                <div className="bg-green-500/10 rounded-lg p-4 mb-4 text-center">
                  <div className="flex items-center justify-center gap-2 text-green-600 mb-1">
                    <Check className="h-5 w-5" />
                    <span className="font-medium">Timer Completed</span>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Duration: {formatDuration(route.timerStarted, route.timerEnded)}
                  </div>
                  <div className="text-xl font-bold text-green-600" data-testid="text-timer-price">
                    ${route.price.toFixed(2)}
                  </div>
                </div>
              )}

              {!isTimerRunning && !route.isCompleted && (
                <Button
                  variant="default"
                  className="w-full justify-start h-14 text-base bg-green-600 hover:bg-green-700"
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
                  className="w-full justify-start h-14 text-base bg-red-600 hover:bg-red-700"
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
            className="w-full justify-start h-14 text-base"
            onClick={() => handleAction(() => onEdit(route))}
            data-testid="button-edit"
          >
            <Pencil className="h-5 w-5 mr-3" />
            Edit Route
          </Button>

          <Button
            variant="ghost"
            className={cn(
              "w-full justify-start h-14 text-base",
              route.isCompleted && "bg-muted"
            )}
            onClick={() => handleAction(() => onMarkComplete(route.id))}
            disabled={route.isDisabled}
            data-testid="button-mark-complete"
          >
            <Check className="h-5 w-5 mr-3" />
            {route.isCompleted ? "Mark as Incomplete" : "Mark as Complete"}
          </Button>

          <Button
            variant="ghost"
            className={cn(
              "w-full justify-start h-14 text-base",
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
            className="w-full justify-start h-14 text-base text-destructive hover:text-destructive"
            onClick={() => handleAction(() => onDelete(route.id))}
            data-testid="button-delete"
          >
            <Trash2 className="h-5 w-5 mr-3" />
            Delete Route
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
