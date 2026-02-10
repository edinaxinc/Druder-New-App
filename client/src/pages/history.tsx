import { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { RideHistory, Client, InsertRideHistory, InvoiceBranding, Invoice, InvoiceItem, type InvoiceStatus } from "@shared/schema";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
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
  ArrowLeft, History, Clock, DollarSign, Calendar, FileText, Repeat, 
  AlertCircle, Copy, Printer, Search, X, Filter, Pencil, User, 
  ChevronRight, ChevronLeft, Users, Check, Send, CreditCard, RefreshCw, Trash2,
  MapPin, ChevronDown, Mail, Eye
} from "lucide-react";
import { 
  format, startOfWeek, endOfWeek, getWeek, getYear, 
  startOfMonth, endOfMonth, startOfDay, endOfDay,
  subMonths, addMonths, isSameDay, isSameMonth, isWithinInterval
} from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { CreateRouteSheet } from "@/components/create-route-sheet";
import { InsertRoute } from "@shared/schema";
import { generateInvoicePDF } from "@/lib/generateInvoicePDF";
import { ActionButton } from "@/components/action-button";
import { ActionInput } from "@/components/action-input";
import { ConfirmSheet } from "@/components/confirm-sheet";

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
  const [paymentAmount, setPaymentAmount] = useState("");
  const [showPaymentInput, setShowPaymentInput] = useState(false);
  const [invoiceView, setInvoiceView] = useState<"detail" | "preview">("detail");
  const [sendToEmail, setSendToEmail] = useState("");
  const [sendCcEmail, setSendCcEmail] = useState("");
  const [showDeleteInvoiceConfirm, setShowDeleteInvoiceConfirm] = useState(false);

  useEffect(() => {
    setInvoiceView("detail");
  }, [selectedInvoiceId]);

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

  const handleEditRide = (ride: RideHistory) => {
    if (invoiceSelectionMode) {
      toggleRideSelection(ride.id);
    } else {
      setSelectedRide(ride);
      setEditSheetOpen(true);
    }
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

  const recordPaymentMutation = useMutation({
    mutationFn: ({ id, amount }: { id: string; amount: number }) =>
      apiRequest("POST", `/api/invoices/${id}/payment`, { amount }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/ride-history/invoice-status"] });
      if (selectedInvoiceId) {
        queryClient.invalidateQueries({ queryKey: ["/api/invoices", selectedInvoiceId] });
      }
      setShowPaymentInput(false);
      setPaymentAmount("");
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

  const invoiceBalanceDue = useMemo(() => {
    if (!selectedInvoiceData) return 0;
    return selectedInvoiceData.totalAmount - selectedInvoiceData.amountPaid;
  }, [selectedInvoiceData?.totalAmount, selectedInvoiceData?.amountPaid]);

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
          <SelectTrigger className="w-[140px]" data-testid="select-period-type">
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
              <Button variant="outline" size="sm" className="flex-1" data-testid="button-custom-from">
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
              <Button variant="outline" size="sm" className="flex-1" data-testid="button-custom-to">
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
    <Card className="p-4 mb-4">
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
        <Card className="p-6 text-center">
          <Users className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
          <p className="text-muted-foreground">No client data for this period</p>
        </Card>
      ) : (
        <div className="space-y-2">
          {clientSummaries.map((summary) => (
            <Card 
              key={summary.clientId}
              className="p-4 cursor-pointer hover-elevate"
              style={{ borderLeftWidth: 4, borderLeftColor: summary.clientColor }}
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

  const renderRideItem = (ride: RideHistory) => (
    <div 
      key={ride.id}
      className={`flex items-center gap-3 p-3 bg-muted/30 rounded-lg cursor-pointer hover-elevate ${
        invoiceSelectionMode && selectedRidesForInvoice.has(ride.id) ? 'ring-2 ring-primary' : ''
      }`}
      style={{ borderLeftWidth: 3, borderLeftColor: getClientColors(ride.clientIds)[0] || "#6B7280" }}
      onClick={() => handleEditRide(ride)}
      data-testid={`ride-item-${ride.id}`}
    >
      {invoiceSelectionMode && (
        <Checkbox 
          checked={selectedRidesForInvoice.has(ride.id)}
          onCheckedChange={() => toggleRideSelection(ride.id)}
          onClick={(e) => e.stopPropagation()}
          data-testid={`checkbox-ride-${ride.id}`}
        />
      )}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-medium truncate">
            {ride.clientNames?.filter((n): n is string => !!n).join(", ") || "Unknown"}
          </span>
          {ride.isRecurring && (
            <Badge variant="default" className="text-xs">
              Recurring
            </Badge>
          )}
          {rideInvoiceStatus[ride.id]?.status === "paid" && (
            <Badge variant="default" className="text-xs bg-green-600 text-white no-default-hover-elevate no-default-active-elevate">
              Paid
            </Badge>
          )}
          {rideInvoiceStatus[ride.id]?.status === "sent" && (
            <Badge variant="default" className="text-xs bg-blue-600 text-white no-default-hover-elevate no-default-active-elevate">
              Invoiced
            </Badge>
          )}
          {rideInvoiceStatus[ride.id]?.status === "draft" && (
            <Badge variant="secondary" className="text-xs no-default-hover-elevate no-default-active-elevate">
              Draft
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
          <Clock className="h-3 w-3" />
          <span>{format(new Date(ride.completedAt), "MMM d, h:mm a")}</span>
          {ride.duration && <span>({ride.duration} min)</span>}
        </div>
      </div>
      <div className="flex items-center gap-2">
        {ride.price !== null && (
          <span className={`font-medium ${ride.isRecurring && ride.duration ? 'text-orange-500' : 'text-primary'}`}>
            {ride.isRecurring && ride.duration ? '+' : ''}${ride.price.toFixed(2)}
          </span>
        )}
        {!invoiceSelectionMode && <Pencil className="h-4 w-4 text-muted-foreground" />}
      </div>
    </div>
  );

  const renderClientDetail = () => {
    const clientRides = filteredHistory;
    const client = clients.find(c => c.id === selectedClientId);
    const clientWeeklyData = getWeeklySummaries(clientRides);
    const clientTotal = clientWeeklyData.reduce((sum, week) => sum + week.grandTotal, 0);

    return (
      <>
        <Card className="p-4 mb-4">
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
                <SelectTrigger className="w-[130px]" data-testid="select-period-type-client">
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
                    <Button variant="outline" size="sm" className="flex-1" data-testid="button-custom-from-client">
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
                    <Button variant="outline" size="sm" className="flex-1" data-testid="button-custom-to-client">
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
              <AccordionItem value={week.weekKey} className="border rounded-lg bg-card">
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
          {(viewMode === "client-detail" || selectedInvoiceId || selectedInvoiceClientKey) && (
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-10 w-10 -ml-2" 
              onClick={() => {
                if (selectedInvoiceId) {
                  setSelectedInvoiceId(null);
                  setShowPaymentInput(false);
                  setPaymentAmount("");
                } else if (selectedInvoiceClientKey) {
                  setSelectedInvoiceClientKey(null);
                } else {
                  handleBackToOverview();
                }
              }}
              data-testid="button-back-to-overview"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
          )}
          <h1 className="text-2xl font-bold" data-testid="text-history-title">
            {viewMode === "client-detail" ? "Client Details" : selectedInvoiceId ? "Invoice Details" : selectedInvoiceClientKey ? (invoicesList.find(i => (i.clientId || i.clientName) === selectedInvoiceClientKey)?.clientName || "Invoices") : "Trip History"}
          </h1>
        </div>
        {viewMode !== "client-detail" && !selectedInvoiceId && !selectedInvoiceClientKey && (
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
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search client, address, driver..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-9"
                        data-testid="input-search"
                      />
                    </div>
                    {searchQuery && (
                      <Button variant="ghost" size="icon" className="h-11 w-11" onClick={() => setSearchQuery("")} data-testid="button-clear-search">
                        <X className="h-5 w-5" />
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {history.length === 0 ? (
            <Card className="p-8 text-center">
              <History className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
              <p className="text-muted-foreground">No trip history yet</p>
              <p className="text-sm text-muted-foreground/70">Completed trips will appear here</p>
            </Card>
          ) : filteredHistory.length === 0 ? (
            <Card className="p-8 text-center">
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
          {selectedInvoiceId && selectedInvoiceData ? (
            invoiceView === "preview" ? (
              <div className="space-y-4 pb-28">
                <button
                  className="flex items-center gap-2 text-sm text-muted-foreground"
                  onClick={() => setInvoiceView("detail")}
                  data-testid="button-back-to-invoice"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to Invoice
                </button>

                <Card className="p-4 rounded-[20px] space-y-3">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">To</label>
                    <ActionInput
                      value={sendToEmail}
                      onChange={(e) => setSendToEmail(e.target.value)}
                      placeholder="Recipient email"
                      icon={<Mail className="h-4 w-4" />}
                      data-testid="input-send-to-email"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">CC</label>
                    <ActionInput
                      value={sendCcEmail}
                      onChange={(e) => setSendCcEmail(e.target.value)}
                      placeholder="CC email (optional)"
                      icon={<Mail className="h-4 w-4" />}
                      data-testid="input-send-cc-email"
                    />
                  </div>
                </Card>

                <Card className="p-6 rounded-[20px] space-y-5">
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div className="space-y-1">
                      {branding?.companyLogoUrl && (
                        <img src={branding.companyLogoUrl} alt="Logo" className="h-10 mb-2 object-contain" />
                      )}
                      <p className="font-bold text-lg">{branding?.companyName || "Your Company"}</p>
                      {branding?.companyAddress && <p className="text-xs text-muted-foreground whitespace-pre-line">{branding.companyAddress}</p>}
                      {branding?.contactEmail && <p className="text-xs text-muted-foreground">{branding.contactEmail}</p>}
                      {branding?.phoneNumber && <p className="text-xs text-muted-foreground">{branding.phoneNumber}</p>}
                    </div>
                    <div className="text-right space-y-1">
                      <p className="font-bold text-lg">INVOICE</p>
                      <p className="text-sm text-muted-foreground">{selectedInvoiceData.invoiceNumber}</p>
                      <p className="text-xs text-muted-foreground">{format(new Date(selectedInvoiceData.createdAt), "MMM d, yyyy")}</p>
                    </div>
                  </div>

                  <div className="border-t pt-4">
                    <p className="text-xs font-medium text-muted-foreground mb-1">Bill To</p>
                    <p className="font-semibold">{selectedInvoiceData.clientName}</p>
                    {invoiceClient?.phone && <p className="text-xs text-muted-foreground">{invoiceClient.phone}</p>}
                    {invoiceClient?.email && <p className="text-xs text-muted-foreground">{invoiceClient.email}</p>}
                  </div>

                  <div className="border rounded-md overflow-hidden">
                    <div className="grid grid-cols-[1fr_auto_auto] gap-2 bg-muted/50 px-3 py-2 text-xs font-medium text-muted-foreground">
                      <span>Description</span>
                      <span>Date</span>
                      <span className="text-right">Amount</span>
                    </div>
                    {selectedInvoiceData.items?.map((item) => (
                      <div
                        key={item.id}
                        className="grid grid-cols-[1fr_auto_auto] gap-2 px-3 py-2 border-t text-sm"
                        data-testid={`preview-item-${item.id}`}
                      >
                        <span className="truncate">{item.description}</span>
                        <span className="text-muted-foreground text-xs whitespace-nowrap">
                          {item.completedAt ? format(new Date(item.completedAt), "MM/dd/yy") : "-"}
                        </span>
                        <span className="text-right font-medium">${item.amount.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1 pt-2 text-sm">
                    <div className="flex justify-between gap-2">
                      <span className="text-muted-foreground">Subtotal</span>
                      <span className="font-medium">${selectedInvoiceData.totalAmount.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-muted-foreground">Amount Paid</span>
                      <span className="font-medium text-green-600">${selectedInvoiceData.amountPaid.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between gap-2 pt-1 border-t font-bold text-base">
                      <span>Balance Due</span>
                      <span className={invoiceBalanceDue > 0 ? "text-orange-500" : ""}>${invoiceBalanceDue.toFixed(2)}</span>
                    </div>
                  </div>
                </Card>

                <div className="sticky bottom-0 z-50 bg-background border-t p-4 -mx-4">
                  <ActionButton
                    variant="dark"
                    onClick={() => {
                      updateInvoiceStatusMutation.mutate(
                        { id: selectedInvoiceData.id, status: "sent" },
                        { onSuccess: () => setInvoiceView("detail") }
                      );
                    }}
                    loading={updateInvoiceStatusMutation.isPending}
                    data-testid="button-send-invoice"
                  >
                    <Send className="h-4 w-4 mr-2" />
                    Send Invoice
                  </ActionButton>
                </div>
              </div>
            ) : (
              <div className="space-y-4 pb-48">
                <Card className="p-5 rounded-[20px]">
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div className="space-y-1">
                      {branding?.companyLogoUrl && (
                        <img src={branding.companyLogoUrl} alt="Logo" className="h-8 mb-2 object-contain" />
                      )}
                      <p className="font-bold">{branding?.companyName || "Your Company"}</p>
                      {branding?.companyAddress && <p className="text-xs text-muted-foreground whitespace-pre-line">{branding.companyAddress}</p>}
                      {branding?.contactEmail && <p className="text-xs text-muted-foreground">{branding.contactEmail}</p>}
                      {branding?.phoneNumber && <p className="text-xs text-muted-foreground">{branding.phoneNumber}</p>}
                    </div>
                    <div className="text-right space-y-1">
                      <p className="text-sm font-medium text-muted-foreground">{selectedInvoiceData.invoiceNumber}</p>
                      <Badge
                        variant={selectedInvoiceData.status === "paid" ? "default" : "secondary"}
                        className={
                          selectedInvoiceData.status === "paid" ? "bg-green-600 text-white" :
                          selectedInvoiceData.status === "sent" ? "bg-blue-600 text-white" : ""
                        }
                        data-testid="badge-invoice-status"
                      >
                        {selectedInvoiceData.status === "draft" ? "Draft" :
                         selectedInvoiceData.status === "sent" ? "Sent" : "Paid"}
                      </Badge>
                      <p className="text-xs text-muted-foreground">{format(new Date(selectedInvoiceData.createdAt), "MMM d, yyyy")}</p>
                    </div>
                  </div>

                  <div className="border-t mt-4 pt-4">
                    <p className="text-xs font-medium text-muted-foreground mb-2">Bill To</p>
                    <div className="flex items-center gap-3">
                      <div
                        className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0"
                        style={{ backgroundColor: selectedInvoiceData.clientColor }}
                      >
                        {selectedInvoiceData.clientName.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-sm">{selectedInvoiceData.clientName}</p>
                        {invoiceClient?.phone && (
                          <p className="text-xs text-muted-foreground">{invoiceClient.phone}</p>
                        )}
                        {invoiceClient?.email && (
                          <p className="text-xs text-muted-foreground">{invoiceClient.email}</p>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>

                <Card className="rounded-[20px] overflow-hidden">
                  <div className="grid grid-cols-[1fr_auto_auto] gap-2 px-4 py-3 bg-muted/40 text-xs font-medium text-muted-foreground border-b">
                    <span>Description</span>
                    <span>Date</span>
                    <span className="text-right">Amount</span>
                  </div>
                  {selectedInvoiceData.items?.map((item) => (
                    <div
                      key={item.id}
                      className="grid grid-cols-[1fr_auto_auto] items-center gap-2 px-4 py-3 border-b text-sm"
                      data-testid={`invoice-item-${item.id}`}
                    >
                      <span className="truncate">{item.description}</span>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {item.completedAt ? format(new Date(item.completedAt), "MM/dd/yy") : "-"}
                      </span>
                      <div className="flex items-center gap-1 justify-end">
                        <span className="font-medium">${item.amount.toFixed(2)}</span>
                        {selectedInvoiceData.status === "draft" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => removeInvoiceItemMutation.mutate({ invoiceId: selectedInvoiceData.id, itemId: item.id })}
                            disabled={removeInvoiceItemMutation.isPending}
                            data-testid={`button-remove-item-${item.id}`}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}

                  <div className="px-4 py-3 space-y-2 bg-muted/20">
                    <div className="flex justify-between gap-2 text-sm">
                      <span className="text-muted-foreground">Subtotal</span>
                      <span className="font-medium">${selectedInvoiceData.totalAmount.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between gap-2 text-sm">
                      <span className="text-muted-foreground">Amount Paid</span>
                      <span className="font-medium text-green-600">${selectedInvoiceData.amountPaid.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between gap-2 pt-2 border-t text-base font-bold">
                      <span>Balance Due</span>
                      <span className={invoiceBalanceDue > 0 ? "text-orange-500" : ""} data-testid="text-balance-due">
                        ${invoiceBalanceDue.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </Card>

                {(selectedInvoiceData.sentAt || selectedInvoiceData.paidAt) && (
                  <div className="space-y-1 px-1">
                    {selectedInvoiceData.sentAt && (
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Send className="h-3 w-3" />
                        Sent {format(new Date(selectedInvoiceData.sentAt), "MMM d, yyyy 'at' h:mm a")}
                      </p>
                    )}
                    {selectedInvoiceData.paidAt && (
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Check className="h-3 w-3" />
                        Paid {format(new Date(selectedInvoiceData.paidAt), "MMM d, yyyy 'at' h:mm a")}
                      </p>
                    )}
                  </div>
                )}

                {showPaymentInput && selectedInvoiceData.status === "sent" && (
                  <Card className="p-4 rounded-[20px] space-y-3">
                    <p className="text-sm font-medium">Record Payment</p>
                    <div className="relative">
                      <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={paymentAmount}
                        onChange={(e) => setPaymentAmount(e.target.value)}
                        className="pl-9"
                        placeholder="Amount"
                        data-testid="input-payment-amount"
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button
                        className="flex-1"
                        onClick={() => {
                          const amount = parseFloat(paymentAmount);
                          if (amount > 0) {
                            recordPaymentMutation.mutate({ id: selectedInvoiceData.id, amount });
                          }
                        }}
                        disabled={!paymentAmount || parseFloat(paymentAmount) <= 0 || recordPaymentMutation.isPending}
                        data-testid="button-confirm-payment"
                      >
                        <Check className="h-4 w-4 mr-2" />
                        Confirm
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          setShowPaymentInput(false);
                          setPaymentAmount("");
                        }}
                        data-testid="button-cancel-payment"
                      >
                        Cancel
                      </Button>
                    </div>
                  </Card>
                )}

                <div className="sticky bottom-0 z-50 bg-background border-t p-4 -mx-4 space-y-2">
                  {selectedInvoiceData.status === "draft" && (
                    <div className="flex gap-2">
                      <ActionButton
                        variant="outline"
                        fullWidth={false}
                        className="flex-1"
                        onClick={() => regenerateInvoiceMutation.mutate(selectedInvoiceData.id)}
                        loading={regenerateInvoiceMutation.isPending}
                        data-testid="button-regenerate-invoice"
                      >
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Regenerate
                      </ActionButton>
                      <ActionButton
                        variant="dark"
                        fullWidth={false}
                        className="flex-1"
                        onClick={() => {
                          setSendToEmail(invoiceClient?.email || "");
                          setSendCcEmail("");
                          setInvoiceView("preview");
                        }}
                        data-testid="button-preview-send"
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        Preview & Send
                      </ActionButton>
                    </div>
                  )}

                  {selectedInvoiceData.status === "sent" && (
                    <div className="flex gap-2">
                      <ActionButton
                        variant="dark"
                        fullWidth={false}
                        className="flex-1"
                        onClick={() => {
                          setShowPaymentInput(true);
                          setPaymentAmount((selectedInvoiceData.totalAmount - selectedInvoiceData.amountPaid).toFixed(2));
                        }}
                        data-testid="button-record-payment"
                      >
                        <CreditCard className="h-4 w-4 mr-2" />
                        Record Payment
                      </ActionButton>
                      <ActionButton
                        variant="outline"
                        fullWidth={false}
                        className="flex-1"
                        onClick={() => regenerateInvoiceMutation.mutate(selectedInvoiceData.id)}
                        loading={regenerateInvoiceMutation.isPending}
                        data-testid="button-regenerate-invoice"
                      >
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Regenerate
                      </ActionButton>
                    </div>
                  )}

                  <ActionButton
                    variant="outline"
                    className="text-destructive"
                    onClick={() => setShowDeleteInvoiceConfirm(true)}
                    data-testid="button-delete-invoice"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete Invoice
                  </ActionButton>
                </div>

                <ConfirmSheet
                  open={showDeleteInvoiceConfirm}
                  onOpenChange={setShowDeleteInvoiceConfirm}
                  title="Delete this invoice?"
                  description={`Invoice ${selectedInvoiceData.invoiceNumber} for ${selectedInvoiceData.clientName} will be permanently deleted. This action cannot be undone.`}
                  confirmLabel="Delete"
                  cancelLabel="Cancel"
                  variant="destructive"
                  loading={deleteInvoiceMutation.isPending}
                  onConfirm={() => deleteInvoiceMutation.mutate(selectedInvoiceData.id)}
                />
              </div>
            )
          ) : (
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
                <div className="space-y-2 py-2">
                  {(() => {
                    const grouped = new Map<string, Invoice[]>();
                    invoicesList.forEach(inv => {
                      const key = inv.clientId || inv.clientName;
                      if (!grouped.has(key)) grouped.set(key, []);
                      grouped.get(key)!.push(inv);
                    });

                    if (selectedInvoiceClientKey) {
                      const clientInvoices = grouped.get(selectedInvoiceClientKey) || [];
                      return clientInvoices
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
                        ));
                    }

                    return Array.from(grouped.entries()).map(([key, clientInvoices]) => {
                      const first = clientInvoices[0];
                      const totalUnpaid = clientInvoices
                        .filter(i => i.status !== "paid")
                        .reduce((sum, i) => sum + (i.totalAmount - i.amountPaid), 0);

                      return (
                        <div
                          key={key}
                          className="flex items-center gap-3 p-3 rounded-md cursor-pointer hover-elevate"
                          onClick={() => setSelectedInvoiceClientKey(key)}
                          data-testid={`invoice-client-${key}`}
                        >
                          <div 
                            className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0"
                            style={{ backgroundColor: first.clientColor }}
                          >
                            {first.clientName.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-sm">{first.clientName}</p>
                            {totalUnpaid > 0 && (
                              <p className="text-xs text-orange-500">${totalUnpaid.toFixed(2)} outstanding</p>
                            )}
                          </div>
                          <Badge variant="secondary">{clientInvoices.length}</Badge>
                          <ChevronRight className="h-4 w-4 text-muted-foreground" />
                        </div>
                      );
                    });
                  })()}
                </div>
              )}
            </>
          )}
        </>
      )}

      </div>
    </div>
  );
}
