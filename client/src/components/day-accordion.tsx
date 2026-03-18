import { Route, DayOfWeek, DAY_LABELS } from "@shared/schema";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { CompactRouteCard } from "./compact-route-card";
import { format } from "date-fns";

interface DayAccordionProps {
  day: DayOfWeek;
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

export function DayAccordion({ day, routes, onToggleComplete, onOpenActions, getRouteColors, getDisplayLabel, dateString, bidCounts, pendingSyncIds, hasSyncFailedForRouteId }: DayAccordionProps) {
  const completedCount = routes.filter(r => r.isCompleted).length;
  const totalCount = routes.length;

  if (totalCount === 0) return null;

  const formattedDate = dateString ? (() => {
    const [year, month, dayNum] = dateString.split('-').map(Number);
    return format(new Date(year, month - 1, dayNum), "MMM d, yyyy");
  })() : null;

  return (
    <Accordion type="single" collapsible className="w-full">
      <AccordionItem value={day} className="border rounded-[20px] bg-card px-4">
        <AccordionTrigger
          className="hover:no-underline py-4"
          data-testid={`accordion-trigger-${day}`}
        >
          <div className="flex items-center justify-between w-full pr-2 gap-2">
            <div className="flex flex-col items-start">
              <span className="font-semibold text-lg">{DAY_LABELS[day]}</span>
              {formattedDate && (
                <span className="text-xs text-muted-foreground">{formattedDate}</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="text-xs">
                {completedCount}/{totalCount} done
              </Badge>
            </div>
          </div>
        </AccordionTrigger>
        <AccordionContent>
          <div className="space-y-2 pb-2">
            {routes.map((route) => (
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
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
