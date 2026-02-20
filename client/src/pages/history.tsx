import { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { RideHistory, Client, InsertRideHistory, InvoiceBranding, Invoice, InvoiceItem, type InvoiceStatus } from "@shared/schema";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { ActionInput } from "@/components/action-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { 
  ArrowLeft, History, Clock, Calendar, FileText, Repeat, RotateCcw,
  AlertCircle, Copy, Printer, Search, X, Filter, User, 
  ChevronRight, ChevronLeft, Users, Check,
  MapPin, ChevronDown
} from "lucide-react";
import { 
  format, startOfWeek, endOfWeek, getWeek, getYear, 
  startOfMonth, endOfMonth, startOfDay, endOfDay,
  subMonths, addMonths, isSameDay, isSameMonth, isWithinInterval
} from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { CreateRouteSheet } from "@/components/create-route-sheet";
import { RideDetailSheet } from "@/components/ride-detail-sheet";
import { InsertRoute } from "@shared/schema";
import { generateInvoicePDF } from "@/lib/generateInvoicePDF";
import { InvoiceDetailModal } from "@/components/invoice-detail-modal";
import { extractCityFromAddress } from "@/components/compact-route-card";
import carImage from "@assets/ChatGPT_Image_Feb_4,_2026,_10_43_00_PM_1770588622403.png";

interface WeeklySummary {
  weekKey: string;
  weekLabel: string;
  startDate: Date;
  endDate: Date;
  recurringRides: RideHistory[];
  oneTimeRides: RideHistory[];
  recurringTotal: number;
  oneTimeTotal: number;
  grandTotal: number;
}

interface DailySummary {
  dateKey: string;
  dateLabel: string;
  date: Date;
  rides: RideHistory[];
  total: number;
}

interface MonthlySummary {
  monthKey: string;
  monthLabel: string;
  startDate: Date;
  endDate: Date;
  rides: RideHistory[];
  total: number;
}

interface ClientSummary {
  clientId: string;
  clientName: string;
  clientColor: string;
  rides: RideHistory[];
  totalAmount: number;
  tripCount: number;
}

type ViewMode = "overview" | "client-detail";
type BreakdownMode = "weekly" | "daily" | "monthly";
type PeriodType = "today" | "this-week" | "this-month" | "custom" | "all";
type PageTab = "history" | "invoices";

export default function HistoryPage() {
  const { toast } = useToast();
  
  const [viewMode, setViewMode] = useState<ViewMode>("overview");
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [breakdownMode, setBreakdownMode] = useState<BreakdownMode>("weekly");
  const [periodType, setPeriodType] = useState<PeriodType>("this-month");
  const [selectedMonth, setSelectedMonth] = useState<Date>(new Date());
  const [customDateFrom, setCustomDateFrom] = useState<Date | undefined>(undefined);
  const [customDateTo, setCustomDateTo] = useState<Date | undefined>(undefined);
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [editSheetOpen, setEditSheetOpen] = useState(false);
  const [selectedRide, setSelectedRide] = useState<RideHistory | null>(null);
  const [selectedRidesForInvoice, setSelectedRidesForInvoice] = useState<Set<string>>(new Set());
  const [invoiceSelectionMode, setInvoiceSelectionMode] = useState(false);
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [tempSelectedMonth, setTempSelectedMonth] = useState<Date>(new Date());
  const [activeTab, setActiveTab] = useState<PageTab>("history");
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
  const [selectedInvoiceClientKey, setSelectedInvoiceClientKey] = useState<string | null>(null);
  const [invoiceClientSearch, setInvoiceClientSearch] = useState("");
  const [invoiceSearch, setInvoiceSearch] = useState("");
  const [detailSheetOpen, setDetailSheetOpen] = useState(false);
  const [detailRide, setDetailRide] = useState<RideHistory | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeTab, viewMode, selectedInvoiceClientKey]);

  const { data: history = [], isLoading } = useQuery<RideHistory[]>({
    queryKey: ["/api/ride-history"],
    refetchInterval: 30000,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, ride }: { id: string; ride: InsertRideHistory }) => 
      apiRequest("PUT", `/api/ride-history/${id}`, ride),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ride-history"] });
      setEditSheetOpen(false);
      setSelectedRide(null);
      toast({ title: "Ride updated", variant: "success" });
    },
    onError: () => {
      toast({ title: "Failed to update ride", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => 
      apiRequest("DELETE", `/api/ride-history/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ride-history"] });
      setEditSheetOpen(false);
      setSelectedRide(null);
      toast({ title: "Ride deleted", variant: "success" });
    },
    onError: () => {
      toast({ title: "Failed to delete ride", variant: "destructive" });
    },
  });

  const handleRideClick = (ride: RideHistory) => {
    if (invoiceSelectionMode) {
      toggleRideSelection(ride.id);
    } else {
      setDetailRide(ride);
      setDetailSheetOpen(true);
    }
  };

  const handleOpenEditFromDetail = (ride: RideHistory) => {
    setSelectedRide(ride);
    setEditSheetOpen(true);
  };

  const handleSubmitRide = (ride: InsertRideHistory) => {
    if (selectedRide) {
      updateMutation.mutate({ id: selectedRide.id, ride });
    }
  };

  const handleDeleteRide = (id: string) => {
    deleteMutation.mutate(id);
  };

  const { data: clients = [] } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
  });

  const { data: pricing } = useQuery<{ weeklyRate: number; hourlyDrivingRate: number; hourlyWaitingRate: number; pricePerStop: number; roundTripPercent: number }>({
    queryKey: ["/api/pricing"],
  });

  const { data: branding } = useQuery<InvoiceBranding>({
    queryKey: ["/api/invoice-branding"],
  });

  const { data: invoicesList = [], isLoading: invoicesLoading } = useQuery<Invoice[]>({
    queryKey: ["/api/invoices"],
    refetchInterval: 30000,
  });

  const { data: selectedInvoiceData } = useQuery<{ items: InvoiceItem[] } & Invoice>({
    queryKey: ["/api/invoices", selectedInvoiceId],
    enabled: !!selectedInvoiceId,
  });

  const createInvoiceMutation = useMutation({
    mutationFn: (data: { clientId: string | null; clientName: string; clientColor: string; rideHistoryIds: string[] }) =>
      apiRequest("POST", "/api/invoices", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/ride-history/invoice-status"] });
      toast({ title: "Invoice created", variant: "success" });
    },
    onError: () => {
      toast({ title: "Failed to create invoice", variant: "destructive" });
    },
  });

  const updateInvoiceStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: InvoiceStatus }) =>
      apiRequest("PATCH", `/api/invoices/${id}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/ride-history/invoice-status"] });
      if (selectedInvoiceId) {
        queryClient.invalidateQueries({ queryKey: ["/api/invoices", selectedInvoiceId] });
      }
      toast({ title: "Invoice updated", variant: "success" });
    },
    onError: () => {
      toast({ title: "Failed to update invoice", variant: "destructive" });
    },
  });

  const sendInvoiceMutation = useMutation({
    mutationFn: async ({ id, toEmail, ccEmail, subject, message, paymentInfo }: { id: string; toEmail: string; ccEmail?: string; subject?: string; message?: string; paymentInfo?: string }) => {
      const res = await apiRequest("POST", `/api/invoices/${id}/send`, { toEmail, ccEmail, subject, message, paymentInfo });
      return res.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/ride-history/invoice-status"] });
      if (selectedInvoiceId) {
        queryClient.invalidateQueries({ queryKey: ["/api/invoices", selectedInvoiceId] });
      }
      if (data?.warning || data?.success === false) {
        const errorMsg = data.warning || "Email delivery failed";
        toast({ title: "Email delivery failed", description: errorMsg, variant: "destructive" });
      } else {
        toast({ title: "Invoice sent successfully", variant: "success" });
      }
    },
    onError: (error: any) => {
      toast({ title: error?.message || "Failed to send invoice", variant: "destructive" });
    },
  });

  const recordPaymentMutation = useMutation({
    mutationFn: ({ id, amount }: { id: string; amount: number }) =>
      apiRequest("POST", `/api/invoices/${id}/payment`, { amount }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/ride-history/invoice-status"] });
      if (selectedInvoiceId) {
        queryClient.invalidateQueries({ queryKey: ["/api/invoices", selectedInvoiceId] });
      }
      toast({ title: "Payment recorded", variant: "success" });
    },
    onError: () => {
      toast({ title: "Failed to record payment", variant: "destructive" });
    },
  });

  const removeInvoiceItemMutation = useMutation({
    mutationFn: ({ invoiceId, itemId }: { invoiceId: string; itemId: string }) =>
      apiRequest("DELETE", `/api/invoices/${invoiceId}/items/${itemId}`),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/invoices", variables.invoiceId] });
      queryClient.invalidateQueries({ queryKey: ["/api/ride-history/invoice-status"] });
      toast({ title: "Item removed", variant: "success" });
    },
    onError: () => {
      toast({ title: "Failed to remove item", variant: "destructive" });
    },
  });

  const regenerateInvoiceMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest("POST", `/api/invoices/${id}/regenerate`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/ride-history/invoice-status"] });
      if (selectedInvoiceId) {
        queryClient.invalidateQueries({ queryKey: ["/api/invoices", selectedInvoiceId] });
      }
      toast({ title: "Invoice regenerated", variant: "success" });
    },
    onError: () => {
      toast({ title: "Failed to regenerate invoice", variant: "destructive" });
    },
  });

  const deleteInvoiceMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest("DELETE", `/api/invoices/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/ride-history/invoice-status"] });
      setSelectedInvoiceId(null);
      toast({ title: "Invoice deleted", variant: "success" });
    },
    onError: () => {
      toast({ title: "Failed to delete invoice", variant: "destructive" });
    },
  });

  const getClientColors = (clientIds: string[] | null | undefined): string[] => {
    if (!clientIds || clientIds.length === 0) return ["#6B7280"];
    return clientIds
      .map(id => clients.find(c => c.id === id)?.color)
      .filter((color): color is string => !!color);
  };

  const getDateRange = useMemo(() => {
    const now = new Date();
    switch (periodType) {
      case "today":
        return { from: startOfDay(now), to: endOfDay(now) };
      case "this-week":
        return { from: startOfWeek(now, { weekStartsOn: 0 }), to: endOfWeek(now, { weekStartsOn: 0 }) };
      case "this-month":
        return { from: startOfMonth(selectedMonth), to: endOfMonth(selectedMonth) };
      case "custom":
        return { from: customDateFrom, to: customDateTo };
      case "all":
      default:
        return { from: undefined, to: undefined };
    }
  }, [periodType, selectedMonth, customDateFrom, customDateTo]);

  const filteredHistory = useMemo(() => {
    let filtered = history;

    const { from, to } = getDateRange;
    if (from || to) {
      filtered = filtered.filter(ride => {
        const rideDate = new Date(ride.completedAt);
        if (from && to) {
          return isWithinInterval(rideDate, { start: from, end: to });
        }
        if (from) return rideDate >= from;
        if (to) return rideDate <= to;
        return true;
      });
    }

    if (selectedClientId) {
      filtered = filtered.filter(ride => 
        ride.clientIds?.includes(selectedClientId)
      );
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(ride => {
        const clientNamesStr = ride.clientNames?.filter((n): n is string => !!n).join(" ").toLowerCase() || "";
        return (
          clientNamesStr.includes(query) ||
          ride.fromAddress.toLowerCase().includes(query) ||
          ride.toAddress.toLowerCase().includes(query) ||
          (ride.driverName && ride.driverName.toLowerCase().includes(query))
        );
      });
    }

    return filtered;
  }, [history, getDateRange, selectedClientId, searchQuery]);

  const invoiceClient = useMemo(() => {
    if (!selectedInvoiceData?.clientId) return undefined;
    return clients.find(c => c.id === selectedInvoiceData.clientId);
  }, [selectedInvoiceData?.clientId, clients]);


  const rideIds = useMemo(() => filteredHistory.map(r => r.id), [filteredHistory]);
  
  const { data: rideInvoiceStatus = {} } = useQuery<Record<string, { invoiceId: string; invoiceNumber: string; status: string }>>({
    queryKey: ["/api/ride-history/invoice-status", rideIds],
    queryFn: async () => {
      if (rideIds.length === 0) return {};
      const res = await apiRequest("POST", "/api/ride-history/invoice-status", { rideHistoryIds: rideIds });
      return res.json();
    },
    enabled: rideIds.length > 0,
  });

  const getWeeklySummaries = (rides: RideHistory[]): WeeklySummary[] => {
    const weekMap = new Map<string, WeeklySummary>();

    rides.forEach(ride => {
      const completedDate = new Date(ride.completedAt);
      const weekStart = startOfWeek(completedDate, { weekStartsOn: 0 });
      const weekEnd = endOfWeek(completedDate, { weekStartsOn: 0 });
      const weekNum = getWeek(completedDate, { weekStartsOn: 0 });
      const year = getYear(completedDate);
      const weekKey = `${year}-W${weekNum}`;

      if (!weekMap.has(weekKey)) {
        weekMap.set(weekKey, {
          weekKey,
          weekLabel: `Week of ${format(weekStart, "MMM d")} - ${format(weekEnd, "MMM d, yyyy")}`,
          startDate: weekStart,
          endDate: weekEnd,
          recurringRides: [],
          oneTimeRides: [],
          recurringTotal: 0,
          oneTimeTotal: 0,
          grandTotal: 0,
        });
      }

      const summary = weekMap.get(weekKey)!;
      if (ride.isRecurring) {
        summary.recurringRides.push(ride);
      } else {
        summary.oneTimeRides.push(ride);
      }
    });

    weekMap.forEach(summary => {
      const weeklyBase = summary.recurringRides.length > 0 ? (pricing?.weeklyRate || 0) : 0;
      const recurringExtras = summary.recurringRides.reduce((sum, ride) => {
        return sum + (ride.duration && ride.price ? ride.price : 0);
      }, 0);
      summary.recurringTotal = weeklyBase + recurringExtras;
      summary.oneTimeTotal = summary.oneTimeRides.reduce((sum, ride) => {
        return sum + (ride.price || 0);
      }, 0);
      summary.grandTotal = summary.recurringTotal + summary.oneTimeTotal;
    });

    return Array.from(weekMap.values()).sort((a, b) => b.startDate.getTime() - a.startDate.getTime());
  };

  const getDailySummaries = (rides: RideHistory[]): DailySummary[] => {
    const dayMap = new Map<string, DailySummary>();

    rides.forEach(ride => {
      const completedDate = new Date(ride.completedAt);
      const dateKey = format(completedDate, "yyyy-MM-dd");

      if (!dayMap.has(dateKey)) {
        dayMap.set(dateKey, {
          dateKey,
          dateLabel: format(completedDate, "EEEE, MMM d, yyyy"),
          date: startOfDay(completedDate),
          rides: [],
          total: 0,
        });
      }

      const summary = dayMap.get(dateKey)!;
      summary.rides.push(ride);
      if (!ride.isRecurring) {
        summary.total += ride.price || 0;
      } else if (ride.duration && ride.price) {
        summary.total += ride.price;
      }
    });

    return Array.from(dayMap.values()).sort((a, b) => b.date.getTime() - a.date.getTime());
  };

  const getMonthlySummaries = (rides: RideHistory[]): MonthlySummary[] => {
    const monthMap = new Map<string, MonthlySummary>();

    rides.forEach(ride => {
      const completedDate = new Date(ride.completedAt);
      const monthKey = format(completedDate, "yyyy-MM");

      if (!monthMap.has(monthKey)) {
        const monthStart = startOfMonth(completedDate);
        monthMap.set(monthKey, {
          monthKey,
          monthLabel: format(completedDate, "MMMM yyyy"),
          startDate: monthStart,
          endDate: endOfMonth(completedDate),
          rides: [],
          total: 0,
        });
      }

      const summary = monthMap.get(monthKey)!;
      summary.rides.push(ride);
    });

    monthMap.forEach(summary => {
      const weeklySummaries = getWeeklySummaries(summary.rides);
      summary.total = weeklySummaries.reduce((sum, week) => sum + week.grandTotal, 0);
    });

    return Array.from(monthMap.values()).sort((a, b) => b.startDate.getTime() - a.startDate.getTime());
  };

  const clientSummaries = useMemo((): ClientSummary[] => {
    const clientMap = new Map<string, ClientSummary>();
    
    filteredHistory.forEach(ride => {
      (ride.clientIds || []).forEach((clientId, index) => {
        if (!clientMap.has(clientId)) {
          const client = clients.find(c => c.id === clientId);
          clientMap.set(clientId, {
            clientId,
            clientName: ride.clientNames?.[index] || client?.name || "Unknown",
            clientColor: client?.color || "#6B7280",
            rides: [],
            totalAmount: 0,
            tripCount: 0,
          });
        }
        const summary = clientMap.get(clientId)!;
        if (!summary.rides.some(r => r.id === ride.id)) {
          summary.rides.push(ride);
          summary.tripCount++;
        }
      });
    });

    clientMap.forEach(summary => {
      const clientWeeklySummaries = getWeeklySummaries(summary.rides);
      summary.totalAmount = clientWeeklySummaries.reduce((sum, week) => sum + week.grandTotal, 0);
    });

    return Array.from(clientMap.values()).sort((a, b) => b.totalAmount - a.totalAmount);
  }, [filteredHistory, clients, pricing]);

  const periodTotal = useMemo(() => {
    const weeklySummaries = getWeeklySummaries(filteredHistory);
    return weeklySummaries.reduce((sum, week) => sum + week.grandTotal, 0);
  }, [filteredHistory, pricing]);

  const toggleRideSelection = (rideId: string) => {
    const newSelection = new Set(selectedRidesForInvoice);
    if (newSelection.has(rideId)) {
      newSelection.delete(rideId);
    } else {
      newSelection.add(rideId);
    }
    setSelectedRidesForInvoice(newSelection);
  };

  const selectAllVisible = () => {
    const newSelection = new Set(selectedRidesForInvoice);
    filteredHistory.forEach(ride => newSelection.add(ride.id));
    setSelectedRidesForInvoice(newSelection);
  };

  const clearSelection = () => {
    setSelectedRidesForInvoice(new Set());
  };

  const generateInvoiceFromSelection = async () => {
    const selectedRides = filteredHistory.filter(r => selectedRidesForInvoice.has(r.id));
    if (selectedRides.length === 0) {
      toast({ title: "No rides selected", variant: "destructive" });
      return;
    }

    const clientGroups = new Map<string, { clientId: string | null; clientName: string; clientColor: string; rideIds: string[] }>();
    
    for (const ride of selectedRides) {
      const clientId = ride.clientIds?.[0] || null;
      const clientName = ride.clientNames?.filter((n): n is string => !!n).join(", ") || "Unknown";
      const client = clientId ? clients.find(c => c.id === clientId) : null;
      const clientColor = client?.color || "#6B7280";
      const key = clientId || `unknown-${clientName}`;
      
      if (!clientGroups.has(key)) {
        clientGroups.set(key, { clientId, clientName, clientColor, rideIds: [] });
      }
      clientGroups.get(key)!.rideIds.push(ride.id);
    }

    try {
      for (const group of Array.from(clientGroups.values())) {
        await createInvoiceMutation.mutateAsync({
          clientId: group.clientId,
          clientName: group.clientName,
          clientColor: group.clientColor,
          rideHistoryIds: group.rideIds,
        });
      }
      
      setInvoiceSelectionMode(false);
      setSelectedRidesForInvoice(new Set());
      setActiveTab("invoices");
    } catch (error) {
      console.error("Failed to create invoice:", error);
    }
  };

  const handleClientClick = (clientId: string) => {
    setSelectedClientId(clientId);
    setViewMode("client-detail");
  };

  const handleBackToOverview = () => {
    setSelectedClientId(null);
    setViewMode("overview");
    setInvoiceSelectionMode(false);
    setSelectedRidesForInvoice(new Set());
  };

  const renderPeriodSelector = () => (
    <div className="space-y-2 mb-4">
      <div className="flex flex-wrap gap-2">
        <Select value={periodType} onValueChange={(v) => setPeriodType(v as PeriodType)}>
          <SelectTrigger className="w-[140px] rounded-[20px]" data-testid="select-period-type">
            <SelectValue placeholder="Period" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="today">Today</SelectItem>
            <SelectItem value="this-week">This Week</SelectItem>
            <SelectItem value="this-month">This Month</SelectItem>
            <SelectItem value="custom">Custom Range</SelectItem>
            <SelectItem value="all">All Time</SelectItem>
          </SelectContent>
        </Select>

        {periodType === "this-month" && (
          <div className="flex items-center gap-2">
            <Popover open={monthPickerOpen} onOpenChange={(open) => {
              setMonthPickerOpen(open);
              if (open) setTempSelectedMonth(selectedMonth);
            }}>
              <PopoverTrigger asChild>
                <Button variant="outline" className="gap-2" data-testid="button-month-picker">
                  <Calendar className="h-4 w-4" />
                  {format(selectedMonth, "MMM yyyy")}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-3" align="start">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setTempSelectedMonth(subMonths(tempSelectedMonth, 12))}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <span className="font-semibold">{format(tempSelectedMonth, "yyyy")}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setTempSelectedMonth(addMonths(tempSelectedMonth, 12))}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {Array.from({ length: 12 }, (_, i) => {
                      const monthDate = new Date(tempSelectedMonth.getFullYear(), i, 1);
                      const isSelected = isSameMonth(monthDate, tempSelectedMonth);
                      return (
                        <Button
                          key={i}
                          variant={isSelected ? "default" : "ghost"}
                          size="sm"
                          onClick={() => setTempSelectedMonth(monthDate)}
                          className="text-sm"
                        >
                          {format(monthDate, "MMM")}
                        </Button>
                      );
                    })}
                  </div>
                  <div className="flex justify-between pt-2 border-t">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setTempSelectedMonth(new Date());
                        setSelectedMonth(new Date());
                        setMonthPickerOpen(false);
                      }}
                    >
                      Today
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => {
                        setSelectedMonth(tempSelectedMonth);
                        setMonthPickerOpen(false);
                      }}
                      data-testid="button-confirm-month"
                    >
                      <Check className="h-4 w-4 mr-1" />
                      Confirm
                    </Button>
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        )}
      </div>

      {periodType === "custom" && (
        <div className="flex gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="flex-1 rounded-[20px]" data-testid="button-custom-from">
                <Calendar className="mr-2 h-4 w-4" />
                {customDateFrom ? format(customDateFrom, "MMM d, yyyy") : "From date"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <CalendarComponent
                mode="single"
                selected={customDateFrom}
                onSelect={setCustomDateFrom}
                initialFocus
              />
            </PopoverContent>
          </Popover>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="flex-1 rounded-[20px]" data-testid="button-custom-to">
                <Calendar className="mr-2 h-4 w-4" />
                {customDateTo ? format(customDateTo, "MMM d, yyyy") : "To date"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <CalendarComponent
                mode="single"
                selected={customDateTo}
                onSelect={setCustomDateTo}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>
      )}
    </div>
  );

  const renderSummaryCard = () => (
    <Card className="p-4 mb-4 rounded-[20px]">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold">
            {periodType === "today" ? "Today's" : 
             periodType === "this-week" ? "This Week's" :
             periodType === "this-month" ? format(selectedMonth, "MMMM") + "'s" :
             periodType === "custom" ? "Custom Range" : "All-Time"} Summary
          </h2>
        </div>
        <Badge variant="secondary">{filteredHistory.length} trips</Badge>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-muted-foreground">Total Amount</span>
        <span className="text-2xl font-bold text-primary">${periodTotal.toFixed(2)}</span>
      </div>
    </Card>
  );

  const renderClientList = () => (
    <section className="mb-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <Users className="h-5 w-5" />
          Clients
        </h3>
      </div>
      {clientSummaries.length === 0 ? (
        <Card className="p-6 text-center rounded-[20px]">
          <Users className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
          <p className="text-muted-foreground">No client data for this period</p>
        </Card>
      ) : (
        <div className="space-y-2">
          {clientSummaries.map((summary) => (
            <Card 
              key={summary.clientId}
              className="p-4 cursor-pointer hover-elevate rounded-[20px]"
              onClick={() => handleClientClick(summary.clientId)}
              data-testid={`client-card-${summary.clientId}`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div 
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold"
                    style={{ backgroundColor: summary.clientColor }}
                  >
                    {summary.clientName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-medium">{summary.clientName}</p>
                    <p className="text-sm text-muted-foreground">{summary.tripCount} trips</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-primary">${summary.totalAmount.toFixed(2)}</span>
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </section>
  );

  const renderClientDetailControls = () => (
    <div className="mb-4">
      {!invoiceSelectionMode ? (
        <Button 
          variant="outline"
          onClick={() => setInvoiceSelectionMode(true)}
          data-testid="button-create-invoice"
        >
          <FileText className="h-4 w-4 mr-1" />
          Create Invoice
        </Button>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">
              {selectedRidesForInvoice.size} trips selected
            </span>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={selectAllVisible} data-testid="button-select-all">
                Select All
              </Button>
              <Button variant="ghost" size="sm" onClick={clearSelection} data-testid="button-clear-selection">
                Clear
              </Button>
            </div>
          </div>
          <div className="flex gap-2">
            <Button 
              onClick={generateInvoiceFromSelection}
              disabled={selectedRidesForInvoice.size === 0}
              data-testid="button-generate-invoice"
            >
              <Printer className="h-4 w-4 mr-1" />
              Generate Invoice
            </Button>
            <Button 
              variant="outline" 
              onClick={() => {
                setInvoiceSelectionMode(false);
                setSelectedRidesForInvoice(new Set());
              }}
              data-testid="button-cancel-invoice"
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );

  const getInvoiceLabel = (rideId: string) => {
    const status = rideInvoiceStatus[rideId]?.status;
    if (status === "paid") return "Paid";
    if (status === "sent") return "Invoiced";
    if (status === "draft") return "Draft Invoice";
    return null;
  };

  const renderRideItem = (ride: RideHistory) => {
    const clientColors = getClientColors(ride.clientIds);
    const fromCity = extractCityFromAddress(ride.fromAddress, ride.fromAddressName);
    const toCity = extractCityFromAddress(ride.toAddress, ride.toAddressName);
    const stopsCount = ride.stopsCount ?? 0;
    const invoiceLabel = getInvoiceLabel(ride.id);
    const invoiceStatus = rideInvoiceStatus[ride.id]?.status;

    return (
      <div
        key={ride.id}
        className={`p-4 bg-muted/50 dark:bg-muted/30 rounded-[20px] hover-elevate active-elevate-2 cursor-pointer relative overflow-hidden flex gap-4 items-start ${
          invoiceSelectionMode && selectedRidesForInvoice.has(ride.id) ? 'ring-2 ring-primary' : ''
        } ${clientColors.length > 0 ? 'pl-5' : ''}`}
        onClick={() => handleRideClick(ride)}
        data-testid={`ride-item-${ride.id}`}
      >
        {clientColors.length > 0 && (
          <div
            className="absolute left-0 top-0 bottom-0 w-1.5 rounded-l-[20px]"
            style={{
              background: clientColors.length === 1
                ? clientColors[0]
                : `linear-gradient(to bottom, ${clientColors.map((c, i) => `${c} ${(i / clientColors.length) * 100}%, ${c} ${((i + 1) / clientColors.length) * 100}%`).join(', ')})`,
            }}
          />
        )}

        {invoiceSelectionMode && (
          <div className="shrink-0 flex items-center pt-5">
            <Checkbox
              checked={selectedRidesForInvoice.has(ride.id)}
              onCheckedChange={() => toggleRideSelection(ride.id)}
              onClick={(e) => e.stopPropagation()}
              data-testid={`checkbox-ride-${ride.id}`}
            />
          </div>
        )}

        <div className="shrink-0 w-[72px] h-[72px] rounded-[10px] bg-muted dark:bg-muted/50 flex items-center justify-center overflow-hidden">
          <img
            src={carImage}
            alt=""
            className="w-[64px] h-[64px] object-contain pointer-events-none"
          />
        </div>

        <div className="flex-1 min-w-0 flex flex-col gap-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white dark:bg-card border border-border/60 rounded-lg">
              <Clock className="h-3.5 w-3.5 text-foreground/70" />
              <span className="text-sm font-medium text-foreground">{format(new Date(ride.completedAt), "MMM d, h:mm a")}</span>
            </div>
            {ride.isRecurring && (
              <Badge variant="default" className="flex items-center gap-1 text-xs px-2 py-0.5">
                <Repeat className="h-3 w-3" />
              </Badge>
            )}
            {ride.isRoundTrip && (
              <Badge variant="secondary" className="flex items-center gap-1 text-xs px-2 py-0.5">
                <RotateCcw className="h-3 w-3" />
              </Badge>
            )}
          </div>

          <p className="text-sm font-bold text-foreground tracking-tight">
            {fromCity}
            {stopsCount > 0 && (
              <span className="text-xs text-muted-foreground font-medium"> +{stopsCount}</span>
            )}
            {" → "}
            {toCity}
          </p>

          <p className="text-sm font-medium text-muted-foreground truncate">
            {invoiceLabel ? (
              <span className={
                invoiceStatus === "paid" ? "text-green-600 dark:text-green-400" :
                invoiceStatus === "sent" ? "text-blue-600 dark:text-blue-400" :
                ""
              }>
                {invoiceLabel}
              </span>
            ) : (
              ride.clientNames?.filter((n): n is string => !!n).join(", ") || "Unknown"
            )}
            {ride.price !== null && ride.price !== undefined && (
              <span className="text-foreground font-semibold float-right">${ride.price.toFixed(2)}</span>
            )}
          </p>
        </div>
      </div>
    );
  };

  const renderClientDetail = () => {
    const clientRides = filteredHistory;
    const client = clients.find(c => c.id === selectedClientId);
    const clientWeeklyData = getWeeklySummaries(clientRides);
    const clientTotal = clientWeeklyData.reduce((sum, week) => sum + week.grandTotal, 0);

    return (
      <>
        <Card className="p-4 mb-4 rounded-[20px]">
          <div className="flex items-center gap-3 mb-3">
            <div 
              className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-xl"
              style={{ backgroundColor: client?.color || "#6B7280" }}
            >
              {client?.name.charAt(0).toUpperCase() || "?"}
            </div>
            <div>
              <h2 className="text-xl font-bold">{client?.name || "Unknown"}</h2>
              <p className="text-sm text-muted-foreground">{clientRides.length} trips</p>
            </div>
          </div>
          
          <div className="pt-3 border-t space-y-3">
            <div className="flex items-center justify-between">
              <Select value={periodType} onValueChange={(v) => setPeriodType(v as PeriodType)}>
                <SelectTrigger className="w-[130px] rounded-[20px]" data-testid="select-period-type-client">
                  <SelectValue placeholder="Period" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="today">Today</SelectItem>
                  <SelectItem value="this-week">This Week</SelectItem>
                  <SelectItem value="this-month">This Month</SelectItem>
                  <SelectItem value="custom">Custom Range</SelectItem>
                  <SelectItem value="all">All Time</SelectItem>
                </SelectContent>
              </Select>

              <div className="text-right">
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Total Amount</div>
                <div className="text-2xl font-bold text-primary">${clientTotal.toFixed(2)}</div>
              </div>
            </div>

            {periodType === "this-month" && (
              <Popover open={monthPickerOpen} onOpenChange={(open) => {
                setMonthPickerOpen(open);
                if (open) setTempSelectedMonth(selectedMonth);
              }}>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-2" data-testid="button-month-picker-client">
                    <Calendar className="h-4 w-4" />
                    {format(selectedMonth, "MMM yyyy")}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-3" align="start">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setTempSelectedMonth(subMonths(tempSelectedMonth, 12))}
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <span className="font-semibold">{format(tempSelectedMonth, "yyyy")}</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setTempSelectedMonth(addMonths(tempSelectedMonth, 12))}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {Array.from({ length: 12 }, (_, i) => {
                        const monthDate = new Date(tempSelectedMonth.getFullYear(), i, 1);
                        const isSelected = isSameMonth(monthDate, tempSelectedMonth);
                        return (
                          <Button
                            key={i}
                            variant={isSelected ? "default" : "ghost"}
                            size="sm"
                            onClick={() => setTempSelectedMonth(monthDate)}
                            className="text-sm"
                          >
                            {format(monthDate, "MMM")}
                          </Button>
                        );
                      })}
                    </div>
                    <div className="flex justify-between pt-2 border-t">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setTempSelectedMonth(new Date());
                          setSelectedMonth(new Date());
                          setMonthPickerOpen(false);
                        }}
                      >
                        Today
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => {
                          setSelectedMonth(tempSelectedMonth);
                          setMonthPickerOpen(false);
                        }}
                        data-testid="button-confirm-month-client"
                      >
                        <Check className="h-4 w-4 mr-1" />
                        Confirm
                      </Button>
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            )}

            {periodType === "custom" && (
              <div className="flex gap-2">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm" className="flex-1 rounded-[20px]" data-testid="button-custom-from-client">
                      <Calendar className="mr-2 h-4 w-4" />
                      {customDateFrom ? format(customDateFrom, "MMM d, yyyy") : "From date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <CalendarComponent
                      mode="single"
                      selected={customDateFrom}
                      onSelect={setCustomDateFrom}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm" className="flex-1 rounded-[20px]" data-testid="button-custom-to-client">
                      <Calendar className="mr-2 h-4 w-4" />
                      {customDateTo ? format(customDateTo, "MMM d, yyyy") : "To date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <CalendarComponent
                      mode="single"
                      selected={customDateTo}
                      onSelect={setCustomDateTo}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
            )}
          </div>
        </Card>

        {renderClientDetailControls()}

        <div className="space-y-2">
          {clientRides
            .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())
            .map(renderRideItem)}
        </div>
      </>
    );
  };

  const renderAllRides = () => {
    const weeklySummaries = getWeeklySummaries(filteredHistory);
    
    return (
      <section>
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          All Trips
          <Badge variant="outline">{filteredHistory.length}</Badge>
        </h3>
        
        <div className="space-y-4">
          {weeklySummaries.map((week) => (
            <Accordion key={week.weekKey} type="single" collapsible className="w-full">
              <AccordionItem value={week.weekKey} className="border rounded-[20px] bg-card">
                <AccordionTrigger className="px-4 hover:no-underline" data-testid={`accordion-week-${week.weekKey}`}>
                  <div className="flex flex-col items-start text-left w-full pr-2">
                    <span className="font-semibold">{week.weekLabel}</span>
                    <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
                      <span className="flex items-center gap-1">
                        <Repeat className="h-3 w-3" />
                        {week.recurringRides.length} recurring
                      </span>
                      <span className="flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" />
                        {week.oneTimeRides.length} one-time
                      </span>
                    </div>
                    <div className="text-lg font-bold text-primary mt-1">
                      ${week.grandTotal.toFixed(2)}
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-4 pb-4">
                  <div className="space-y-2">
                    {[...week.recurringRides, ...week.oneTimeRides]
                      .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())
                      .map(renderRideItem)}
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          ))}
        </div>
      </section>
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <header className="sticky top-0 z-40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b mb-4">
          <div className="px-4 py-4">
            <h1 className="text-2xl font-bold">Trip History</h1>
          </div>
        </header>
        <div className="px-4">
          <Skeleton className="h-40 w-full rounded-lg mb-4" />
          <Skeleton className="h-24 w-full rounded-lg mb-4" />
          <Skeleton className="h-24 w-full rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b mb-4">
        <div className="px-4 py-4 flex items-center gap-3">
          {(viewMode === "client-detail" || selectedInvoiceClientKey) && (
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-10 w-10 -ml-2" 
              onClick={() => {
                if (selectedInvoiceClientKey) {
                  setSelectedInvoiceClientKey(null);
                  setInvoiceSearch("");
                } else {
                  handleBackToOverview();
                }
              }}
              data-testid="button-back-to-overview"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
          )}
          {selectedInvoiceClientKey ? (() => {
            const clientInvoice = invoicesList.find(i => (i.clientId || i.clientName) === selectedInvoiceClientKey);
            return (
              <div className="flex items-center gap-3">
                <div 
                  className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0"
                  style={{ backgroundColor: clientInvoice?.clientColor || "#3B82F6" }}
                >
                  {(clientInvoice?.clientName || "?").charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-base leading-tight">{clientInvoice?.clientName || "Client"}</p>
                </div>
              </div>
            );
          })() : (
            <h1 className="text-2xl font-bold" data-testid="text-history-title">
              {viewMode === "client-detail" ? "Client Details" : "Trip History"}
            </h1>
          )}
        </div>
        {viewMode !== "client-detail" && !selectedInvoiceClientKey && (
          <div className="px-4 flex">
            <button
              onClick={() => setActiveTab("history")}
              className={`flex-1 pb-3 text-sm font-medium text-center transition-colors relative ${
                activeTab === "history"
                  ? "text-foreground"
                  : "text-muted-foreground"
              }`}
              data-testid="tab-history"
            >
              History
              {activeTab === "history" && (
                <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-foreground" />
              )}
            </button>
            <button
              onClick={() => setActiveTab("invoices")}
              className={`flex-1 pb-3 text-sm font-medium text-center transition-colors relative ${
                activeTab === "invoices"
                  ? "text-foreground"
                  : "text-muted-foreground"
              }`}
              data-testid="tab-invoices"
            >
              Invoices
              {activeTab === "invoices" && (
                <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-foreground" />
              )}
            </button>
          </div>
        )}
      </header>
      <div className="px-4">

      {activeTab === "history" && (
        <>
          {viewMode === "overview" && (
            <>
              {renderPeriodSelector()}

              {history.length > 0 && (
                <div className="mb-4">
                  <div className="flex gap-2 items-center">
                    <div className="flex-1">
                      <ActionInput 
                        icon={<Search className="h-4 w-4" />}
                        placeholder="Search client, address, driver..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        data-testid="input-search"
                      />
                    </div>
                    {searchQuery && (
                      <Button variant="ghost" size="icon" onClick={() => setSearchQuery("")} data-testid="button-clear-search">
                        <X className="h-5 w-5" />
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {history.length === 0 ? (
            <Card className="p-8 text-center rounded-[20px]">
              <History className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
              <p className="text-muted-foreground">No trip history yet</p>
              <p className="text-sm text-muted-foreground/70">Completed trips will appear here</p>
            </Card>
          ) : filteredHistory.length === 0 ? (
            <Card className="p-8 text-center rounded-[20px]">
              <Search className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
              <p className="text-muted-foreground">No results found</p>
              <p className="text-sm text-muted-foreground/70">Try adjusting your filters or period</p>
            </Card>
          ) : viewMode === "overview" ? (
            <>
              {renderSummaryCard()}
              {renderClientList()}
              {renderAllRides()}
            </>
          ) : (
            renderClientDetail()
          )}

          <RideDetailSheet
            ride={detailRide}
            open={detailSheetOpen}
            onOpenChange={setDetailSheetOpen}
            onEditRide={handleOpenEditFromDetail}
            clients={clients}
            invoiceStatus={detailRide ? rideInvoiceStatus[detailRide.id] : null}
          />

          <CreateRouteSheet
            open={editSheetOpen}
            onOpenChange={setEditSheetOpen}
            onSubmit={() => {}}
            isPending={updateMutation.isPending}
            editingRide={selectedRide}
            onUpdateRide={handleSubmitRide}
            onDeleteRide={handleDeleteRide}
            isDeleting={deleteMutation.isPending}
          />
        </>
      )}

      {activeTab === "invoices" && (
        <>
          <InvoiceDetailModal
            open={!!selectedInvoiceId && !!selectedInvoiceData}
            onClose={() => setSelectedInvoiceId(null)}
            invoice={selectedInvoiceData || null}
            client={invoiceClient}
            branding={branding}
            rideHistory={history}
            onRecordPayment={(amount) => {
              if (selectedInvoiceData) {
                recordPaymentMutation.mutate({ id: selectedInvoiceData.id, amount });
              }
            }}
            onUpdateStatus={(status) => {
              if (selectedInvoiceData) {
                updateInvoiceStatusMutation.mutate({ id: selectedInvoiceData.id, status });
              }
            }}
            onSendInvoice={(toEmail, ccEmail, subject, message, paymentInfo) => {
              if (selectedInvoiceData) {
                sendInvoiceMutation.mutate({ id: selectedInvoiceData.id, toEmail, ccEmail, subject, message, paymentInfo });
              }
            }}
            isSendingInvoice={sendInvoiceMutation.isPending}
            onDeleteInvoice={() => {
              if (selectedInvoiceData) {
                deleteInvoiceMutation.mutate(selectedInvoiceData.id);
              }
            }}
            onRegenerateInvoice={() => {
              if (selectedInvoiceData) {
                regenerateInvoiceMutation.mutate(selectedInvoiceData.id);
              }
            }}
            onRemoveItem={(itemId) => {
              if (selectedInvoiceData) {
                removeInvoiceItemMutation.mutate({ invoiceId: selectedInvoiceData.id, itemId });
              }
            }}
            isRecordingPayment={recordPaymentMutation.isPending}
            isUpdatingStatus={updateInvoiceStatusMutation.isPending}
            isDeletingInvoice={deleteInvoiceMutation.isPending}
            isRegenerating={regenerateInvoiceMutation.isPending}
            isRemovingItem={removeInvoiceItemMutation.isPending}
          />
          <>
              {invoicesLoading ? (
                <div className="space-y-3 py-4">
                  <Skeleton className="h-20 w-full rounded-lg" />
                  <Skeleton className="h-20 w-full rounded-lg" />
                </div>
              ) : invoicesList.length === 0 ? (
                <div className="py-4">
                  <Card className="p-8 text-center">
                    <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                    <p className="text-muted-foreground">No invoices yet</p>
                    <p className="text-sm text-muted-foreground/70">Create invoices from the History tab by selecting trips</p>
                  </Card>
                </div>
              ) : (
                <div className="py-2">
                  {(() => {
                    const grouped = new Map<string, Invoice[]>();
                    invoicesList.forEach(inv => {
                      const key = inv.clientId || inv.clientName;
                      if (!grouped.has(key)) grouped.set(key, []);
                      grouped.get(key)!.push(inv);
                    });

                    if (selectedInvoiceClientKey) {
                      const clientInvoices = grouped.get(selectedInvoiceClientKey) || [];
                      const filteredClientInvoices = invoiceSearch
                        ? clientInvoices.filter(i => 
                            i.invoiceNumber.toLowerCase().includes(invoiceSearch.toLowerCase()) ||
                            i.status.toLowerCase().includes(invoiceSearch.toLowerCase()) ||
                            `$${i.totalAmount.toFixed(2)}`.includes(invoiceSearch)
                          )
                        : clientInvoices;
                      return (
                        <div className="space-y-3">
                          <ActionInput
                            icon={<Search className="h-4 w-4" />}
                            placeholder="Search invoices..."
                            value={invoiceSearch}
                            onChange={(e) => setInvoiceSearch(e.target.value)}
                            data-testid="input-invoice-search"
                          />
                          {filteredClientInvoices
                        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                        .map(invoice => (
                          <Card
                            key={invoice.id}
                            className="p-3 cursor-pointer hover-elevate"
                            onClick={() => setSelectedInvoiceId(invoice.id)}
                            data-testid={`invoice-card-${invoice.id}`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="font-medium text-sm">{invoice.invoiceNumber}</span>
                                  <Badge 
                                    variant={invoice.status === "paid" ? "default" : "secondary"}
                                    className={
                                      invoice.status === "paid" ? "bg-green-600 text-white" :
                                      invoice.status === "sent" ? "bg-blue-600 text-white" : ""
                                    }
                                  >
                                    {invoice.status === "draft" ? "Draft" :
                                     invoice.status === "sent" ? "Sent" : "Paid"}
                                  </Badge>
                                </div>
                                <p className="text-xs text-muted-foreground mt-1">
                                  {format(new Date(invoice.createdAt), "MMM d, yyyy")}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold">${invoice.totalAmount.toFixed(2)}</span>
                                <ChevronRight className="h-4 w-4 text-muted-foreground" />
                              </div>
                            </div>
                            {invoice.status === "sent" && invoice.amountPaid > 0 && invoice.amountPaid < invoice.totalAmount && (
                              <div className="mt-2 pt-2 border-t">
                                <div className="flex justify-between text-xs">
                                  <span className="text-muted-foreground">Paid: ${invoice.amountPaid.toFixed(2)}</span>
                                  <span className="text-orange-500">Due: ${(invoice.totalAmount - invoice.amountPaid).toFixed(2)}</span>
                                </div>
                                <div className="mt-1 h-1.5 bg-muted rounded-full overflow-hidden">
                                  <div 
                                    className="h-full bg-green-600 rounded-full transition-all"
                                    style={{ width: `${Math.min(100, (invoice.amountPaid / invoice.totalAmount) * 100)}%` }}
                                  />
                                </div>
                              </div>
                            )}
                          </Card>
                        ))}
                        </div>
                      );
                    }

                    const allEntries = Array.from(grouped.entries());
                    const filteredEntries = invoiceClientSearch
                      ? allEntries.filter(([, invs]) => invs[0].clientName.toLowerCase().includes(invoiceClientSearch.toLowerCase()))
                      : allEntries;

                    return (
                      <>
                        <div className="mb-3">
                          <ActionInput
                            icon={<Search className="h-4 w-4" />}
                            placeholder="Search clients..."
                            value={invoiceClientSearch}
                            onChange={(e) => setInvoiceClientSearch(e.target.value)}
                            data-testid="input-invoice-client-search"
                          />
                        </div>
                        <div className="space-y-2">
                        {filteredEntries.map(([key, clientInvoices]) => {
                      const first = clientInvoices[0];
                      const totalUnpaid = clientInvoices
                        .filter(i => i.status !== "paid")
                        .reduce((sum, i) => sum + (i.totalAmount - i.amountPaid), 0);

                      return (
                        <Card
                          key={key}
                          className="p-4 cursor-pointer hover-elevate rounded-[20px]"
                          onClick={() => setSelectedInvoiceClientKey(key)}
                          data-testid={`invoice-client-${key}`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div 
                                className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold"
                                style={{ backgroundColor: first.clientColor }}
                              >
                                {first.clientName.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <p className="font-medium">{first.clientName}</p>
                                <p className={`text-sm ${totalUnpaid > 0 ? "text-orange-500" : "text-green-600"}`}>
                                  {clientInvoices.length} {clientInvoices.length === 1 ? "invoice" : "invoices"} · {totalUnpaid > 0 ? `$${totalUnpaid.toFixed(2)} outstanding` : "All paid"}
                                </p>
                              </div>
                            </div>
                            <ChevronRight className="h-5 w-5 text-muted-foreground" />
                          </div>
                        </Card>
                      );
                    })}
                        </div>
                      </>
                    );
                  })()}
                </div>
              )}
            </>
        </>
      )}

      </div>
    </div>
  );
}
