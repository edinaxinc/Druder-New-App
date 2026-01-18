import { Route } from "@shared/schema";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { cn, formatTime } from "@/lib/utils";
import { MapPin, Clock, MoreVertical, AlertCircle, Repeat, Home, School, Church, UtensilsCrossed, Store, Building2, Trees, Hospital } from "lucide-react";
import { Button } from "@/components/ui/button";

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

interface RouteCardProps {
  route: Route;
  onToggleComplete: (id: string) => void;
  onOpenActions: (route: Route) => void;
  kidColors?: string[];
}

function MultiColorBorder({ colors }: { colors: string[] }) {
  if (colors.length === 0) return null;
  if (colors.length === 1) {
    return (
      <div 
        className="absolute left-0 top-0 bottom-0 w-1 rounded-l-lg"
        style={{ backgroundColor: colors[0] }}
      />
    );
  }
  
  const stripeHeight = 100 / colors.length;
  return (
    <div className="absolute left-0 top-0 bottom-0 w-1 rounded-l-lg overflow-hidden">
      {colors.map((color, index) => (
        <div 
          key={index}
          className="w-full"
          style={{ 
            backgroundColor: color, 
            height: `${stripeHeight}%`,
          }}
        />
      ))}
    </div>
  );
}

export function RouteCard({ route, onToggleComplete, onOpenActions, kidColors = [] }: RouteCardProps) {
  const isDisabled = route.isDisabled;
  const isCompleted = route.isCompleted;
  const isRecurring = !route.isOneTime;
  
  const displayNames = route.kidNames?.filter((n): n is string => !!n).join(", ") || "Unknown";

  return (
    <Card
      className={cn(
        "p-4 hover-elevate active-elevate-2 cursor-pointer transition-all duration-200 relative",
        isDisabled && "opacity-50",
        isCompleted && "bg-muted/50"
      )}
      style={kidColors.length > 0 ? { paddingLeft: '1.25rem' } : undefined}
      onClick={() => onOpenActions(route)}
      data-testid={`card-route-${route.id}`}
    >
      <MultiColorBorder colors={kidColors} />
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
            {displayNames}
          </h3>

          <div className="bg-muted/50 dark:bg-muted/30 rounded-lg p-3 space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-9 h-9 rounded-full bg-primary/10 dark:bg-primary/20">
                {getAddressIcon(route.fromAddressIcon)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">From</span>
                </div>
                {route.fromAddressName ? (
                  <>
                    <p className={cn("font-semibold text-base truncate", isCompleted && "line-through text-muted-foreground")}>
                      {route.fromAddressName}
                    </p>
                    <p className={cn("text-xs text-muted-foreground truncate", isCompleted && "line-through")}>
                      {route.fromAddress}
                    </p>
                  </>
                ) : (
                  <p className={cn("font-medium truncate", isCompleted && "line-through text-muted-foreground")}>
                    {route.fromAddress}
                  </p>
                )}
              </div>
            </div>
            
            <div className="border-t border-border/50" />
            
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-9 h-9 rounded-full bg-primary/10 dark:bg-primary/20">
                {getAddressIcon(route.toAddressIcon)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">To</span>
                </div>
                {route.toAddressName ? (
                  <>
                    <p className={cn("font-semibold text-base truncate", isCompleted && "line-through text-muted-foreground")}>
                      {route.toAddressName}
                    </p>
                    <p className={cn("text-xs text-muted-foreground truncate", isCompleted && "line-through")}>
                      {route.toAddress}
                    </p>
                  </>
                ) : (
                  <p className={cn("font-medium truncate", isCompleted && "line-through text-muted-foreground")}>
                    {route.toAddress}
                  </p>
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
