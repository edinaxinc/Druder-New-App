import { Route, DayOfWeek, DAY_LABELS } from "@shared/schema";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { RouteCard } from "./route-card";

interface DayAccordionProps {
  day: DayOfWeek;
  routes: Route[];
  onToggleComplete: (id: string) => void;
  onOpenActions: (route: Route) => void;
  getKidColors?: (kidIds: string[] | null | undefined) => string[];
}

export function DayAccordion({ day, routes, onToggleComplete, onOpenActions, getKidColors }: DayAccordionProps) {
  const completedCount = routes.filter(r => r.isCompleted).length;
  const totalCount = routes.length;

  if (totalCount === 0) return null;

  return (
    <Accordion type="single" collapsible className="w-full">
      <AccordionItem value={day} className="border rounded-lg bg-card px-4">
        <AccordionTrigger
          className="hover:no-underline py-4"
          data-testid={`accordion-trigger-${day}`}
        >
          <div className="flex items-center justify-between w-full pr-2 gap-2">
            <span className="font-semibold text-lg">{DAY_LABELS[day]}</span>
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
                kidColors={getKidColors?.(route.kidIds) || []}
              />
            ))}
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
