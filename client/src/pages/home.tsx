import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Route as BaseRoute, InsertRoute, DayOfWeek, DAY_LABELS, Client, Driver, UserProfile } from "@shared/schema";

// Extended Route type with assignment flags from API
type Route = BaseRoute & {
  isAssignedToMe?: boolean;
  isMyRoute?: boolean;
};
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useCreateRoute } from "@/contexts/create-route-context";
import { TodaySection } from "@/components/today-section";
import { DayAccordion } from "@/components/day-accordion";
import { CreateRouteSheet } from "@/components/create-route-sheet";
import { RouteActionsSheet } from "@/components/route-actions-sheet";
import { AssignedRouteSheet } from "@/components/assigned-route-sheet";
import { RouteCard } from "@/components/route-card";
import { CompactRouteCard } from "@/components/compact-route-card";
import { SwipeableRouteCard } from "@/components/swipeable-route-card";
import { IncomingRouteSheet } from "@/components/incoming-route-sheet";
import { getCurrentDayOfWeek, getOrderedDaysFromToday, isWeekend, cn, formatTime } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Car, Sun, Download, ChevronLeft, ChevronRight, CalendarDays, LayoutList, Inbox, Users, Check, X, User, Clock, Repeat } from "lucide-react";
import { ExportSheet } from "@/components/export-sheet";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths, getDay } from "date-fns";
import emptyStateImage from "@assets/ChatGPT_Image_Feb_4,_2026,_11_31_55_PM_1770587183204.png";
import incomingEmptyImage from "@assets/ChatGPT_Image_Feb_8,_2026,_09_31_31_PM_1770604307131.png";

type MainTab = "my-routes" | "assigned" | "incoming";
type ViewMode = "weekly" | "calendar";

export default function Home() {
  const { openCreateSheet } = useCreateRoute();
  const [editSheetOpen, setEditSheetOpen] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);
  const [actionsSheetOpen, setActionsSheetOpen] = useState(false);
  const [incomingSheetOpen, setIncomingSheetOpen] = useState(false);
  const [selectedIncomingRoute, setSelectedIncomingRoute] = useState<Route | null>(null);
  const [exportSheetOpen, setExportSheetOpen] = useState(false);
  const [mainTab, setMainTab] = useState<MainTab>("my-routes");
  const [viewMode, setViewMode] = useState<ViewMode>("weekly");
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());
  const { toast } = useToast();

  const today = getCurrentDayOfWeek();
  const orderedDays = getOrderedDaysFromToday();
  const isSaturday = isWeekend();

  const { data: routes = [], isLoading } = useQuery<Route[]>({
    queryKey: ["/api/routes"],
    refetchInterval: 15000,
  });

  const { data: clients = [] } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
    refetchInterval: 30000,
  });

  const { data: drivers = [] } = useQuery<Driver[]>({
    queryKey: ["/api/drivers"],
    refetchInterval: 30000,
  });

  const { data: profile } = useQuery<UserProfile>({
    queryKey: ["/api/profile"],
  });

  const [selectedDriverId, setSelectedDriverId] = useState<string | null>(null);
  const [selectedSenderId, setSelectedSenderId] = useState<string | null>(null);
  const [selectedAssignedRoute, setSelectedAssignedRoute] = useState<Route | null>(null);
  const [assignedRouteSheetOpen, setAssignedRouteSheetOpen] = useState(false);

  const updateMutation = useMutation({
    mutationFn: async ({ id, route }: { id: string; route: InsertRoute }) => {
      const res = await apiRequest("PUT", `/api/routes/${id}`, route);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/routes"] });
      setEditSheetOpen(false);
      setSelectedRoute(null);
      toast({ title: "Route updated successfully", variant: "success" });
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
      toast({ title: "Route deleted", variant: "success" });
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
      toast({ title: "Timer started", variant: "success" });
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
      toast({ title: "Timer stopped - price calculated", variant: "success" });
    },
    onError: () => {
      toast({ title: "Failed to stop timer", variant: "destructive" });
    },
  });

  // Multi-state timer mutations
  const startDrivingMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("PATCH", `/api/routes/${id}/start-driving`);
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/routes"] });
      setSelectedRoute(data);
      toast({ title: "Route started", variant: "success" });
    },
    onError: () => {
      toast({ title: "Failed to start driving", variant: "destructive" });
    },
  });

  const arrivedMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("PATCH", `/api/routes/${id}/arrived`);
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/routes"] });
      setSelectedRoute(data);
      toast({ title: "Arrived at location - waiting timer started", variant: "success" });
    },
    onError: () => {
      toast({ title: "Failed to record arrival", variant: "destructive" });
    },
  });

  const resumeDrivingMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("PATCH", `/api/routes/${id}/resume-driving`);
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/routes"] });
      setSelectedRoute(data);
      toast({ title: "Resumed driving", variant: "success" });
    },
    onError: () => {
      toast({ title: "Failed to resume driving", variant: "destructive" });
    },
  });

  const completeRouteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("PATCH", `/api/routes/${id}/complete-route`);
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/routes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/ride-history"] });
      setSelectedRoute(data);
      if (data.timerState === "waiting_return") {
        toast({ title: "Arrived at destination - waiting before return", variant: "success" });
      } else {
        toast({ title: "Route completed - price calculated!", variant: "success" });
      }
    },
    onError: () => {
      toast({ title: "Failed to complete route", variant: "destructive" });
    },
  });

  const updateAssignmentStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: "accepted" | "rejected" }) => {
      const res = await apiRequest("PATCH", `/api/routes/${id}/assignment-status`, { status });
      return res.json();
    },
    onSuccess: (_, { status }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/routes"] });
      toast({ title: status === "accepted" ? "Route accepted" : "Route rejected", variant: "success" });
    },
    onError: () => {
      toast({ title: "Failed to update route status", variant: "destructive" });
    },
  });

  const getClientColors = (clientIds: string[] | null | undefined): string[] => {
    if (!clientIds || clientIds.length === 0) return [];
    return clientIds
      .map(id => clients.find(c => c.id === id)?.color)
      .filter((color): color is string => !!color);
  };

  // Get contact info for the first client with a phone number
  const getContactInfo = (clientIds: string[] | null | undefined): { name: string; phone: string } | null => {
    if (!clientIds || clientIds.length === 0) return null;
    for (const id of clientIds) {
      const client = clients.find(c => c.id === id);
      if (client?.phone) {
        return { name: client.name, phone: client.phone };
      }
    }
    return null;
  };

  // Get colors for routes - for accepted incoming routes, use assigner client's color
  const getRouteColors = (route: Route): string[] => {
    // If route was assigned to us (has assigner) and was accepted, use assigner's color
    if (route.assignerClientId && route.assignmentStatus === "accepted") {
      const assignerClient = clients.find(c => c.id === route.assignerClientId);
      if (assignerClient?.color) {
        return [assignerClient.color];
      }
    }
    // Otherwise use normal client colors
    return getClientColors(route.clientIds);
  };

  // Get contact info for routes
  // For own routes: show the client's contact info
  // For incoming/accepted routes from someone else: show the sender (assigner) as primary contact
  const getRouteContactInfo = (route: Route): { name: string; phone: string } | null => {
    // If this is someone else's route assigned to me, show sender's contact
    if (!route.isMyRoute && route.assignerName && route.assignerPhone) {
      return { name: route.assignerName, phone: route.assignerPhone };
    }
    // For my own routes, show client contact info
    return getContactInfo(route.clientIds);
  };

  // Get secondary contact info (shared client contact from sender)
  // Only shown on incoming/accepted routes when sender checked "share client contact"
  const getSecondaryContactInfo = (route: Route): { name: string; phone: string } | null => {
    if (!route.isMyRoute && route.shareClientInfo && route.sharedClientName && route.sharedClientPhone) {
      return { name: route.sharedClientName, phone: route.sharedClientPhone };
    }
    return null;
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

  const handleOpenIncomingActions = (route: Route) => {
    setSelectedIncomingRoute(route);
    setIncomingSheetOpen(true);
  };

  const handleEdit = (route: Route) => {
    setSelectedRoute(route);
    setEditSheetOpen(true);
  };

  const handleUnassignRoute = (routeId: string) => {
    const route = routes.find(r => r.id === routeId);
    if (!route) return;
    updateMutation.mutate({
      id: routeId,
      route: {
        pickupTime: route.pickupTime,
        fromAddress: route.fromAddress,
        fromAddressIcon: route.fromAddressIcon || "other",
        toAddress: route.toAddress,
        toAddressIcon: route.toAddressIcon || "other",
        note: route.note || "",
        isOneTime: route.isOneTime,
        isRoundTrip: route.isRoundTrip || false,
        addToHistoryDirectly: false,
        day: route.day as any,
        scheduledDate: route.scheduledDate,
        clientIds: route.clientIds,
        clientNames: route.clientNames,
        fromAddressName: route.fromAddressName,
        toAddressName: route.toAddressName,
        price: route.price,
        driverId: null,
        driverName: null,
        assignmentStatus: null,
        shareClientInfo: route.shareClientInfo || false,
      }
    });
    toast({ title: "Driver unassigned from route", variant: "success" });
  };

  const handleReassignRoute = (routeId: string, newDriverId: string, newDriverName: string) => {
    const route = routes.find(r => r.id === routeId);
    if (!route) return;
    updateMutation.mutate({
      id: routeId,
      route: {
        pickupTime: route.pickupTime,
        fromAddress: route.fromAddress,
        fromAddressIcon: route.fromAddressIcon || "other",
        toAddress: route.toAddress,
        toAddressIcon: route.toAddressIcon || "other",
        note: route.note || "",
        isOneTime: route.isOneTime,
        isRoundTrip: route.isRoundTrip || false,
        addToHistoryDirectly: false,
        day: route.day as any,
        scheduledDate: route.scheduledDate,
        clientIds: route.clientIds,
        clientNames: route.clientNames,
        fromAddressName: route.fromAddressName,
        toAddressName: route.toAddressName,
        price: route.price,
        driverId: newDriverId,
        driverName: newDriverName,
        assignmentStatus: "pending",
        shareClientInfo: route.shareClientInfo || false,
      }
    });
    toast({ title: `Route reassigned to ${newDriverName}`, variant: "success" });
  };

  const hasNoRoutes = routes.length === 0;

  // Calendar helpers
  const monthStart = startOfMonth(calendarMonth);
  const monthEnd = endOfMonth(calendarMonth);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const startDayOfWeek = getDay(monthStart);

  // Get routes that have trips on a specific date
  const getRoutesForDate = (date: Date): Route[] => {
    const dateStr = format(date, "yyyy-MM-dd");
    const dayOfWeek = format(date, "EEEE").toLowerCase() as DayOfWeek;
    
    return routes.filter(r => {
      if (r.scheduledDate) {
        return r.scheduledDate === dateStr;
      }
      return r.day === dayOfWeek;
    });
  };

  // Check if a date has any routes
  const dateHasRoutes = (date: Date): boolean => {
    return getRoutesForDate(date).length > 0;
  };

  // Get routes for the selected calendar date
  const selectedDateRoutes = selectedDate ? getRoutesForDate(selectedDate) : [];

  // Filter routes by ownership and assignment
  // My routes: Routes I need to personally complete
  const myRoutes = routes.filter(r => {
    // Routes I own with no driver assigned (or driver is "none")
    if (r.isMyRoute && (!r.driverId || r.driverId === "none")) return true;
    // Routes I own AND assigned to myself (self-assigned) — only if accepted
    if (r.isMyRoute && r.isAssignedToMe && r.assignmentStatus === "accepted") return true;
    // Routes someone else sent me that I've accepted
    if (!r.isMyRoute && r.isAssignedToMe && r.assignmentStatus === "accepted") return true;
    return false;
  });
  
  // Assigned routes: Routes I own that are assigned to someone else (not to me)
  const assignedRoutes = routes.filter(r => 
    r.isMyRoute && 
    r.driverId && 
    r.driverId !== "none" && 
    !r.isAssignedToMe
  );
  
  // Incoming routes: Routes someone else sent to me that I haven't accepted yet
  const incomingRoutes = routes.filter(r => 
    !r.isMyRoute && 
    r.isAssignedToMe && 
    (r.assignmentStatus === "pending" || r.assignmentStatus === null)
  );
  
  // Group assigned routes by driver (routes I sent to others)
  const routesByDriver = assignedRoutes.reduce((acc, route) => {
    const driverId = route.driverId || "unknown";
    const driverName = route.driverName || "Unknown Driver";
    if (!acc[driverId]) {
      acc[driverId] = { name: driverName, routes: [] };
    }
    acc[driverId].routes.push(route);
    return acc;
  }, {} as Record<string, { name: string; routes: Route[] }>);
  
  // Group incoming routes by who sent them (use assignerName if available)
  const routesBySender = incomingRoutes.reduce((acc, route) => {
    const senderId = route.ownerId || "unknown";
    const senderName = route.assignerName || "Unknown Sender";
    if (!acc[senderId]) {
      acc[senderId] = { name: senderName, routes: [] };
    }
    acc[senderId].routes.push(route);
    return acc;
  }, {} as Record<string, { name: string; routes: Route[] }>);
  
  // Counts for tabs
  const myRoutesCount = myRoutes.length;
  const assignedCount = assignedRoutes.length;
  const incomingCount = incomingRoutes.length;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-4 pb-24">
        <header className="mb-6">
          <div className="flex items-center justify-between gap-3 mb-2">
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

  // Assigned tab - person cards with drill-in sub-view
  const selectedDriverData = selectedDriverId ? routesByDriver[selectedDriverId] : null;
  
  const renderAssignedTab = () => {
    if (selectedDriverData) {
      const initials = selectedDriverData.name.trim().split(/\s+/).map(p => p[0]).join("").slice(0, 2).toUpperCase();
      return (
        <div className="space-y-3">
          <button
            onClick={() => setSelectedDriverId(null)}
            className="flex items-center gap-3 py-1 hover-elevate rounded-lg"
            data-testid="button-back-assigned"
          >
            <ChevronLeft className="h-5 w-5 text-muted-foreground" />
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
              style={{ backgroundColor: drivers.find(d => d.id === selectedDriverId)?.color || "#6B7280" }}
            >
              <span className="text-white text-xs font-bold">{initials}</span>
            </div>
            <span className="font-medium">{selectedDriverData.name}</span>
          </button>
          {selectedDriverData.routes.map((route) => (
            <CompactRouteCard
              key={route.id}
              route={route}
              onClick={() => {
                setSelectedAssignedRoute(route);
                setAssignedRouteSheetOpen(true);
              }}
              showAssignmentStatus={true}
            />
          ))}
        </div>
      );
    }

    return (
      <div className="space-y-3">
        {Object.keys(routesByDriver).length === 0 ? (
          <Card className="p-6 text-center">
            <Users className="h-12 w-12 mx-auto text-muted-foreground/50 mb-3" />
            <p className="text-muted-foreground">No routes assigned to drivers</p>
            <p className="text-sm text-muted-foreground/70 mt-1">
              Assign routes to drivers and they'll appear here
            </p>
          </Card>
        ) : (
          Object.entries(routesByDriver).map(([driverId, { name, routes: driverRoutes }]) => {
            const pendingCount = driverRoutes.filter(r => r.assignmentStatus === "pending").length;
            const acceptedCount = driverRoutes.filter(r => r.assignmentStatus === "accepted").length;
            const initials = name.trim().split(/\s+/).map(p => p[0]).join("").slice(0, 2).toUpperCase();
            
            return (
              <button
                key={driverId}
                onClick={() => setSelectedDriverId(driverId)}
                className="w-full flex items-center gap-3 p-3 border border-border rounded-[20px] hover-elevate text-left"
                data-testid={`card-driver-${driverId}`}
              >
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                  style={{ backgroundColor: drivers.find(d => d.id === driverId)?.color || "#6B7280" }}
                >
                  <span className="text-white text-sm font-bold">{initials}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-base truncate">{name}</p>
                  <p className="text-sm text-muted-foreground">{driverRoutes.length} {driverRoutes.length === 1 ? "route" : "routes"}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {pendingCount > 0 && (
                    <Badge variant="outline" className="bg-yellow-500/10 text-yellow-600 border-yellow-500/30">
                      {pendingCount} Pending
                    </Badge>
                  )}
                  {acceptedCount > 0 && (
                    <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/30">
                      {acceptedCount} Accepted
                    </Badge>
                  )}
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
                </div>
              </button>
            );
          })
        )}
      </div>
    );
  };

  // Incoming tab - person cards with drill-in sub-view
  const selectedSenderData = selectedSenderId ? routesBySender[selectedSenderId] : null;
  
  const renderIncomingTab = () => {
    if (selectedSenderData) {
      const initials = selectedSenderData.name.trim().split(/\s+/).map(p => p[0]).join("").slice(0, 2).toUpperCase();
      return (
        <div className="space-y-3">
          <button
            onClick={() => setSelectedSenderId(null)}
            className="flex items-center gap-3 py-1 hover-elevate rounded-lg"
            data-testid="button-back-incoming"
          >
            <ChevronLeft className="h-5 w-5 text-muted-foreground" />
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
              style={{ backgroundColor: ["#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899", "#14B8A6", "#F97316", "#6366F1", "#06B6D4"][selectedSenderData.name.split("").reduce((a: number, c: string) => a + c.charCodeAt(0), 0) % 10] }}
            >
              <span className="text-white text-xs font-bold">{initials}</span>
            </div>
            <span className="font-medium">{selectedSenderData.name}</span>
          </button>
          {selectedSenderData.routes.map((route) => (
            <SwipeableRouteCard
              key={route.id}
              route={route}
              onClick={() => handleOpenIncomingActions(route)}
              clientColors={getRouteColors(route)}
              onAccept={(id) => updateAssignmentStatusMutation.mutate({ id, status: "accepted" })}
              onReject={(id) => updateAssignmentStatusMutation.mutate({ id, status: "rejected" })}
              disabled={updateAssignmentStatusMutation.isPending}
            />
          ))}
        </div>
      );
    }

    return (
      <div className="space-y-3">
        {Object.keys(routesBySender).length === 0 ? (
          <Card className="p-6 text-center">
            <img 
              src={incomingEmptyImage} 
              alt="No incoming routes" 
              className="w-48 h-48 object-contain mx-auto mb-3"
              data-testid="img-incoming-empty-state"
            />
            <p className="text-muted-foreground">No incoming route requests</p>
            <p className="text-sm text-muted-foreground/70 mt-1">
              Routes assigned to you by others will appear here
            </p>
          </Card>
        ) : (
          Object.entries(routesBySender).map(([senderId, { name, routes: senderRoutes }]) => {
            const initials = name.trim().split(/\s+/).map(p => p[0]).join("").slice(0, 2).toUpperCase();
            
            return (
              <button
                key={senderId}
                onClick={() => setSelectedSenderId(senderId)}
                className="w-full flex items-center gap-3 p-3 border border-border rounded-[20px] hover-elevate text-left"
                data-testid={`card-sender-${senderId}`}
              >
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                  style={{ backgroundColor: ["#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899", "#14B8A6", "#F97316", "#6366F1", "#06B6D4"][name.split("").reduce((a, c) => a + c.charCodeAt(0), 0) % 10] }}
                >
                  <span className="text-white text-sm font-bold">{initials}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-base truncate">{name}</p>
                  <p className="text-sm text-muted-foreground">{senderRoutes.length} {senderRoutes.length === 1 ? "request" : "requests"}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant="secondary">{senderRoutes.length}</Badge>
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
                </div>
              </button>
            );
          })
        )}
      </div>
    );
  };

  // Calendar view component
  const renderCalendarView = () => (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Today's Route</h3>
          <div className="text-sm text-muted-foreground">
            {format(new Date(), "EEEE MMM d yyyy")}
          </div>
          <Badge variant="outline">{selectedDateRoutes.length}/{routes.length}</Badge>
        </div>
        
        {/* Month navigation */}
        <div className="flex items-center justify-between mb-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCalendarMonth(subMonths(calendarMonth, 1))}
            data-testid="button-prev-month"
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <span className="font-semibold text-lg">{format(calendarMonth, "MMMM yyyy")}</span>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCalendarMonth(addMonths(calendarMonth, 1))}
            data-testid="button-next-month"
          >
            <ChevronRight className="h-5 w-5" />
          </Button>
        </div>

        {/* Day headers */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
            <div key={day} className="text-center text-xs text-muted-foreground font-medium py-2">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar grid */}
        <div className="grid grid-cols-7 gap-1">
          {/* Empty cells for days before month starts */}
          {Array.from({ length: startDayOfWeek }, (_, i) => (
            <div key={`empty-${i}`} className="h-10" />
          ))}
          
          {/* Day cells */}
          {daysInMonth.map((date) => {
            const isToday = isSameDay(date, new Date());
            const isSelected = selectedDate && isSameDay(date, selectedDate);
            const hasRoutes = dateHasRoutes(date);
            
            return (
              <button
                key={date.toISOString()}
                onClick={() => setSelectedDate(date)}
                className={cn(
                  "h-10 w-full rounded-lg flex flex-col items-center justify-center relative transition-colors",
                  isSelected && "bg-primary text-primary-foreground",
                  isToday && !isSelected && "bg-primary/10 text-primary font-semibold",
                  !isSelected && !isToday && "hover:bg-muted"
                )}
                data-testid={`button-calendar-day-${format(date, "d")}`}
              >
                <span className="text-sm">{format(date, "d")}</span>
                {hasRoutes && (
                  <span className={cn(
                    "absolute bottom-1 w-1 h-1 rounded-full",
                    isSelected ? "bg-primary-foreground" : "bg-primary"
                  )} />
                )}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Routes for selected date */}
      {selectedDate && (
        <div className="space-y-2">
          {selectedDateRoutes.length === 0 ? (
            <Card className="p-6 text-center">
              <p className="text-muted-foreground">No routes scheduled for this day</p>
            </Card>
          ) : (
            selectedDateRoutes.map((route) => (
              <CompactRouteCard
                key={route.id}
                route={route}
                onClick={() => handleOpenActions(route)}
                clientColors={getRouteColors(route)}
                showCompletedStatus={true}
              />
            ))
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Top Tab Navigation - Sticky */}
      <div className="sticky top-0 z-40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b px-4 pt-4 pb-4">
        <Card className="p-1">
        <div className="flex gap-1">
          <button
            onClick={() => { setMainTab("my-routes"); setSelectedDriverId(null); setSelectedSenderId(null); }}
            className={cn(
              "flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-medium",
              mainTab === "my-routes" 
                ? "flex-[2] bg-black text-white dark:bg-white dark:text-black" 
                : "flex-1 text-muted-foreground hover:text-foreground"
            )}
            data-testid="tab-my-routes"
          >
            <Car className="h-4 w-4 shrink-0" />
            <span className={cn(
              "whitespace-nowrap overflow-hidden",
              mainTab === "my-routes" ? "w-auto opacity-100" : "w-0 opacity-0"
            )}>My routes</span>
            <Badge variant="secondary" className={cn(
              "h-5 min-w-5 px-1.5 text-xs shrink-0",
              mainTab === "my-routes" && "bg-white/20 text-white dark:bg-black/20 dark:text-black"
            )}>{myRoutesCount}</Badge>
          </button>
          <button
            onClick={() => { setMainTab("assigned"); setSelectedDriverId(null); setSelectedSenderId(null); }}
            className={cn(
              "flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-medium",
              mainTab === "assigned" 
                ? "flex-[2] bg-black text-white dark:bg-white dark:text-black" 
                : "flex-1 text-muted-foreground hover:text-foreground"
            )}
            data-testid="tab-assigned"
          >
            <Users className="h-4 w-4 shrink-0" />
            <span className={cn(
              "whitespace-nowrap overflow-hidden",
              mainTab === "assigned" ? "w-auto opacity-100" : "w-0 opacity-0"
            )}>Assigned</span>
            <Badge variant="secondary" className={cn(
              "h-5 min-w-5 px-1.5 text-xs shrink-0",
              mainTab === "assigned" && "bg-white/20 text-white dark:bg-black/20 dark:text-black"
            )}>{assignedCount}</Badge>
          </button>
          <button
            onClick={() => { setMainTab("incoming"); setSelectedDriverId(null); setSelectedSenderId(null); }}
            className={cn(
              "flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-medium",
              mainTab === "incoming" 
                ? "flex-[2] bg-black text-white dark:bg-white dark:text-black" 
                : "flex-1 text-muted-foreground hover:text-foreground"
            )}
            data-testid="tab-incoming"
          >
            <Inbox className="h-4 w-4 shrink-0" />
            <span className={cn(
              "whitespace-nowrap overflow-hidden",
              mainTab === "incoming" ? "w-auto opacity-100" : "w-0 opacity-0"
            )}>Incoming</span>
            <Badge variant="secondary" className={cn(
              "h-5 min-w-5 px-1.5 text-xs shrink-0",
              mainTab === "incoming" && "bg-white/20 text-white dark:bg-black/20 dark:text-black"
            )}>{incomingCount}</Badge>
          </button>
        </div>
        </Card>
      </div>

      {/* Main Content */}
      <div className="px-4 pt-4">

      {/* View Mode Toggle - only for My Routes tab */}
      {mainTab === "my-routes" && (
        <Card className="p-1 mb-4">
          <div className="flex">
            <button
              onClick={() => setViewMode("weekly")}
              className={cn(
                "flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-medium transition-colors",
                viewMode === "weekly" 
                  ? "bg-black text-white dark:bg-white dark:text-black" 
                  : "text-muted-foreground hover:text-foreground"
              )}
              data-testid="toggle-weekly"
            >
              <LayoutList className="h-4 w-4" />
              <span>Weekly</span>
            </button>
            <button
              onClick={() => setViewMode("calendar")}
              className={cn(
                "flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-medium transition-colors",
                viewMode === "calendar" 
                  ? "bg-black text-white dark:bg-white dark:text-black" 
                  : "text-muted-foreground hover:text-foreground"
              )}
              data-testid="toggle-calendar"
            >
              <CalendarDays className="h-4 w-4" />
              <span>Calendar</span>
            </button>
          </div>
        </Card>
      )}

      {/* Export button in header area - only for My Routes tab */}
      {mainTab === "my-routes" && (
        <div className="flex items-center justify-between mb-4">
          <p className="text-muted-foreground" data-testid="text-current-day">
            {isSaturday ? "Saturday (Day Off)" : DAY_LABELS[today]}
          </p>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => setExportSheetOpen(true)}
            data-testid="button-export"
          >
            <Download className="h-5 w-5" />
          </Button>
        </div>
      )}

      {/* Main Content based on tab */}
      {mainTab === "assigned" ? (
        renderAssignedTab()
      ) : mainTab === "incoming" ? (
        renderIncomingTab()
      ) : viewMode === "calendar" ? (
        renderCalendarView()
      ) : (
        <>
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
                  getRouteColors={getRouteColors}
                />
              )}

              <section>
                <h2 className="text-lg font-semibold mb-4 text-muted-foreground">
                  This Week's Routes
                </h2>
                <div className="space-y-3">
                  {orderedDays.map((day, index) => {
                    const dayIndices = { sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5 };
                    const currentDayIdx = dayIndices[today];
                    const daysAfterToday = 5 - currentDayIdx;
                    const hasPastDays = currentDayIdx > 0;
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
                          getRouteColors={getRouteColors}
                        />
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}
        </>
      )}
      </div>

      <CreateRouteSheet
        open={editSheetOpen}
        onOpenChange={setEditSheetOpen}
        onSubmit={() => {}}
        isPending={updateMutation.isPending}
        editingRoute={selectedRoute}
        onUpdateRoute={(id, route) => updateMutation.mutate({ id, route })}
        userProfile={profile}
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
        onStartDriving={(id) => startDrivingMutation.mutate(id)}
        onArrived={(id) => arrivedMutation.mutate(id)}
        onResumeDriving={(id) => resumeDrivingMutation.mutate(id)}
        onCompleteRoute={(id) => completeRouteMutation.mutate(id)}
        isAssignedToOther={!!(selectedRoute?.isMyRoute && selectedRoute?.driverId && selectedRoute.driverId !== "none" && !selectedRoute?.isAssignedToMe)}
        clientColors={selectedRoute ? getClientColors(selectedRoute.clientIds) : []}
        contactInfo={selectedRoute ? getRouteContactInfo(selectedRoute) : null}
        secondaryContactInfo={selectedRoute ? getSecondaryContactInfo(selectedRoute) : null}
      />

      <AssignedRouteSheet
        route={selectedAssignedRoute}
        open={assignedRouteSheetOpen}
        onOpenChange={setAssignedRouteSheetOpen}
        onUnassign={handleUnassignRoute}
        onReassign={handleReassignRoute}
        onEdit={(route) => {
          setSelectedRoute(route);
          setEditSheetOpen(true);
        }}
        drivers={drivers}
        clientColors={selectedAssignedRoute ? getClientColors(selectedAssignedRoute.clientIds) : []}
      />

      <IncomingRouteSheet
        route={selectedIncomingRoute}
        open={incomingSheetOpen}
        onOpenChange={setIncomingSheetOpen}
        onAccept={(id) => {
          updateAssignmentStatusMutation.mutate({ id, status: "accepted" });
        }}
        onReject={(id) => {
          updateAssignmentStatusMutation.mutate({ id, status: "rejected" });
        }}
        isPending={updateAssignmentStatusMutation.isPending}
        contactInfo={selectedIncomingRoute ? getRouteContactInfo(selectedIncomingRoute) : null}
        secondaryContactInfo={selectedIncomingRoute ? getSecondaryContactInfo(selectedIncomingRoute) : null}
        clientColors={selectedIncomingRoute ? getClientColors(selectedIncomingRoute.clientIds) : []}
      />

      <ExportSheet
        open={exportSheetOpen}
        onOpenChange={setExportSheetOpen}
        routes={routes}
        clients={clients}
      />
    </div>
  );
}
