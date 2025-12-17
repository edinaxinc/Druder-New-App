import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Route } from "@shared/schema";
import { Check, Ban, Trash2, X, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";

interface RouteActionsSheetProps {
  route: Route | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onMarkComplete: (id: string) => void;
  onDisable: (id: string) => void;
  onDelete: (id: string) => void;
  onEdit: (route: Route) => void;
}

export function RouteActionsSheet({
  route,
  open,
  onOpenChange,
  onMarkComplete,
  onDisable,
  onDelete,
  onEdit,
}: RouteActionsSheetProps) {
  if (!route) return null;

  const handleAction = (action: () => void) => {
    action();
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-xl">
        <SheetHeader className="text-left pb-4">
          <SheetTitle className="text-lg">{route.kidName}'s Route</SheetTitle>
        </SheetHeader>

        <div className="space-y-2">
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
