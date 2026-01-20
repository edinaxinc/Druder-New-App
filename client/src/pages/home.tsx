import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Route, InsertRoute, DayOfWeek, DAY_LABELS, Kid } from "@shared/schema";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { TodaySection } from "@/components/today-section";
import { DayAccordion } from "@/components/day-accordion";
import { CreateRouteSheet } from "@/components/create-route-sheet";
import { RouteActionsSheet } from "@/components/route-actions-sheet";
import { Fab } from "@/components/fab";
import { RouteCard } from "@/components/route-card";
import { getCurrentDayOfWeek, getOrderedDaysFromToday, isWeekend } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Car, Sun, Settings, History, Calendar, Download } from "lucide-react";
import { Link } from "wouter";
import { ExportSheet } from "@/components/export-sheet";
import { format } from "date-fns";
import emptyStateImage from "@assets/7BD59971-9047-419C-B50C-4F6361BD73DD_1765997307473.png";

export default function Home() {
  const [createSheetOpen, setCreateSheetOpen] = useState(false);
  const [editSheetOpen, setEditSheetOpen] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);
  const [actionsSheetOpen, setActionsSheetOpen] = useState(false);
  const [exportSheetOpen, setExportSheetOpen] = useState(false);
  const { toast } = useToast();

  const today = getCurrentDayOfWeek();
  const orderedDays = getOrderedDaysFromToday();
  const isSaturday = isWeekend();

  const { data: routes = [], isLoading } = useQuery<Route[]>({
    queryKey: ["/api/routes"],
  });

  const { data: kids = [] } = useQuery<Kid[]>({
    queryKey: ["/api/kids"],
  });

  const createMutation = useMutation({
    mutationFn: async (route: InsertRoute) => {
      const res = await apiRequest("POST", "/api/routes", route);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/routes"] });
      setCreateSheetOpen(false);
      toast({ title: "Route created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create route", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, route }: { id: string; route: InsertRoute }) => {
      const res = await apiRequest("PUT", `/api/routes/${id}`, route);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/routes"] });
      setEditSheetOpen(false);
      setSelectedRoute(null);
      toast({ title: "Route updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update route", variant: "destructive" });
    },
  });

  const toggleCompleteMutation = useMutation({
    mutationFn: async ({ id, durationMinutes }: { id: string; durationMinutes?: number }) => {
      const res = await apiRequest("PATCH", `/api/routes/${id}/toggle-complete`, { durationMinutes });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/routes"] });
    },
    onError: () => {
      toast({ title: "Failed to update route", variant: "destructive" });
    },
  });

  const disableMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("PATCH", `/api/routes/${id}/toggle-disable`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/routes"] });
    },
    onError: () => {
      toast({ title: "Failed to update route", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/routes/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/routes"] });
      toast({ title: "Route deleted" });
    },
    onError: () => {
      toast({ title: "Failed to delete route", variant: "destructive" });
    },
  });

  const startTimerMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("PATCH", `/api/routes/${id}/start-timer`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/routes"] });
      toast({ title: "Timer started" });
    },
    onError: () => {
      toast({ title: "Failed to start timer", variant: "destructive" });
    },
  });

  const stopTimerMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("PATCH", `/api/routes/${id}/stop-timer`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/routes"] });
      toast({ title: "Timer stopped - price calculated" });
    },
    onError: () => {
      toast({ title: "Failed to stop timer", variant: "destructive" });
    },
  });

  const getKidColors = (kidIds: string[] | null | undefined): string[] => {
    if (!kidIds || kidIds.length === 0) return [];
    return kidIds
      .map(id => kids.find(k => k.id === id)?.color)
      .filter((color): color is string => !!color);
  };

  const getTodayDateString = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const todayDateString = getTodayDateString();

  // Get date strings for each day of the current week (Sunday through Friday)
  const getDateForDay = (targetDay: DayOfWeek): string => {
    const now = new Date();
    const currentDayIndex = now.getDay(); // 0 = Sunday, 6 = Saturday
    const dayIndices: Record<DayOfWeek, number> = {
      sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5
    };
    const targetDayIndex = dayIndices[targetDay];
    
    let diff: number;
    if (currentDayIndex === 6) {
      // If today is Saturday, all days refer to the upcoming week
      // Sunday is tomorrow (+1), Monday is +2, etc.
      diff = targetDayIndex + 1;
    } else {
      // Normal calculation for Sunday through Friday
      diff = targetDayIndex - currentDayIndex;
    }
    
    const targetDate = new Date(now);
    targetDate.setDate(now.getDate() + diff);
    
    const year = targetDate.getFullYear();
    const month = String(targetDate.getMonth() + 1).padStart(2, '0');
    const day = String(targetDate.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Create a map of date strings to days of week for the current week
  const dateToDay: Record<string, DayOfWeek> = {};
  const dayDates: Record<DayOfWeek, string> = {} as Record<DayOfWeek, string>;
  orderedDays.forEach(day => {
    const dateStr = getDateForDay(day);
    dateToDay[dateStr] = day;
    dayDates[day] = dateStr;
  });

  // Get the date string for "today" (which is Sunday when it's Saturday)
  const todayDayDateString = dayDates[today] || todayDateString;
  
  const todayRoutes = routes.filter((r) => {
    if (r.scheduledDate) {
      // On Saturday, show one-time routes for Sunday in "today's" section
      return r.scheduledDate === todayDayDateString;
    }
    return r.day === today;
  });

  // Include one-time routes in day sections if their date matches that day
  // Exclude routes already shown in TodaySection (for the "today" day)
  const routesByDay = orderedDays.reduce((acc, day) => {
    const dayDateStr = dayDates[day];
    const isToday = day === today;
    
    acc[day] = routes.filter((r) => {
      // Skip routes that are already shown in TodaySection
      if (isToday && !isSaturday) return false;
      
      // Recurring routes for this day
      if (!r.scheduledDate && r.day === day) return true;
      // One-time routes scheduled for this day's date
      if (r.scheduledDate && r.scheduledDate === dayDateStr) return true;
      return false;
    });
    return acc;
  }, {} as Record<DayOfWeek, Route[]>);


  const isBeforeScheduledTime = (route: Route): boolean => {
    if (!route.pickupTime) return false;
    
    const now = new Date();
    const [hours, minutes] = route.pickupTime.split(':').map(Number);
    
    if (route.scheduledDate) {
      const [year, month, day] = route.scheduledDate.split('-').map(Number);
      const scheduledTime = new Date(year, month - 1, day, hours, minutes, 0, 0);
      return now < scheduledTime;
    }
    
    const scheduledTime = new Date();
    scheduledTime.setHours(hours, minutes, 0, 0);
    
    return now < scheduledTime;
  };

  const handleToggleComplete = (route: Route) => {
    if (!route.isCompleted && isBeforeScheduledTime(route)) {
      setSelectedRoute(route);
      setActionsSheetOpen(true);
    } else {
      toggleCompleteMutation.mutate({ id: route.id });
    }
  };

  const handleOpenActions = (route: Route) => {
    setSelectedRoute(route);
    setActionsSheetOpen(true);
  };

  const handleEdit = (route: Route) => {
    setSelectedRoute(route);
    setEditSheetOpen(true);
  };

  const hasNoRoutes = routes.length === 0;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-4 pb-24">
        <header className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Car className="h-6 w-6 text-primary" />
              <h1 className="text-2xl font-bold">Route Planner</h1>
            </div>
          </div>
          <p className="text-muted-foreground">Loading...</p>
        </header>
        <div className="space-y-3">
          <Skeleton className="h-32 w-full rounded-lg" />
          <Skeleton className="h-32 w-full rounded-lg" />
          <Skeleton className="h-16 w-full rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 pb-24">
      <header className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Car className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-bold" data-testid="text-app-title">Route Planner</h1>
          </div>
          <div className="flex gap-1">
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-12 w-12" 
              onClick={() => setExportSheetOpen(true)}
              data-testid="button-export"
            >
              <Download className="h-6 w-6" />
            </Button>
            <Link href="/history">
              <Button variant="ghost" size="icon" className="h-12 w-12" data-testid="button-history">
                <History className="h-6 w-6" />
              </Button>
            </Link>
            <Link href="/settings">
              <Button variant="ghost" size="icon" className="h-12 w-12" data-testid="button-settings">
                <Settings className="h-6 w-6" />
              </Button>
            </Link>
          </div>
        </div>
        <p className="text-muted-foreground" data-testid="text-current-day">
          {isSaturday ? "Saturday (Day Off)" : DAY_LABELS[today]}
        </p>
      </header>

      {hasNoRoutes ? (
        <section className="flex flex-col items-center justify-center py-12">
          <img 
            src={emptyStateImage} 
            alt="No routes" 
            className="w-48 h-48 object-contain mb-6"
            data-testid="img-empty-state"
          />
          <p className="text-lg text-muted-foreground" data-testid="text-no-routes">
            No scheduled routes
          </p>
        </section>
      ) : (
        <>
          {isSaturday ? (
            <section className="mb-6">
              <Card className="p-8 text-center">
                <Sun className="h-12 w-12 mx-auto text-yellow-500 mb-3" />
                <h2 className="text-lg font-semibold mb-2">It's Saturday!</h2>
                <p className="text-muted-foreground">
                  No pickups today. Enjoy your day off!
                </p>
                <p className="text-sm text-muted-foreground/70 mt-2">
                  Your Sunday routes are ready below.
                </p>
              </Card>
            </section>
          ) : (
            <TodaySection
              routes={todayRoutes}
              dateString={todayDayDateString}
              onToggleComplete={(id) => {
                const route = routes.find(r => r.id === id);
                if (route) handleToggleComplete(route);
              }}
              onOpenActions={handleOpenActions}
              getKidColors={getKidColors}
            />
          )}

          <section>
            <h2 className="text-lg font-semibold mb-4 text-muted-foreground">
              This Week's Routes
            </h2>
            <div className="space-y-3">
              {orderedDays.map((day, index) => {
                // Calculate if this is the first "past" day (before today)
                // orderedDays shows: [days after today] then [days before today]
                // On Saturday, all days are upcoming (next week), so no divider
                // On Sunday, there are no past days, so no divider needed
                const dayIndices = { sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5 };
                const currentDayIdx = dayIndices[today];
                const daysAfterToday = 5 - currentDayIdx; // How many days remain after today in the week
                const hasPastDays = currentDayIdx > 0; // Are there days before today this week?
                const isFirstPastDay = !isSaturday && hasPastDays && index === daysAfterToday;
                
                return (
                  <div key={day}>
                    {isFirstPastDay && (
                      <div className="flex items-center gap-3 my-4">
                        <div className="flex-1 h-px bg-border" />
                        <span className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
                          Earlier This Week
                        </span>
                        <div className="flex-1 h-px bg-border" />
                      </div>
                    )}
                    <DayAccordion
                      day={day}
                      routes={routesByDay[day]}
                      dateString={dayDates[day]}
                      onToggleComplete={(id) => {
                        const route = routes.find(r => r.id === id);
                        if (route) handleToggleComplete(route);
                      }}
                      onOpenActions={handleOpenActions}
                      getKidColors={getKidColors}
                    />
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}

      <Fab onClick={() => setCreateSheetOpen(true)} />

      <CreateRouteSheet
        open={createSheetOpen}
        onOpenChange={setCreateSheetOpen}
        onSubmit={(route) => createMutation.mutate(route)}
        isPending={createMutation.isPending}
      />

      <CreateRouteSheet
        open={editSheetOpen}
        onOpenChange={setEditSheetOpen}
        onSubmit={(route) => createMutation.mutate(route)}
        isPending={updateMutation.isPending}
        editingRoute={selectedRoute}
        onUpdateRoute={(id, route) => updateMutation.mutate({ id, route })}
      />

      <RouteActionsSheet
        route={selectedRoute}
        open={actionsSheetOpen}
        onOpenChange={setActionsSheetOpen}
        onMarkComplete={(id, durationMinutes) => toggleCompleteMutation.mutate({ id, durationMinutes })}
        onDisable={(id) => disableMutation.mutate(id)}
        onDelete={(id) => deleteMutation.mutate(id)}
        onEdit={handleEdit}
        onStartTimer={(id) => startTimerMutation.mutate(id)}
        onStopTimer={(id) => stopTimerMutation.mutate(id)}
      />

      <ExportSheet
        open={exportSheetOpen}
        onOpenChange={setExportSheetOpen}
        routes={routes}
        kids={kids}
      />
    </div>
  );
}
