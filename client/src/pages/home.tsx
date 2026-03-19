import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Route as BaseRoute, InsertRoute, DayOfWeek, DAY_LABELS, DAYS_OF_WEEK, Client, Driver, UserProfile } from "@shared/schema";
import { usePendingActions } from "@/hooks/use-pending-actions";
import { usePullToRefresh } from "@/hooks/use-pull-to-refresh";

type Route = BaseRoute & {
  isAssignedToMe?: boolean;
  isMyRoute?: boolean;
  hasRateOverride?: boolean;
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
import { getCurrentDayOfWeek, getOrderedDaysFromToday, cn, formatTime } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Car, Download, ChevronLeft, ChevronRight, Users, Loader2 } from "lucide-react";

import { FaRoute, FaUserFriends, FaInbox, FaListUl, FaCalendarAlt } from "react-icons/fa";

const TAB_COLORS = {
  "my-routes": "#4285F4",
  "assigned": "#4285F4",
  "incoming": "#16A34A",
} as const;
import { ExportSheet } from "@/components/export-sheet";
import { SaveClientSheet } from "@/components/save-client-sheet";
import { RouteMapView } from "@/components/route-map-view";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths, getDay } from "date-fns";
import emptyStateImage from "@assets/ChatGPT_Image_Feb_4,_2026,_11_31_55_PM_1770587183204.png";
import incomingEmptyImage from "@assets/ChatGPT_Image_Feb_8,_2026,_09_31_31_PM_1770604307131.png";

type MainTab = "my-routes" | "assigned" | "incoming";
type ViewMode = "weekly" | "calendar";

const DAY_INDICES: Record<DayOfWeek, number> = {
  sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6
};

function getDateForDay(targetDay: DayOfWeek): string {
  const now = new Date();
  const currentDayIndex = now.getDay();
  const targetDayIndex = DAY_INDICES[targetDay];
  const diff = targetDayIndex - currentDayIndex;
  const targetDate = new Date(now);
  targetDate.setDate(now.getDate() + diff);
  const year = targetDate.getFullYear();
  const month = String(targetDate.getMonth() + 1).padStart(2, '0');
  const day = String(targetDate.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function filterRoutesForDay(routes: Route[], day: DayOfWeek, dayDateStr: string): Route[] {
  return routes.filter(r => {
    if (!r.scheduledDate && r.day === day) return true;
    if (r.scheduledDate && r.scheduledDate === dayDateStr) return true;
    return false;
  });
}

function filterRoutesForDate(routes: Route[], date: Date): Route[] {
  const dateStr = format(date, "yyyy-MM-dd");
  const dayOfWeek = format(date, "EEEE").toLowerCase() as DayOfWeek;
  return routes.filter(r => {
    if (r.scheduledDate) return r.scheduledDate === dateStr;
    return r.day === dayOfWeek;
  });
}

export default function Home() {
  const { openCreateSheet } = useCreateRoute();
  const [editSheetOpen, setEditSheetOpen] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);
  const [actionsSheetOpen, setActionsSheetOpen] = useState(false);
  const [incomingSheetOpen, setIncomingSheetOpen] = useState(false);
  const [drawerSnap, setDrawerSnap] = useState<number | string | null>(0.55);
  const [selectedIncomingRoute, setSelectedIncomingRoute] = useState<Route | null>(null);
  const [exportSheetOpen, setExportSheetOpen] = useState(false);
  const [mainTab, setMainTab] = useState<MainTab>("my-routes");
  const [viewMode, setViewMode] = useState<ViewMode>("weekly");
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());
  const [isHeaderStuck, setIsHeaderStuck] = useState(false);
  const { toast } = useToast();
  const { hasPendingForRouteId, hasSyncFailedForRouteId, queue: pendingQueue } = usePendingActions();
  const pendingSyncIds = useMemo(() => {
    const ids = new Set<string>();
    pendingQueue.forEach(q => {
      const match = q.url.match(/\/routes\/([^/]+)/);
      if (match) ids.add(match[1]);
    });
    return ids;
  }, [pendingQueue]);

  useEffect(() => {
    const handleScroll = () => {
      setIsHeaderStuck(window.scrollY > 10);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [mainTab]);

  useEffect(() => {
    const handler = (e: Event) => {
      const tab = (e as CustomEvent<{ tab: MainTab }>).detail?.tab;
      if (tab) setMainTab(tab);
    };
    window.addEventListener("druder:route-assigned", handler);
    return () => window.removeEventListener("druder:route-assigned", handler);
  }, []);

  const TAB_ORDER: MainTab[] = ["my-routes", "assigned", "incoming"];
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const swipeHandled = useRef(false);

  const handleRefresh = useCallback(async () => {
    await queryClient.refetchQueries({ queryKey: ["/api/routes"] });
  }, []);

  const pullToRefresh = usePullToRefresh({ onRefresh: handleRefresh });

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY, time: Date.now() };
    swipeHandled.current = false;
    pullToRefresh.onTouchStart(e);
  }, [pullToRefresh]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    pullToRefresh.onTouchMove(e);
  }, [pullToRefresh]);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    pullToRefresh.onTouchEnd();
    if (!touchStartRef.current || swipeHandled.current) return;
    const touch = e.changedTouches[0];
    const deltaX = touch.clientX - touchStartRef.current.x;
    const deltaY = touch.clientY - touchStartRef.current.y;
    const elapsed = Date.now() - touchStartRef.current.time;

    if (Math.abs(deltaX) > 50 && Math.abs(deltaX) > Math.abs(deltaY) * 1.5 && elapsed < 500) {
      swipeHandled.current = true;
      setMainTab((current) => {
        const idx = TAB_ORDER.indexOf(current);
        if (deltaX < 0 && idx < TAB_ORDER.length - 1) return TAB_ORDER[idx + 1];
        if (deltaX > 0 && idx > 0) return TAB_ORDER[idx - 1];
        return current;
      });
      setSelectedDriverId(null);
      setSelectedSenderId(null);
    }
    touchStartRef.current = null;
  }, [pullToRefresh]);

  const today = getCurrentDayOfWeek();
  const orderedDays = getOrderedDaysFromToday();

  const { data: routes = [], isLoading } = useQuery<Route[]>({
    queryKey: ["/api/routes"],
    refetchInterval: 3000,
    refetchOnWindowFocus: true,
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
  const [saveClientSheetOpen, setSaveClientSheetOpen] = useState(false);
  const [pendingAcceptRouteId, setPendingAcceptRouteId] = useState<string | null>(null);
  const [pendingAcceptSender, setPendingAcceptSender] = useState<{ name: string; phone: string } | null>(null);
  const [pendingDriverPricing, setPendingDriverPricing] = useState<any>(null);
  const [pendingPricingChanged, setPendingPricingChanged] = useState(false);
  const [pendingIsExistingClient, setPendingIsExistingClient] = useState(false);

  const updateMutation = useMutation({
    mutationFn: async ({ id, route }: { id: string; route: InsertRoute }) => {
      const res = await apiRequest("PUT", `/api/routes/${id}`, route);
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/routes"] });
      setEditSheetOpen(false);
      setSelectedRoute(null);
      toast({ title: "Route updated successfully", variant: "success" });
      if (data?.driverId && data.driverId !== "none") {
        setMainTab("assigned");
      }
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

  const startDrivingMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("PATCH", `/api/routes/${id}/start-driving`);
      return res.json() as Promise<Route & { queued?: boolean }>;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/routes"] });
      if (!data?.queued) setSelectedRoute(data);
      toast({ title: "Route started", variant: "success" });
    },
    onError: () => {
      toast({ title: "Failed to start driving", variant: "destructive" });
    },
  });

  const arrivedMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("PATCH", `/api/routes/${id}/arrived`);
      return res.json() as Promise<Route & { queued?: boolean }>;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/routes"] });
      if (!data?.queued) setSelectedRoute(data);
      toast({ title: "Arrived at location - waiting timer started", variant: "success" });
    },
    onError: () => {
      toast({ title: "Failed to record arrival", variant: "destructive" });
    },
  });

  const resumeDrivingMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("PATCH", `/api/routes/${id}/resume-driving`);
      return res.json() as Promise<Route & { queued?: boolean }>;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/routes"] });
      if (!data?.queued) setSelectedRoute(data);
      toast({ title: "Resumed driving", variant: "success" });
    },
    onError: () => {
      toast({ title: "Failed to resume driving", variant: "destructive" });
    },
  });

  const completeRouteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("PATCH", `/api/routes/${id}/complete-route`);
      return res.json() as Promise<Route & { queued?: boolean }>;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/routes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/ride-history"] });
      if (!data?.queued) setSelectedRoute(data);
      if (data?.queued) {
        toast({ title: "Saved offline", description: "Route completion will sync when you reconnect." });
      } else if (data?.timerState === "waiting_return") {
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
    mutationFn: async ({ id, status, skipClientSave }: { id: string; status: "accepted" | "rejected"; skipClientSave?: boolean }) => {
      const res = await apiRequest("PATCH", `/api/routes/${id}/assignment-status`, { status, skipClientSave });
      return res.json();
    },
    onSuccess: (_, { status }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/routes"] });
      if (status === "accepted") {
        queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
        setMainTab("my-routes");
      }
      toast({ title: status === "accepted" ? "Route accepted" : "Route rejected", variant: "success" });
    },
    onError: () => {
      toast({ title: "Failed to update route status", variant: "destructive" });
    },
  });

  const claimOpenRouteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("PATCH", `/api/routes/${id}/claim-open`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/routes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      setMainTab("my-routes");
      toast({ title: "Route claimed!", variant: "success" });
    },
    onError: (error: any) => {
      const isConflict = error?.message?.includes("409") || error?.status === 409;
      toast({
        title: isConflict ? "Route already claimed by another driver" : "Failed to claim route",
        variant: "destructive",
      });
    },
  });

  const handleAcceptRoute = useCallback(async (routeId: string) => {
    const route = routes.find(r => r.id === routeId);
    if (!route) return;

    // For open routes, use the claim-open endpoint (first-come-first-served)
    if (route.assignmentType === "open" && (!route.driverId || route.driverId === "none")) {
      setIncomingSheetOpen(false);
      setSelectedIncomingRoute(null);
      claimOpenRouteMutation.mutate(routeId);
      return;
    }

    const senderName = route.assignerName || "";
    const senderPhone = route.assignerPhone || "";

    const isAlreadyClient = clients.some(c => {
      if (senderName && c.name.toLowerCase().trim() === senderName.toLowerCase().trim()) return true;
      return false;
    });

    setIncomingSheetOpen(false);
    setSelectedIncomingRoute(null);

    let pricing = null;
    let pricingNeedsConfirmation = false;
    try {
      const pricingRes = await fetch(`/api/routes/${routeId}/assigner-driver-pricing`, { credentials: "include" });
      if (pricingRes.ok) {
        pricing = await pricingRes.json();
      }
      if (pricing && (pricing.ratesDiffer || pricing.tollMismatch)) {
        pricingNeedsConfirmation = true;
      }
    } catch {}

    const needsPrompt = (!isAlreadyClient && senderName) || pricingNeedsConfirmation;

    if (needsPrompt) {
      setPendingAcceptRouteId(routeId);
      setPendingAcceptSender({ name: senderName, phone: senderPhone });
      setPendingDriverPricing(pricing);
      setPendingPricingChanged(pricingNeedsConfirmation);
      setPendingIsExistingClient(isAlreadyClient);
      setTimeout(() => setSaveClientSheetOpen(true), 350);
    } else {
      if (pricing?.driverId && pricing?.offeredRate) {
        try {
          await apiRequest("PATCH", `/api/drivers/${pricing.driverId}/agree-pricing`, { offeredRate: pricing.offeredRate });
        } catch {}
      }
      updateAssignmentStatusMutation.mutate({ id: routeId, status: "accepted" });
    }
  }, [routes, clients, updateAssignmentStatusMutation, claimOpenRouteMutation]);

  const handleSaveAndAccept = useCallback(async () => {
    if (pendingAcceptRouteId) {
      if (pendingDriverPricing?.driverId && pendingDriverPricing?.offeredRate) {
        try {
          await apiRequest("PATCH", `/api/drivers/${pendingDriverPricing.driverId}/agree-pricing`, { offeredRate: pendingDriverPricing.offeredRate });
        } catch {}
      }
      const skipClientSave = pendingIsExistingClient;
      updateAssignmentStatusMutation.mutate({ 
        id: pendingAcceptRouteId, 
        status: "accepted",
        ...(skipClientSave ? { skipClientSave: true } : {})
      });
      setPendingAcceptRouteId(null);
      setPendingAcceptSender(null);
      setPendingDriverPricing(null);
      setPendingPricingChanged(false);
      setPendingIsExistingClient(false);
    }
  }, [pendingAcceptRouteId, updateAssignmentStatusMutation, pendingDriverPricing, pendingIsExistingClient]);


  const getClientColors = (clientIds: string[] | null | undefined): string[] => {
    if (!clientIds || clientIds.length === 0) return [];
    return clientIds
      .map(id => clients.find(c => c.id === id)?.color)
      .filter((color): color is string => !!color);
  };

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

  const getRouteColors = (route: Route): string[] => {
    if (!route.isMyRoute) {
      if (route.assignerClientId) {
        const assignerClient = clients.find(c => c.id === route.assignerClientId);
        if (assignerClient?.color) {
          return [assignerClient.color];
        }
      }
      return [];
    }
    return getClientColors(route.clientIds);
  };

  const getRouteContactInfo = (route: Route): { name: string; phone: string } | null => {
    if (!route.isMyRoute && route.assignerName && route.assignerPhone) {
      return { name: route.assignerName, phone: route.assignerPhone };
    }
    return getContactInfo(route.clientIds);
  };

  const getSecondaryContactInfo = (route: Route): { name: string; phone: string } | null => {
    if (!route.isMyRoute && route.shareClientInfo && route.sharedClientName && route.sharedClientPhone) {
      return { name: route.sharedClientName, phone: route.sharedClientPhone };
    }
    return null;
  };

  const getRouteDisplayLabel = (route: Route): string | undefined => {
    if (!route.isMyRoute && route.assignerName) {
      return route.assignerName;
    }
    return undefined;
  };

  // ===== CORE DATA FLOW =====
  // Step 1: Split all routes into three non-overlapping buckets
  const myRoutes = useMemo(() => routes.filter(r => {
    if (r.isMyRoute && (!r.driverId || r.driverId === "none") && r.assignmentType !== "open" && r.assignmentType !== "bid") return true;
    if (r.isMyRoute && r.isAssignedToMe && r.assignmentStatus === "accepted") return true;
    if (!r.isMyRoute && r.isAssignedToMe && r.assignmentStatus === "accepted") return true;
    return false;
  }), [routes]);

  const assignedRoutes = useMemo(() => routes.filter(r => {
    if (!r.isMyRoute) return false;
    if ((r.assignmentType === "open" || r.assignmentType === "bid") && (!r.driverId || r.driverId === "none")) return true;
    if (r.driverId && r.driverId !== "none" && !r.isAssignedToMe) return true;
    return false;
  }), [routes]);

  const incomingRoutes = useMemo(() => routes.filter(r =>
    !r.isMyRoute &&
    r.isAssignedToMe &&
    (r.assignmentStatus === "pending" || r.assignmentStatus === null)
  ), [routes]);

  const bidRouteIds = useMemo(() =>
    assignedRoutes
      .filter(r => r.assignmentType === "bid" && (!r.driverId || r.driverId === "none"))
      .map(r => r.id),
    [assignedRoutes]
  );

  const [bidCounts, setBidCounts] = useState<Record<string, number>>({});
  useEffect(() => {
    if (bidRouteIds.length === 0) { setBidCounts({}); return; }
    let cancelled = false;
    Promise.all(
      bidRouteIds.map(async (id) => {
        try {
          const res = await fetch(`/api/routes/${id}/bids/count`, { credentials: "include" });
          if (!res.ok) return { id, count: 0 };
          const data = await res.json();
          return { id, count: data.count || 0 };
        } catch { return { id, count: 0 }; }
      })
    ).then(results => {
      if (cancelled) return;
      const counts: Record<string, number> = {};
      results.forEach(r => { counts[r.id] = r.count; });
      setBidCounts(counts);
    });
    return () => { cancelled = true; };
  }, [bidRouteIds.join(",")]);

  const incomingBidRouteIds = useMemo(() =>
    incomingRoutes
      .filter(r => r.assignmentType === "bid" && (!r.driverId || r.driverId === "none"))
      .map(r => r.id),
    [incomingRoutes]
  );

  const [projectedPrices, setProjectedPrices] = useState<Record<string, number>>({});
  useEffect(() => {
    if (incomingBidRouteIds.length === 0) { setProjectedPrices({}); return; }
    let cancelled = false;
    Promise.all(
      incomingBidRouteIds.map(async (id) => {
        try {
          const res = await fetch(`/api/routes/${id}/projection`, { credentials: "include" });
          if (!res.ok) return { id, price: 0 };
          const data = await res.json();
          return { id, price: data.basePrice || 0 };
        } catch { return { id, price: 0 }; }
      })
    ).then(results => {
      if (cancelled) return;
      const prices: Record<string, number> = {};
      results.forEach(r => { prices[r.id] = r.price; });
      setProjectedPrices(prices);
    });
    return () => { cancelled = true; };
  }, [incomingBidRouteIds.join(",")]);

  // Step 2: Determine which routes to display based on active tab
  const activeTabRoutes = useMemo(() => {
    if (mainTab === "my-routes") return myRoutes;
    if (mainTab === "assigned") return assignedRoutes;
    return incomingRoutes;
  }, [mainTab, myRoutes, assignedRoutes, incomingRoutes]);

  // Step 3: All downstream computations derive from activeTabRoutes
  const todayDateString = getTodayDateString();
  const dayDates = useMemo(() => {
    const result: Record<DayOfWeek, string> = {} as Record<DayOfWeek, string>;
    DAYS_OF_WEEK.forEach(day => { result[day] = getDateForDay(day); });
    return result;
  }, []);

  const todayDayDateString = dayDates[today] || todayDateString;

  const todayRoutes = useMemo(() =>
    filterRoutesForDay(activeTabRoutes, today, todayDayDateString),
    [activeTabRoutes, today, todayDayDateString]
  );

  const routesByDay = useMemo(() => {
    const result: Record<DayOfWeek, Route[]> = {} as Record<DayOfWeek, Route[]>;
    orderedDays.forEach(day => {
      const dayDateStr = dayDates[day];
      const isToday = day === today;
      if (isToday) {
        result[day] = [];
      } else {
        result[day] = filterRoutesForDay(activeTabRoutes, day, dayDateStr);
      }
    });
    return result;
  }, [activeTabRoutes, orderedDays, dayDates, today]);

  const getRoutesForDate = (date: Date): Route[] => {
    return filterRoutesForDate(activeTabRoutes, date);
  };

  const dateHasRoutes = (date: Date): boolean => {
    return getRoutesForDate(date).length > 0;
  };

  const selectedDateRoutes = selectedDate ? getRoutesForDate(selectedDate) : [];

  // Counts for tab badges
  const myRoutesCount = myRoutes.length;
  const assignedCount = assignedRoutes.length;
  const incomingCount = incomingRoutes.length;

  // Group assigned routes by driver
  const routesByDriver = useMemo(() => assignedRoutes.reduce((acc, route) => {
    const isWaitingBroadcast = (!route.driverId || route.driverId === "none") &&
      (route.assignmentType === "open" || route.assignmentType === "bid");
    const driverId = isWaitingBroadcast ? "__broadcast__" : (route.driverId || "unknown");
    const driverName = isWaitingBroadcast ? "Broadcast — Waiting" : (route.driverName || "Unknown Driver");
    if (!acc[driverId]) {
      acc[driverId] = { name: driverName, routes: [] };
    }
    acc[driverId].routes.push(route);
    return acc;
  }, {} as Record<string, { name: string; routes: Route[] }>), [assignedRoutes]);

  // Group incoming routes by sender
  const routesBySender = useMemo(() => incomingRoutes.reduce((acc, route) => {
    const senderId = route.ownerId || "unknown";
    const senderName = route.assignerName || "Unknown Sender";
    if (!acc[senderId]) {
      acc[senderId] = { name: senderName, routes: [] };
    }
    acc[senderId].routes.push(route);
    return acc;
  }, {} as Record<string, { name: string; routes: Route[] }>), [incomingRoutes]);

  const hasNoRoutes = activeTabRoutes.length === 0;

  // Calendar helpers
  const monthStart = startOfMonth(calendarMonth);
  const monthEnd = endOfMonth(calendarMonth);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const startDayOfWeek = getDay(monthStart);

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

  // ===== ASSIGNED TAB =====
  const selectedDriverData = selectedDriverId ? routesByDriver[selectedDriverId] : null;

  const renderAssignedDrillIn = () => {
    if (!selectedDriverData) return null;
    const initials = selectedDriverData.name.trim().split(/\s+/).map(p => p[0]).join("").slice(0, 2).toUpperCase();
    return (
      <div>
        <div className={cn(
          "sticky top-[72px] z-30 -mx-4 px-4 -mt-4 pt-[20px] pb-2 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b transition-[border-color] duration-200",
          isHeaderStuck ? "border-border" : "border-transparent"
        )}>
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
            <span className="font-bold">{selectedDriverData.name}</span>
          </button>
        </div>
        <div className="relative z-10 space-y-3 pt-3">
          {selectedDriverData.routes.map((route) => (
            <CompactRouteCard
              key={route.id}
              route={route}
              onClick={() => {
                setSelectedAssignedRoute(route);
                setAssignedRouteSheetOpen(true);
              }}
              showAssignmentStatus={true}
              bidCount={bidCounts[route.id]}
              hasPendingSync={pendingSyncIds.has(route.id)} hasSyncFailed={hasSyncFailedForRouteId(route.id)}
            />
          ))}
        </div>
      </div>
    );
  };

  const renderAssignedDriverList = () => (
    <div className="space-y-3">
      {Object.keys(routesByDriver).length === 0 ? (
        <Card className="p-6 text-center rounded-[20px]">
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

  const renderAssignedTab = () => {
    if (selectedDriverData) return renderAssignedDrillIn();
    if (viewMode === "calendar") return renderCalendarView(true);
    return (
      <>
        {hasNoRoutes ? (
          renderAssignedDriverList()
        ) : (
          <>
            {renderWeeklyView(true)}
            <section className="mt-6">
              <h2 className="text-lg font-semibold mb-4 text-muted-foreground">By Driver</h2>
              {renderAssignedDriverList()}
            </section>
          </>
        )}
      </>
    );
  };

  // ===== INCOMING TAB =====
  const selectedSenderData = selectedSenderId ? routesBySender[selectedSenderId] : null;

  const renderIncomingTab = () => {
    if (selectedSenderData) {
      const initials = selectedSenderData.name.trim().split(/\s+/).map(p => p[0]).join("").slice(0, 2).toUpperCase();
      return (
        <div>
          <div className={cn(
            "sticky top-[72px] z-30 -mx-4 px-4 -mt-4 pt-[20px] pb-2 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b transition-[border-color] duration-200",
            isHeaderStuck ? "border-border" : "border-transparent"
          )}>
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
              <span className="font-bold">{selectedSenderData.name}</span>
            </button>
          </div>
          <div className="relative z-10 space-y-3 pt-3">
            {selectedSenderData.routes.map((route) => (
              <SwipeableRouteCard
                key={route.id}
                route={route}
                onClick={() => handleOpenIncomingActions(route)}
                clientColors={getRouteColors(route)}
                onAccept={(id) => handleAcceptRoute(id)}
                onReject={(id) => updateAssignmentStatusMutation.mutate({ id, status: "rejected" })}
                disabled={updateAssignmentStatusMutation.isPending}
                displayLabel={route.assignerName || undefined}
                hasRateOverride={route.hasRateOverride}
                projectedPrice={projectedPrices[route.id]}
                hasPendingSync={pendingSyncIds.has(route.id)} hasSyncFailed={hasSyncFailedForRouteId(route.id)}
              />
            ))}
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        {Object.keys(routesBySender).length === 0 ? (
          <Card className="p-6 text-center rounded-[20px]">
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

  // ===== SHARED VIEWS (used by My Routes and Assigned tabs) =====
  const renderWeeklyView = (isAssignedTab: boolean = false) => (
    <>
      <TodaySection
        routes={todayRoutes}
        dateString={todayDayDateString}
        onToggleComplete={(id) => {
          const route = routes.find(r => r.id === id);
          if (route) handleToggleComplete(route);
        }}
        onOpenActions={isAssignedTab ? (route) => {
          setSelectedAssignedRoute(route);
          setAssignedRouteSheetOpen(true);
        } : handleOpenActions}
        getRouteColors={getRouteColors}
        getDisplayLabel={getRouteDisplayLabel}
        bidCounts={isAssignedTab ? bidCounts : undefined}
        pendingSyncIds={pendingSyncIds}
        hasSyncFailedForRouteId={hasSyncFailedForRouteId}
      />
      <section>
        <h2 className="text-lg font-semibold mb-4 text-muted-foreground">
          This Week's Routes
        </h2>
        <div className="space-y-3">
          {orderedDays.map((day, index) => {
            const currentDayIdx = DAY_INDICES[today];
            const daysAfterToday = 6 - currentDayIdx;
            const hasPastDays = currentDayIdx > 0;
            const isFirstPastDay = hasPastDays && index === daysAfterToday;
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
                  onOpenActions={isAssignedTab ? (route) => {
                    setSelectedAssignedRoute(route);
                    setAssignedRouteSheetOpen(true);
                  } : handleOpenActions}
                  getRouteColors={getRouteColors}
                  getDisplayLabel={getRouteDisplayLabel}
                  bidCounts={isAssignedTab ? bidCounts : undefined}
                  pendingSyncIds={pendingSyncIds}
                  hasSyncFailedForRouteId={hasSyncFailedForRouteId}
                />
              </div>
            );
          })}
        </div>
      </section>
    </>
  );

  const renderCalendarView = (isAssignedTab: boolean = false) => (
    <div className="space-y-4">
      <Card className="p-4 rounded-[20px]">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Today's Route</h3>
          <div className="text-sm text-muted-foreground">
            {format(new Date(), "EEEE MMM d yyyy")}
          </div>
          <Badge variant="outline">{selectedDateRoutes.length}/{activeTabRoutes.length}</Badge>
        </div>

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

        <div className="grid grid-cols-7 gap-1 mb-2">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
            <div key={day} className="text-center text-xs text-muted-foreground font-medium py-2">
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: startDayOfWeek }, (_, i) => (
            <div key={`empty-${i}`} className="h-10" />
          ))}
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

      {selectedDate && (
        <div className="space-y-2">
          {selectedDateRoutes.length === 0 ? (
            <Card className="p-6 text-center rounded-[20px]">
              <p className="text-muted-foreground">No routes scheduled for this day</p>
            </Card>
          ) : (
            selectedDateRoutes.map((route) => (
              <CompactRouteCard
                key={route.id}
                route={route}
                onClick={() => isAssignedTab ? (() => {
                  setSelectedAssignedRoute(route);
                  setAssignedRouteSheetOpen(true);
                })() : handleOpenActions(route)}
                clientColors={getRouteColors(route)}
                displayLabel={getRouteDisplayLabel(route)}
                showCompletedStatus={true}
                bidCount={isAssignedTab ? bidCounts[route.id] : undefined}
                hasPendingSync={pendingSyncIds.has(route.id)} hasSyncFailed={hasSyncFailedForRouteId(route.id)}
              />
            ))
          )}
        </div>
      )}
    </div>
  );

  // ===== VIEW MODE TOGGLE (shared by My Routes and Assigned) =====
  const renderViewModeToggle = () => (
    <div className="relative flex items-center bg-muted rounded-full p-1">
      <div
        className="absolute top-1 bottom-1 rounded-full bg-background shadow-sm transition-all duration-300 ease-in-out"
        style={{
          left: viewMode === "weekly" ? "4px" : "50%",
          width: "calc(50% - 4px)",
        }}
      />
      <button
        onClick={() => setViewMode("weekly")}
        className={cn(
          "relative z-10 flex items-center justify-center gap-1.5 text-sm py-1.5 px-4 rounded-full flex-1 transition-colors duration-200",
          viewMode === "weekly"
            ? "text-foreground font-semibold"
            : "text-muted-foreground font-medium"
        )}
        data-testid="toggle-weekly"
      >
        <FaListUl className="h-4 w-4" />
        <span>Weekly</span>
      </button>
      <button
        onClick={() => setViewMode("calendar")}
        className={cn(
          "relative z-10 flex items-center justify-center gap-1.5 text-sm py-1.5 px-4 rounded-full flex-1 transition-colors duration-200",
          viewMode === "calendar"
            ? "text-foreground font-semibold"
            : "text-muted-foreground font-medium"
        )}
        data-testid="toggle-calendar"
      >
        <FaCalendarAlt className="h-4 w-4" />
        <span>Calendar</span>
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className={cn(
        "fixed top-0 left-0 right-0 z-40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-4 pt-4 transition-all duration-300",
        (actionsSheetOpen || assignedRouteSheetOpen || incomingSheetOpen) && "opacity-0 pointer-events-none -translate-y-full"
      )}>
        <div className="flex gap-2 pb-4">
          <button
            onClick={() => { setMainTab("my-routes"); setSelectedDriverId(null); setSelectedSenderId(null); }}
            className={cn(
              "flex-1 flex items-center justify-center gap-1.5 h-10 px-3 rounded-[16px] text-sm transition-all duration-250",
              mainTab === "my-routes"
                ? "font-semibold text-white"
                : "font-medium text-muted-foreground bg-muted/50 border border-border"
            )}
            style={mainTab === "my-routes" ? { backgroundColor: TAB_COLORS["my-routes"] } : {}}
            data-testid="tab-my-routes"
          >
            <Badge
              className="h-5 min-w-5 px-1.5 text-xs shrink-0 no-default-hover-elevate no-default-active-elevate"
              style={mainTab === "my-routes"
                ? { backgroundColor: "white", color: TAB_COLORS["my-routes"] }
                : { backgroundColor: TAB_COLORS["my-routes"], color: "white" }}
            >{myRoutesCount}</Badge>
            <FaRoute className="h-4 w-4 shrink-0" style={{ color: mainTab === "my-routes" ? "white" : TAB_COLORS["my-routes"] }} />
            <span className={cn(
              "whitespace-nowrap overflow-hidden transition-all duration-300",
              mainTab === "my-routes" ? "max-w-[80px] opacity-100" : "max-w-0 opacity-0"
            )}>My routes</span>
          </button>
          <button
            onClick={() => { setMainTab("assigned"); setSelectedDriverId(null); setSelectedSenderId(null); }}
            className={cn(
              "flex-1 flex items-center justify-center gap-1.5 h-10 px-3 rounded-[16px] text-sm transition-all duration-250",
              mainTab === "assigned"
                ? "font-semibold text-white"
                : "font-medium text-muted-foreground bg-muted/50 border border-border"
            )}
            style={mainTab === "assigned" ? { backgroundColor: TAB_COLORS["assigned"] } : {}}
            data-testid="tab-assigned"
          >
            <Badge
              className="h-5 min-w-5 px-1.5 text-xs shrink-0 no-default-hover-elevate no-default-active-elevate"
              style={mainTab === "assigned"
                ? { backgroundColor: "white", color: TAB_COLORS["assigned"] }
                : { backgroundColor: TAB_COLORS["assigned"], color: "white" }}
            >{assignedCount}</Badge>
            <FaUserFriends className="h-4 w-4 shrink-0" style={{ color: mainTab === "assigned" ? "white" : TAB_COLORS["assigned"] }} />
            <span className={cn(
              "whitespace-nowrap overflow-hidden transition-all duration-300",
              mainTab === "assigned" ? "max-w-[80px] opacity-100" : "max-w-0 opacity-0"
            )}>Assigned</span>
          </button>
          <button
            onClick={() => { setMainTab("incoming"); setSelectedDriverId(null); setSelectedSenderId(null); }}
            className={cn(
              "flex-1 flex items-center justify-center gap-1.5 h-10 px-3 rounded-[16px] text-sm transition-all duration-250",
              mainTab === "incoming"
                ? "font-semibold text-white"
                : "font-medium text-muted-foreground bg-muted/50 border border-border"
            )}
            style={mainTab === "incoming" ? { backgroundColor: TAB_COLORS["incoming"] } : {}}
            data-testid="tab-incoming"
          >
            <Badge
              className="h-5 min-w-5 px-1.5 text-xs shrink-0 no-default-hover-elevate no-default-active-elevate"
              style={mainTab === "incoming"
                ? { backgroundColor: "white", color: TAB_COLORS["incoming"] }
                : { backgroundColor: TAB_COLORS["incoming"], color: "white" }}
            >{incomingCount}</Badge>
            <FaInbox className="h-4 w-4 shrink-0" style={{ color: mainTab === "incoming" ? "white" : TAB_COLORS["incoming"] }} />
            <span className={cn(
              "whitespace-nowrap overflow-hidden transition-all duration-300",
              mainTab === "incoming" ? "max-w-[80px] opacity-100" : "max-w-0 opacity-0"
            )}>Incoming</span>
          </button>
        </div>
      </div>

      {(pullToRefresh.isPulling || pullToRefresh.isRefreshing) && (
        <div
          className="fixed top-[72px] left-0 right-0 z-30 flex justify-center pointer-events-none"
          style={{
            transform: `translateY(${pullToRefresh.isRefreshing ? 0 : pullToRefresh.pullDistance - 40}px)`,
            opacity: pullToRefresh.isRefreshing ? 1 : Math.min(pullToRefresh.pullDistance / 60, 1),
            transition: pullToRefresh.isRefreshing ? "transform 0.2s ease, opacity 0.2s ease" : "none",
          }}
        >
          <div className="bg-background border border-border shadow-md rounded-full p-2">
            {pullToRefresh.isRefreshing ? (
              <Loader2 className="h-4 w-4 text-muted-foreground animate-spin" />
            ) : (
              <Loader2
                className="h-4 w-4 text-muted-foreground"
                style={{ transform: `rotate(${pullToRefresh.pullDistance * 3}deg)` }}
              />
            )}
          </div>
        </div>
      )}

      <div
        className="px-4 pt-[88px]"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{
          transform: (pullToRefresh.isPulling || pullToRefresh.isRefreshing)
            ? `translateY(${pullToRefresh.isRefreshing ? 12 : pullToRefresh.pullDistance * 0.3}px)`
            : undefined,
          transition: pullToRefresh.isRefreshing ? "transform 0.2s ease" : "none",
        }}
      >

      {(mainTab === "my-routes" || mainTab === "assigned") && !selectedDriverData && (
        <div className="flex items-center justify-between gap-2 mb-4">
          {renderViewModeToggle()}
          {mainTab === "my-routes" && (
            <button
              className="h-9 w-9 rounded-full bg-muted flex items-center justify-center shrink-0 hover-elevate active-elevate-2"
              onClick={() => setExportSheetOpen(true)}
              data-testid="button-export"
            >
              <Download className="h-4 w-4 text-muted-foreground" />
            </button>
          )}
        </div>
      )}

      {mainTab === "incoming" ? (
        renderIncomingTab()
      ) : mainTab === "assigned" ? (
        renderAssignedTab()
      ) : viewMode === "calendar" ? (
        renderCalendarView(false)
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
            renderWeeklyView(false)
          )}
        </>
      )}
      </div>

      <RouteMapView
        route={actionsSheetOpen ? selectedRoute : assignedRouteSheetOpen ? selectedAssignedRoute : incomingSheetOpen ? selectedIncomingRoute : null}
        visible={actionsSheetOpen || assignedRouteSheetOpen || incomingSheetOpen}
        onClose={() => {
          if (actionsSheetOpen) setActionsSheetOpen(false);
          if (assignedRouteSheetOpen) setAssignedRouteSheetOpen(false);
          if (incomingSheetOpen) setIncomingSheetOpen(false);
        }}
        drawerSnap={drawerSnap}
      />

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
        onSnapChange={setDrawerSnap}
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
        onDelete={(id) => {
          deleteMutation.mutate(id);
          setAssignedRouteSheetOpen(false);
        }}
        drivers={drivers}
        clientColors={selectedAssignedRoute ? getClientColors(selectedAssignedRoute.clientIds) : []}
        onSnapChange={setDrawerSnap}
      />

      <IncomingRouteSheet
        route={selectedIncomingRoute}
        open={incomingSheetOpen}
        onOpenChange={setIncomingSheetOpen}
        onAccept={(id) => {
          handleAcceptRoute(id);
        }}
        onReject={(id) => {
          updateAssignmentStatusMutation.mutate({ id, status: "rejected" });
        }}
        isPending={updateAssignmentStatusMutation.isPending}
        clientColors={selectedIncomingRoute ? getClientColors(selectedIncomingRoute.clientIds) : []}
        onSnapChange={setDrawerSnap}
      />

      <ExportSheet
        open={exportSheetOpen}
        onOpenChange={setExportSheetOpen}
        routes={routes}
        clients={clients}
      />

      <SaveClientSheet
        open={saveClientSheetOpen}
        onOpenChange={(open) => {
          setSaveClientSheetOpen(open);
          if (!open) {
            setPendingAcceptRouteId(null);
            setPendingAcceptSender(null);
            setPendingDriverPricing(null);
            setPendingPricingChanged(false);
            setPendingIsExistingClient(false);
          }
        }}
        senderName={pendingAcceptSender?.name || ""}
        senderPhone={pendingAcceptSender?.phone || ""}
        onSaveAndAccept={handleSaveAndAccept}
        existingClientColors={clients.map(c => c.color).filter(Boolean)}
        loading={updateAssignmentStatusMutation.isPending}
        driverPricing={pendingDriverPricing}
        pricingChanged={pendingPricingChanged}
        isExistingClient={pendingIsExistingClient}
      />
    </div>
  );
}
