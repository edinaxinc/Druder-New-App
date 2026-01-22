import { Route } from "@shared/schema";
import { RouteCard } from "./route-card";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Calendar, CheckCircle } from "lucide-react";
import { format } from "date-fns";

interface ContactInfo {
  name: string;
  phone: string;
}

interface TodaySectionProps {
  routes: Route[];
  onToggleComplete: (id: string) => void;
  onOpenActions: (route: Route) => void;
  getClientColors?: (clientIds: string[] | null | undefined) => string[];
  getRouteColors?: (route: Route) => string[];
  getRouteContactInfo?: (route: Route) => ContactInfo | null;
  getSecondaryContactInfo?: (route: Route) => ContactInfo | null;
  dateString?: string;
}

export function TodaySection({ routes, onToggleComplete, onOpenActions, getClientColors, getRouteColors, getRouteContactInfo, getSecondaryContactInfo, dateString }: TodaySectionProps) {
  const completedCount = routes.filter(r => r.isCompleted).length;
  const totalCount = routes.length;
  const allComplete = totalCount > 0 && completedCount === totalCount;

  const formattedDate = dateString ? (() => {
    const [year, month, dayNum] = dateString.split('-').map(Number);
    return format(new Date(year, month - 1, dayNum), "MMM d, yyyy");
  })() : null;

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
        <Card className="p-8 text-center">
          <CheckCircle className="h-12 w-12 mx-auto text-muted-foreground/50 mb-3" />
          <p className="text-muted-foreground">No routes scheduled for today</p>
          <p className="text-sm text-muted-foreground/70 mt-1">
            Tap the + button to add a new route
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {routes.map((route) => (
            <RouteCard
              key={route.id}
              route={route}
              onToggleComplete={onToggleComplete}
              onOpenActions={onOpenActions}
              clientColors={getRouteColors?.(route) || getClientColors?.(route.clientIds) || []}
              contactInfo={getRouteContactInfo?.(route)}
              secondaryContactInfo={getSecondaryContactInfo?.(route)}
              showDetails={false}
            />
          ))}
        </div>
      )}
    </section>
  );
}
