import { Route, DayOfWeek, DAY_LABELS } from "@shared/schema";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { RouteCard } from "./route-card";
import { format } from "date-fns";

interface ContactInfo {
  name: string;
  phone: string;
}

interface DayAccordionProps {
  day: DayOfWeek;
  routes: Route[];
  onToggleComplete: (id: string) => void;
  onOpenActions: (route: Route) => void;
  getClientColors?: (clientIds: string[] | null | undefined) => string[];
  getRouteColors?: (route: Route) => string[];
  getRouteContactInfo?: (route: Route) => ContactInfo | null;
  getSecondaryContactInfo?: (route: Route) => ContactInfo | null;
  dateString?: string;
}

export function DayAccordion({ day, routes, onToggleComplete, onOpenActions, getClientColors, getRouteColors, getRouteContactInfo, getSecondaryContactInfo, dateString }: DayAccordionProps) {
  const completedCount = routes.filter(r => r.isCompleted).length;
  const totalCount = routes.length;

  if (totalCount === 0) return null;

  const formattedDate = dateString ? (() => {
    const [year, month, dayNum] = dateString.split('-').map(Number);
    return format(new Date(year, month - 1, dayNum), "MMM d, yyyy");
  })() : null;

  return (
    <Accordion type="single" collapsible className="w-full">
      <AccordionItem value={day} className="border rounded-lg bg-card px-4">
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
          <div className="space-y-3 pb-2">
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
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
