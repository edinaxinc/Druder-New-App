import { useState, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import html2canvas from "html2canvas";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Route, DayOfWeek, DAY_LABELS, Client } from "@shared/schema";
import { Download, Calendar, CalendarDays, Clock, MapPin, Repeat, AlertCircle, ArrowRight, Car } from "lucide-react";
import { formatTime, getCurrentDayOfWeek, getOrderedDaysFromToday, isWeekend } from "@/lib/utils";
import { format } from "date-fns";

interface ExportSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  routes: Route[];
  clients: Client[];
}

function CompactRouteRow({ route, clientColors }: { route: Route; clientColors: string[] }) {
  const displayNames = route.clientNames?.filter((n): n is string => !!n).join(", ") || "Unknown";
  const isRecurring = !route.isOneTime;

  return (
    <div className="flex items-center gap-2 py-1.5 border-b border-border/30 last:border-0">
      {clientColors.length > 0 && (
        <div className="flex h-6 w-1 rounded overflow-hidden shrink-0">
          {clientColors.map((color, i) => (
            <div
              key={i}
              className="flex-1"
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      )}
      <span className="text-xs font-bold bg-muted px-1.5 py-0.5 rounded shrink-0">
        {formatTime(route.pickupTime)}
      </span>
      <span className="text-sm font-medium truncate flex-shrink-0 min-w-0 max-w-[80px]">
        {displayNames}
      </span>
      <div className="flex items-center gap-1 text-xs text-muted-foreground flex-1 min-w-0 truncate">
        <span className="truncate">{route.fromAddressName || route.fromAddress}</span>
        <ArrowRight className="h-3 w-3 shrink-0" />
        <span className="truncate">{route.toAddressName || route.toAddress}</span>
      </div>
      {!isRecurring && (
        <Badge variant="outline" className="text-[10px] px-1 py-0 h-4 shrink-0">
          1x
        </Badge>
      )}
    </div>
  );
}

function CompactDaySection({ 
  dayName, 
  dateString, 
  routes, 
  clients 
}: { 
  dayName: string; 
  dateString: string; 
  routes: Route[]; 
  clients: Client[];
}) {
  const getClientColors = (clientIds: string[] | null | undefined): string[] => {
    if (!clientIds || clientIds.length === 0) return [];
    return clientIds
      .map(id => clients.find(c => c.id === id)?.color)
      .filter((color): color is string => !!color);
  };

  const formattedDate = (() => {
    const [year, month, day] = dateString.split('-').map(Number);
    return format(new Date(year, month - 1, day), "MMM d");
  })();

  if (routes.length === 0) return null;

  return (
    <div className="mb-3">
      <div className="flex items-center gap-2 mb-1.5">
        <span className="font-semibold text-sm">{dayName}</span>
        <span className="text-xs text-muted-foreground">{formattedDate}</span>
        <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 ml-auto">
          {routes.length}
        </Badge>
      </div>
      <div className="bg-muted/30 rounded-md px-2 py-1">
        {routes.map((route) => (
          <CompactRouteRow
            key={route.id}
            route={route}
            clientColors={getClientColors(route.clientIds)}
          />
        ))}
      </div>
    </div>
  );
}

export function ExportSheet({ open, onOpenChange, routes, clients }: ExportSheetProps) {
  const [exportType, setExportType] = useState<"daily" | "weekly">("daily");
  const [isExporting, setIsExporting] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);

  const today = getCurrentDayOfWeek();
  const orderedDays = getOrderedDaysFromToday();
  const isSaturday = isWeekend();

  const getDateForDay = (targetDay: DayOfWeek): string => {
    const now = new Date();
    const currentDayIndex = now.getDay();
    const dayIndices: Record<DayOfWeek, number> = {
      sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5
    };
    const targetDayIndex = dayIndices[targetDay];
    
    let diff: number;
    if (currentDayIndex === 6) {
      diff = targetDayIndex + 1;
    } else {
      diff = targetDayIndex - currentDayIndex;
    }
    
    const targetDate = new Date(now);
    targetDate.setDate(now.getDate() + diff);
    
    const year = targetDate.getFullYear();
    const month = String(targetDate.getMonth() + 1).padStart(2, '0');
    const day = String(targetDate.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const dayDates: Record<DayOfWeek, string> = {} as Record<DayOfWeek, string>;
  orderedDays.forEach(day => {
    dayDates[day] = getDateForDay(day);
  });

  const todayDayDateString = getDateForDay(today);

  const todayRoutes = routes.filter((r) => {
    if (r.scheduledDate) {
      return r.scheduledDate === todayDayDateString;
    }
    return r.day === today;
  });

  const routesByDay = orderedDays.reduce((acc, day) => {
    const dayDateStr = dayDates[day];
    acc[day] = routes.filter((r) => {
      if (!r.scheduledDate && r.day === day) return true;
      if (r.scheduledDate && r.scheduledDate === dayDateStr) return true;
      return false;
    });
    return acc;
  }, {} as Record<DayOfWeek, Route[]>);

  const getClientColors = (clientIds: string[] | null | undefined): string[] => {
    if (!clientIds || clientIds.length === 0) return [];
    return clientIds
      .map(id => clients.find(c => c.id === id)?.color)
      .filter((color): color is string => !!color);
  };

  const handleExport = async () => {
    if (!exportRef.current) return;
    
    setIsExporting(true);
    try {
      const canvas = await html2canvas(exportRef.current, {
        backgroundColor: '#ffffff',
        scale: 2,
        logging: false,
        useCORS: true,
      });
      
      const link = document.createElement('a');
      link.download = `routes-${exportType}-${format(new Date(), 'yyyy-MM-dd')}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setIsExporting(false);
    }
  };

  const formattedTodayDate = (() => {
    const [year, month, day] = todayDayDateString.split('-').map(Number);
    return format(new Date(year, month - 1, day), "EEEE, MMM d, yyyy");
  })();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[85vh] flex flex-col">
        <SheetHeader className="text-left shrink-0">
          <SheetTitle className="flex items-center gap-2">
            <Download className="h-5 w-5" />
            Export Routes
          </SheetTitle>
        </SheetHeader>

        <div className="py-4 shrink-0">
          <Label className="text-sm font-medium mb-3 block">Export Type</Label>
          <RadioGroup
            value={exportType}
            onValueChange={(v) => setExportType(v as "daily" | "weekly")}
            className="flex gap-4"
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="daily" id="daily" />
              <Label htmlFor="daily" className="flex items-center gap-1.5 cursor-pointer">
                <Calendar className="h-4 w-4" />
                Today Only
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="weekly" id="weekly" />
              <Label htmlFor="weekly" className="flex items-center gap-1.5 cursor-pointer">
                <CalendarDays className="h-4 w-4" />
                Full Week
              </Label>
            </div>
          </RadioGroup>
        </div>

        <div className="flex-1 overflow-auto border rounded-lg">
          <div
            ref={exportRef}
            className="p-4 bg-white text-black min-w-[320px]"
            style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
          >
            <div className="flex items-center gap-2 mb-3 pb-2 border-b border-gray-200">
              <Car className="h-5 w-5 text-blue-600" />
              <span className="font-bold text-base">Route Planner</span>
              <span className="text-xs text-gray-500 ml-auto">
                {exportType === "daily" ? formattedTodayDate : `Week of ${format(new Date(), "MMM d, yyyy")}`}
              </span>
            </div>

            {exportType === "daily" ? (
              <div>
                {todayRoutes.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-4">No routes for today</p>
                ) : (
                  <div className="bg-gray-50 rounded-md px-2 py-1">
                    {todayRoutes.map((route) => (
                      <CompactRouteRow
                        key={route.id}
                        route={route}
                        clientColors={getClientColors(route.clientIds)}
                      />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div>
                {orderedDays.map((day) => (
                  <CompactDaySection
                    key={day}
                    dayName={DAY_LABELS[day]}
                    dateString={dayDates[day]}
                    routes={routesByDay[day]}
                    clients={clients}
                  />
                ))}
                {orderedDays.every(day => routesByDay[day].length === 0) && (
                  <p className="text-sm text-gray-500 text-center py-4">No routes this week</p>
                )}
              </div>
            )}

            <div className="mt-3 pt-2 border-t border-gray-200 text-[10px] text-gray-400 text-center">
              Generated {format(new Date(), "MMM d, yyyy 'at' h:mm a")}
            </div>
          </div>
        </div>

        <SheetFooter className="shrink-0 pt-4">
          <Button
            onClick={handleExport}
            disabled={isExporting}
            className="w-full"
            data-testid="button-export-download"
          >
            <Download className="h-4 w-4 mr-2" />
            {isExporting ? "Exporting..." : "Download Image"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
