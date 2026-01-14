import { Route } from "@shared/schema";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { cn, formatTime } from "@/lib/utils";
import { MapPin, Clock, MoreVertical, AlertCircle, Repeat, Home, School, Church, UtensilsCrossed, Store, Building2, Trees, Hospital } from "lucide-react";
import { Button } from "@/components/ui/button";

function getAddressIcon(iconId: string | null | undefined) {
  switch (iconId) {
    case "home": return <Home className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />;
    case "school": return <School className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />;
    case "synagogue": return <Church className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />;
    case "restaurant": return <UtensilsCrossed className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />;
    case "store": return <Store className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />;
    case "office": return <Building2 className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />;
    case "park": return <Trees className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />;
    case "hospital": return <Hospital className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />;
    case "other":
    default: return <MapPin className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />;
  }
}

interface RouteCardProps {
  route: Route;
  onToggleComplete: (id: string) => void;
  onOpenActions: (route: Route) => void;
  kidColor?: string;
}

export function RouteCard({ route, onToggleComplete, onOpenActions, kidColor }: RouteCardProps) {
  const isDisabled = route.isDisabled;
  const isCompleted = route.isCompleted;
  const isRecurring = !route.isOneTime;

  return (
    <Card
      className={cn(
        "p-4 hover-elevate active-elevate-2 cursor-pointer transition-all duration-200",
        isDisabled && "opacity-50",
        isCompleted && "bg-muted/50"
      )}
      style={kidColor ? { borderLeftWidth: 4, borderLeftColor: kidColor } : undefined}
      onClick={() => onOpenActions(route)}
      data-testid={`card-route-${route.id}`}
    >
      <div className="flex items-start gap-3">
        <div
          className="pt-1"
          onClick={(e) => {
            e.stopPropagation();
            if (!isDisabled) {
              onToggleComplete(route.id);
            }
          }}
        >
          <Checkbox
            checked={isCompleted}
            disabled={isDisabled}
            className="h-5 w-5"
            data-testid={`checkbox-route-${route.id}`}
          />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-2">
            <Badge className="flex items-center gap-1 bg-black text-white dark:bg-white dark:text-black font-semibold px-3 py-1">
              <Clock className="h-3.5 w-3.5" />
              {formatTime(route.pickupTime)}
            </Badge>
            {isRecurring ? (
              <Badge variant="default" className="text-xs flex items-center gap-1">
                <Repeat className="h-3 w-3" />
                Recurring
              </Badge>
            ) : (
              <Badge variant="outline" className="text-xs flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />
                One-time
              </Badge>
            )}
          </div>

          <h3
            className={cn(
              "font-semibold text-base mb-2",
              isCompleted && "line-through text-muted-foreground"
            )}
            data-testid={`text-kid-name-${route.id}`}
          >
            {route.kidName}
          </h3>

          <div className="space-y-2 text-sm">
            <div className="flex items-start gap-2">
              {getAddressIcon(route.fromAddressIcon)}
              <div>
                <div className="flex items-center gap-1">
                  <span className="text-muted-foreground">From:</span>
                  {route.fromAddressName ? (
                    <span className={cn("font-medium", isCompleted && "line-through text-muted-foreground")}>
                      {route.fromAddressName}
                    </span>
                  ) : (
                    <span className={cn(isCompleted && "line-through text-muted-foreground")}>
                      {route.fromAddress}
                    </span>
                  )}
                </div>
                {route.fromAddressName && (
                  <span className={cn("text-xs text-muted-foreground", isCompleted && "line-through")}>
                    {route.fromAddress}
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-start gap-2">
              {getAddressIcon(route.toAddressIcon)}
              <div>
                <div className="flex items-center gap-1">
                  <span className="text-muted-foreground">To:</span>
                  {route.toAddressName ? (
                    <span className={cn("font-medium", isCompleted && "line-through text-muted-foreground")}>
                      {route.toAddressName}
                    </span>
                  ) : (
                    <span className={cn(isCompleted && "line-through text-muted-foreground")}>
                      {route.toAddress}
                    </span>
                  )}
                </div>
                {route.toAddressName && (
                  <span className={cn("text-xs text-muted-foreground", isCompleted && "line-through")}>
                    {route.toAddress}
                  </span>
                )}
              </div>
            </div>
          </div>

          {route.driverName && (
            <p className="text-xs text-muted-foreground mt-2">
              Driver: {route.driverName}
            </p>
          )}

          {route.note && (
            <p className="text-xs text-muted-foreground mt-2 italic">
              {route.note}
            </p>
          )}
        </div>

        <Button
          size="icon"
          variant="ghost"
          onClick={(e) => {
            e.stopPropagation();
            onOpenActions(route);
          }}
          data-testid={`button-actions-${route.id}`}
        >
          <MoreVertical className="h-5 w-5" />
        </Button>
      </div>
    </Card>
  );
}
