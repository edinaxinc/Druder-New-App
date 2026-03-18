import { Route } from "@shared/schema";
import { CompactRouteCard } from "./compact-route-card";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Calendar, CheckCircle } from "lucide-react";
import { format } from "date-fns";
import emptyStateImage from "@assets/ChatGPT_Image_Feb_4,_2026,_11_31_55_PM_1770587183204.png";

interface TodaySectionProps {
  routes: Route[];
  onToggleComplete: (id: string) => void;
  onOpenActions: (route: Route) => void;
  getRouteColors?: (route: Route) => string[];
  getDisplayLabel?: (route: Route) => string | undefined;
  dateString?: string;
  bidCounts?: Record<string, number>;
  pendingSyncIds?: Set<string>;
  hasSyncFailedForRouteId?: (id: string) => boolean;
}

export function TodaySection({ routes, onToggleComplete, onOpenActions, getRouteColors, getDisplayLabel, dateString, bidCounts, pendingSyncIds, hasSyncFailedForRouteId }: TodaySectionProps) {
  const completedCount = routes.filter(r => r.isCompleted).length;
  const totalCount = routes.length;
  const allComplete = totalCount > 0 && completedCount === totalCount;

  const formattedDate = dateString ? (() => {
    const [year, month, dayNum] = dateString.split('-').map(Number);
    return format(new Date(year, month - 1, dayNum), "EEEE, MMMM d, yyyy");
  })() : null;

  const upcomingRoutes = routes
    .filter(r => !r.isCompleted)
    .sort((a, b) => {
      const timeA = a.pickupTime || "23:59";
      const timeB = b.pickupTime || "23:59";
      return timeA.localeCompare(timeB);
    });

  const completedRoutes = routes
    .filter(r => r.isCompleted)
    .sort((a, b) => {
      const timeA = a.timerEnded ? new Date(a.timerEnded).getTime() : 0;
      const timeB = b.timerEnded ? new Date(b.timerEnded).getTime() : 0;
      return timeB - timeA;
    });

  return (
    <section className="mb-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            <h2 className="text-xl font-bold" data-testid="text-today-header">Today's Routes</h2>
          </div>
          {formattedDate && (
            <span className="text-sm text-muted-foreground ml-7">{formattedDate}</span>
          )}
        </div>
        {totalCount > 0 && (
          <Badge
            variant={allComplete ? "default" : "secondary"}
            className="text-sm"
          >
            {completedCount}/{totalCount}
          </Badge>
        )}
      </div>

      {routes.length === 0 ? (
        <Card className="p-8 text-center rounded-[20px]">
          <img 
            src={emptyStateImage} 
            alt="No routes" 
            className="w-36 h-36 object-contain mx-auto mb-4"
            data-testid="img-empty-today"
          />
          <p className="text-muted-foreground">No routes scheduled for today</p>
          <p className="text-sm text-muted-foreground/70 mt-1">
            Tap the + button to add a new route
          </p>
        </Card>
      ) : (
        <div className="space-y-2">
          {upcomingRoutes.map((route) => (
            <CompactRouteCard
              key={route.id}
              route={route}
              onClick={() => onOpenActions(route)}
              clientColors={getRouteColors?.(route) || []}
              showCompletedStatus={true}
              displayLabel={getDisplayLabel?.(route)}
              bidCount={bidCounts?.[route.id]}
              hasPendingSync={pendingSyncIds?.has(route.id)} hasSyncFailed={hasSyncFailedForRouteId?.(route.id)}
            />
          ))}

          {completedRoutes.length > 0 && upcomingRoutes.length > 0 && (
            <div className="flex items-center gap-3 py-3">
              <div className="flex-1 h-px bg-border" />
              <span className="text-xs text-muted-foreground font-medium uppercase tracking-wide flex items-center gap-1.5">
                <CheckCircle className="h-3.5 w-3.5" />
                Today's Completed
              </span>
              <div className="flex-1 h-px bg-border" />
            </div>
          )}

          {completedRoutes.map((route) => (
            <CompactRouteCard
              key={route.id}
              route={route}
              onClick={() => onOpenActions(route)}
              clientColors={getRouteColors?.(route) || []}
              showCompletedStatus={true}
              displayLabel={getDisplayLabel?.(route)}
              bidCount={bidCounts?.[route.id]}
              hasPendingSync={pendingSyncIds?.has(route.id)} hasSyncFailed={hasSyncFailedForRouteId?.(route.id)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
