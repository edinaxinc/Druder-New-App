import { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { RideHistory, Client, Driver, Invoice, InvoiceItem, InvoiceBranding, InsertRideHistory, type InvoiceStatus } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmSheet } from "@/components/confirm-sheet";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  ArrowLeft, TrendingUp, FileText, ChevronRight, Check,
  MapPin, Flag, AlertTriangle, Wallet, Search, X,
  Calendar, Users, Clock, Repeat, RotateCcw, Printer, SlidersHorizontal, WifiOff
} from "lucide-react";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
} from "@/components/ui/drawer";
import { format, startOfWeek, endOfWeek, getWeek, getYear, startOfMonth, endOfMonth, startOfDay, endOfDay, isWithinInterval } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { shortenAddress } from "@/lib/utils";
import { InvoiceDetailModal } from "@/components/invoice-detail-modal";
import { RideDetailSheet } from "@/components/ride-detail-sheet";
import { CreateRouteSheet } from "@/components/create-route-sheet";
import carImage from "@assets/ChatGPT_Image_Feb_4,_2026,_10_43_00_PM_1770588622403.png";
import { usePendingActions } from "@/hooks/use-pending-actions";

type FinanceTab = "trips" | "earnings" | "payables" | "invoices";
type EarningsView = "overview" | "client-detail";
type PayablesView = "overview" | "driver-detail";
type InvoicesView = "list" | "by-client";
type EarningsPeriod = "this-week" | "this-month" | "custom" | "all";
type TripsPeriod = "today" | "this-week" | "this-month" | "custom" | "all";
type TripsBreakdown = "daily" | "weekly" | "monthly";
type InvoiceStatusFilter = "all" | "draft" | "sent" | "paid";
type EarningsStatusFilter = "all" | "paid" | "unpaid" | "no-invoice";

interface WeeklySummary {
  weekKey: string;
  weekLabel: string;
  startDate: Date;
  endDate: Date;
  rides: RideHistory[];
  total: number;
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

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return parts.length >= 2
    ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    : name.slice(0, 2).toUpperCase();
}

export default function FinancePage() {
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<FinanceTab>("trips");
  const [earningsView, setEarningsView] = useState<EarningsView>("overview");
  const [payablesView, setPayablesView] = useState<PayablesView>("overview");
  const [invoicesView, setInvoicesView] = useState<InvoicesView>("list");
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [selectedDriverId, setSelectedDriverId] = useState<string | null>(null);

  const [earningsPeriod, setEarningsPeriod] = useState<EarningsPeriod>("this-month");
  const [earningsSearch, setEarningsSearch] = useState("");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [earningsStatusFilter, setEarningsStatusFilter] = useState<EarningsStatusFilter>("all");

  const [tripsPeriod, setTripsPeriod] = useState<TripsPeriod>("this-month");
  const [tripsBreakdown, setTripsBreakdown] = useState<TripsBreakdown>("weekly");
  const [tripsSearch, setTripsSearch] = useState("");
  const [tripsCustomFrom, setTripsCustomFrom] = useState("");
  const [tripsCustomTo, setTripsCustomTo] = useState("");
  const [tripsFilterOpen, setTripsFilterOpen] = useState(false);
  const [earningsFilterOpen, setEarningsFilterOpen] = useState(false);

  const [payablesSearch, setPayablesSearch] = useState("");

  const [invoiceSearch, setInvoiceSearch] = useState("");
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState<InvoiceStatusFilter>("all");
  const [invoiceClientFilter, setInvoiceClientFilter] = useState<string>("all");
  const [invoiceByClientSelected, setInvoiceByClientSelected] = useState<string | null>(null);
  const [invoicesFilterOpen, setInvoicesFilterOpen] = useState(false);

  const [confirmMarkAllOpen, setConfirmMarkAllOpen] = useState(false);
  const [confirmToggleRideId, setConfirmToggleRideId] = useState<string | null>(null);

  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);

  const [detailSheetOpen, setDetailSheetOpen] = useState(false);
  const [detailRide, setDetailRide] = useState<RideHistory | null>(null);
  const [editSheetOpen, setEditSheetOpen] = useState(false);
  const [selectedRide, setSelectedRide] = useState<RideHistory | null>(null);

  const [invoiceSelectionMode, setInvoiceSelectionMode] = useState(false);
  const [selectedRidesForInvoice, setSelectedRidesForInvoice] = useState<Set<string>>(new Set());

  useEffect(() => { window.scrollTo(0, 0); }, [activeTab, earningsView, payablesView, invoiceByClientSelected]);

  const { hasPendingForRideHistoryId, hasSyncFailedForRideHistoryId } = usePendingActions();

  const { data: history = [], isLoading } = useQuery<RideHistory[]>({
    queryKey: ["/api/ride-history"],
    refetchInterval: 30000,
  });

  const { data: clients = [] } = useQuery<Client[]>({ queryKey: ["/api/clients"] });
  const { data: drivers = [] } = useQuery<Driver[]>({ queryKey: ["/api/drivers"] });
  const { data: branding } = useQuery<InvoiceBranding>({ queryKey: ["/api/invoice-branding"] });
  const { data: invoicesList = [], isLoading: invoicesLoading } = useQuery<Invoice[]>({
    queryKey: ["/api/invoices"],
    refetchInterval: 30000,
  });

  const rideIds = useMemo(() => history.map(r => r.id), [history]);

  const { data: rideInvoiceStatus = {} } = useQuery<Record<string, { invoiceId: string; invoiceNumber: string; status: string }>>({
    queryKey: ["/api/ride-history/invoice-status", rideIds],
    queryFn: async () => {
      if (rideIds.length === 0) return {};
      const res = await apiRequest("POST", "/api/ride-history/invoice-status", { rideHistoryIds: rideIds });
      return res.json();
    },
    enabled: rideIds.length > 0,
  });

  const { data: selectedInvoiceData } = useQuery<{ items: InvoiceItem[] } & Invoice>({
    queryKey: ["/api/invoices", selectedInvoiceId],
    enabled: !!selectedInvoiceId,
  });

  const toggleDriverPaidMutation = useMutation({
    mutationFn: async ({ id, paid }: { id: string; paid: boolean }) => {
      const res = await apiRequest("PATCH", `/api/ride-history/${id}/driver-paid`, { paid });
      return res.json() as Promise<{ queued?: boolean }>;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/ride-history"] });
      if (data?.queued) {
        toast({ title: "Saved offline", description: "Driver pay status will update when you reconnect." });
      } else {
        toast({ title: "Driver pay status updated", variant: "success" });
      }
    },
    onError: () => {
      toast({ title: "Failed to update driver pay status", variant: "destructive" });
    },
  });

  const markAllPaidMutation = useMutation({
    mutationFn: async (rideIds: string[]) => {
      await Promise.all(rideIds.map(id => apiRequest("PATCH", `/api/ride-history/${id}/driver-paid`, { paid: true })));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ride-history"] });
      toast({ title: "All rides marked as paid", variant: "success" });
      setConfirmMarkAllOpen(false);
    },
    onError: () => {
      toast({ title: "Failed to mark rides as paid", variant: "destructive" });
    },
  });

  const createInvoiceMutation = useMutation({
    mutationFn: async (data: { clientId: string | null; clientName: string; clientColor: string; rideHistoryIds: string[] }) => {
      const res = await apiRequest("POST", "/api/invoices", data);
      return res.json() as Promise<{ queued?: boolean }>;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/ride-history/invoice-status"] });
      if (data?.queued) {
        toast({ title: "Saved offline", description: "Invoice will be created when you reconnect." });
      } else {
        toast({ title: "Invoice created", variant: "success" });
      }
    },
    onError: () => {
      toast({ title: "Failed to create invoice", variant: "destructive" });
    },
  });

  const updateRideMutation = useMutation({
    mutationFn: ({ id, ride }: { id: string; ride: InsertRideHistory }) =>
      apiRequest("PUT", `/api/ride-history/${id}`, ride),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ride-history"] });
      setEditSheetOpen(false);
      setSelectedRide(null);
      toast({ title: "Ride updated", variant: "success" });
    },
    onError: () => { toast({ title: "Failed to update ride", variant: "destructive" }); },
  });

  const deleteRideMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/ride-history/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ride-history"] });
      setEditSheetOpen(false);
      setSelectedRide(null);
      toast({ title: "Ride deleted", variant: "success" });
    },
    onError: () => { toast({ title: "Failed to delete ride", variant: "destructive" }); },
  });

  const sendInvoiceMutation = useMutation({
    mutationFn: async ({ id, toEmail, ccEmail, subject, message, paymentInfo }: { id: string; toEmail: string; ccEmail?: string; subject?: string; message?: string; paymentInfo?: string }) => {
      const res = await apiRequest("POST", `/api/invoices/${id}/send`, { toEmail, ccEmail, subject, message, paymentInfo });
      return res.json() as Promise<{ success?: boolean; warning?: string }>;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/ride-history/invoice-status"] });
      if (selectedInvoiceId) queryClient.invalidateQueries({ queryKey: ["/api/invoices", selectedInvoiceId] });
      if (data?.warning || data?.success === false) {
        toast({ title: "Email delivery failed", description: data.warning || "Email delivery failed", variant: "destructive" });
      } else {
        toast({ title: "Invoice sent successfully", variant: "success" });
      }
    },
    onError: (error: Error) => {
      toast({ title: error?.message || "Failed to send invoice", variant: "destructive" });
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
      if (selectedInvoiceId) queryClient.invalidateQueries({ queryKey: ["/api/invoices", selectedInvoiceId] });
      toast({ title: "Payment recorded", variant: "success" });
    },
    onError: () => { toast({ title: "Failed to record payment", variant: "destructive" }); },
  });

  const deleteInvoiceMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/invoices/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/ride-history/invoice-status"] });
      setSelectedInvoiceId(null);
      toast({ title: "Invoice deleted", variant: "success" });
    },
    onError: () => { toast({ title: "Failed to delete invoice", variant: "destructive" }); },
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
    onError: () => { toast({ title: "Failed to remove item", variant: "destructive" }); },
  });

  const regenerateInvoiceMutation = useMutation({
    mutationFn: (id: string) => apiRequest("POST", `/api/invoices/${id}/regenerate`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/ride-history/invoice-status"] });
      if (selectedInvoiceId) queryClient.invalidateQueries({ queryKey: ["/api/invoices", selectedInvoiceId] });
      toast({ title: "Invoice regenerated", variant: "success" });
    },
    onError: () => { toast({ title: "Failed to regenerate invoice", variant: "destructive" }); },
  });

  const isWithinPeriod = (dateStr: string | Date) => {
    const d = new Date(dateStr);
    const now = new Date();
    if (earningsPeriod === "all") return true;
    if (earningsPeriod === "this-week") {
      return isWithinInterval(d, { start: startOfWeek(now, { weekStartsOn: 0 }), end: endOfWeek(now, { weekStartsOn: 0 }) });
    }
    if (earningsPeriod === "this-month") {
      return isWithinInterval(d, { start: startOfMonth(now), end: endOfMonth(now) });
    }
    if (earningsPeriod === "custom") {
      const from = customFrom ? new Date(customFrom + "T00:00:00") : null;
      const to = customTo ? new Date(customTo + "T23:59:59") : null;
      if (from && d < from) return false;
      if (to && d > to) return false;
      return true;
    }
    return true;
  };

  const earningsRides = useMemo(() => {
    let filtered = history.filter(r => isWithinPeriod(r.completedAt));
    if (earningsSearch) {
      const q = earningsSearch.toLowerCase();
      filtered = filtered.filter(r =>
        (r.clientNames?.filter((n): n is string => !!n).join(" ").toLowerCase() || "").includes(q) ||
        r.fromAddress.toLowerCase().includes(q) ||
        r.toAddress.toLowerCase().includes(q)
      );
    }
    if (earningsStatusFilter === "paid") {
      filtered = filtered.filter(r => {
        const inv = rideInvoiceStatus[r.id];
        return inv && inv.status === "paid";
      });
    }
    if (earningsStatusFilter === "unpaid") {
      filtered = filtered.filter(r => {
        const inv = rideInvoiceStatus[r.id];
        return inv && inv.status !== "paid";
      });
    }
    if (earningsStatusFilter === "no-invoice") {
      filtered = filtered.filter(r => !rideInvoiceStatus[r.id]);
    }
    return filtered;
  }, [history, earningsPeriod, customFrom, customTo, earningsSearch, earningsStatusFilter, rideInvoiceStatus]);

  const clientSummaries = useMemo(() => {
    const map = new Map<string, { clientId: string | null; name: string; color: string; phone: string; total: number; outstanding: number; count: number }>();
    earningsRides.forEach(r => {
      const clientNames = r.clientNames?.filter((n): n is string => !!n) || [];
      const clientIds = r.clientIds || [];
      const name = clientNames[0] || "Unknown";
      const clientId = clientIds[0] || null;
      const client = clientId ? clients.find(c => c.id === clientId) : null;
      const color = client?.color || "#6B7280";
      const phone = client?.phone || "";
      const key = clientId || name;
      const ex = map.get(key) || { clientId, name, color, phone, total: 0, outstanding: 0, count: 0 };
      ex.total += r.price || 0;
      const inv = rideInvoiceStatus[r.id];
      if (!inv || inv.status !== "paid") ex.outstanding += r.price || 0;
      ex.count++;
      map.set(key, ex);
    });
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [earningsRides, clients, rideInvoiceStatus]);

  const totalEarned = useMemo(() => earningsRides.reduce((s, r) => s + (r.price || 0), 0), [earningsRides]);
  const totalOutstanding = useMemo(() => {
    return earningsRides.filter(r => {
      const inv = rideInvoiceStatus[r.id];
      return !inv || inv.status !== "paid";
    }).reduce((s, r) => s + (r.price || 0), 0);
  }, [earningsRides, rideInvoiceStatus]);

  const getWeeklySummaries = (rides: RideHistory[]): WeeklySummary[] => {
    const weekMap = new Map<string, WeeklySummary>();
    rides.forEach(ride => {
      const completedDate = new Date(ride.completedAt);
      const wStart = startOfWeek(completedDate, { weekStartsOn: 0 });
      const wEnd = endOfWeek(completedDate, { weekStartsOn: 0 });
      const weekNum = getWeek(completedDate, { weekStartsOn: 0 });
      const year = getYear(completedDate);
      const weekKey = `${year}-W${weekNum}`;
      if (!weekMap.has(weekKey)) {
        weekMap.set(weekKey, {
          weekKey,
          weekLabel: `Week of ${format(wStart, "MMM d")} - ${format(wEnd, "MMM d, yyyy")}`,
          startDate: wStart,
          endDate: wEnd,
          rides: [],
          total: 0,
        });
      }
      weekMap.get(weekKey)!.rides.push(ride);
    });
    weekMap.forEach(s => { s.total = s.rides.reduce((sum, r) => sum + (r.price || 0), 0); });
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
      dayMap.get(dateKey)!.rides.push(ride);
    });
    dayMap.forEach(s => { s.total = s.rides.reduce((sum, r) => sum + (r.price || 0), 0); });
    return Array.from(dayMap.values()).sort((a, b) => b.date.getTime() - a.date.getTime());
  };

  const getMonthlySummaries = (rides: RideHistory[]): MonthlySummary[] => {
    const monthMap = new Map<string, MonthlySummary>();
    rides.forEach(ride => {
      const completedDate = new Date(ride.completedAt);
      const monthKey = format(completedDate, "yyyy-MM");
      if (!monthMap.has(monthKey)) {
        const mStart = startOfMonth(completedDate);
        monthMap.set(monthKey, {
          monthKey,
          monthLabel: format(completedDate, "MMMM yyyy"),
          startDate: mStart,
          endDate: endOfMonth(completedDate),
          rides: [],
          total: 0,
        });
      }
      monthMap.get(monthKey)!.rides.push(ride);
    });
    monthMap.forEach(s => { s.total = s.rides.reduce((sum, r) => sum + (r.price || 0), 0); });
    return Array.from(monthMap.values()).sort((a, b) => b.startDate.getTime() - a.startDate.getTime());
  };

  const tripsFilteredHistory = useMemo(() => {
    let filtered = history;
    const now = new Date();
    if (tripsPeriod === "today") {
      filtered = filtered.filter(r => isWithinInterval(new Date(r.completedAt), { start: startOfDay(now), end: endOfDay(now) }));
    } else if (tripsPeriod === "this-week") {
      filtered = filtered.filter(r => isWithinInterval(new Date(r.completedAt), { start: startOfWeek(now, { weekStartsOn: 0 }), end: endOfWeek(now, { weekStartsOn: 0 }) }));
    } else if (tripsPeriod === "this-month") {
      filtered = filtered.filter(r => isWithinInterval(new Date(r.completedAt), { start: startOfMonth(now), end: endOfMonth(now) }));
    } else if (tripsPeriod === "custom") {
      const from = tripsCustomFrom ? new Date(tripsCustomFrom + "T00:00:00") : null;
      const to = tripsCustomTo ? new Date(tripsCustomTo + "T23:59:59") : null;
      if (from) filtered = filtered.filter(r => new Date(r.completedAt) >= from);
      if (to) filtered = filtered.filter(r => new Date(r.completedAt) <= to);
    }
    if (tripsSearch) {
      const q = tripsSearch.toLowerCase();
      filtered = filtered.filter(r =>
        (r.clientNames?.filter((n): n is string => !!n).join(" ").toLowerCase() || "").includes(q) ||
        r.fromAddress.toLowerCase().includes(q) ||
        r.toAddress.toLowerCase().includes(q) ||
        (r.driverName && r.driverName.toLowerCase().includes(q))
      );
    }
    return filtered;
  }, [history, tripsPeriod, tripsCustomFrom, tripsCustomTo, tripsSearch]);

  const tripsTotal = useMemo(() => tripsFilteredHistory.reduce((s, r) => s + (r.price || 0), 0), [tripsFilteredHistory]);

  const getClientColors = (clientIds: string[] | null | undefined): string[] => {
    if (!clientIds || clientIds.length === 0) return ["#6B7280"];
    return clientIds
      .map(id => clients.find(c => c.id === id)?.color)
      .filter((color): color is string => !!color);
  };

  const handleRideClick = (ride: RideHistory) => {
    if (invoiceSelectionMode) {
      toggleRideSelection(ride.id);
    } else {
      setDetailRide(ride);
      setDetailSheetOpen(true);
    }
  };

  const toggleRideSelection = (rideId: string) => {
    const newSelection = new Set(selectedRidesForInvoice);
    if (newSelection.has(rideId)) newSelection.delete(rideId);
    else newSelection.add(rideId);
    setSelectedRidesForInvoice(newSelection);
  };

  const driverSummaries = useMemo(() => {
    const map = new Map<string, { driverId: string; name: string; color: string; initials: string; owed: number; paid: number; count: number; unpaidCount: number; unpaidRideIds: string[] }>();
    history.forEach(r => {
      if (!r.driverId || !r.driverName) return;
      const driver = drivers.find(d => d.id === r.driverId);
      const color = driver?.color || "#6B7280";
      const initials = getInitials(r.driverName);
      const ex = map.get(r.driverId) || { driverId: r.driverId, name: r.driverName, color, initials, owed: 0, paid: 0, count: 0, unpaidCount: 0, unpaidRideIds: [] };
      ex.count++;
      if (r.driverPaid) {
        ex.paid += r.price || 0;
      } else {
        ex.owed += r.price || 0;
        ex.unpaidCount++;
        ex.unpaidRideIds.push(r.id);
      }
      map.set(r.driverId, ex);
    });
    return Array.from(map.values()).sort((a, b) => b.owed - a.owed);
  }, [history, drivers]);

  const filteredDriverSummaries = useMemo(() => {
    if (!payablesSearch) return driverSummaries;
    const q = payablesSearch.toLowerCase();
    return driverSummaries.filter(d => d.name.toLowerCase().includes(q));
  }, [driverSummaries, payablesSearch]);

  const totalOwed = useMemo(() => driverSummaries.reduce((s, d) => s + d.owed, 0), [driverSummaries]);
  const totalPaidDrivers = useMemo(() => driverSummaries.reduce((s, d) => s + d.paid, 0), [driverSummaries]);

  const selectedClientData = useMemo(() => {
    return clientSummaries.find(c => (c.clientId || c.name) === selectedClientId);
  }, [clientSummaries, selectedClientId]);

  const selectedClientRides = useMemo(() => {
    if (!selectedClientId) return [];
    return earningsRides.filter(r => {
      const cId = r.clientIds?.[0];
      const cName = r.clientNames?.filter((n): n is string => !!n)?.[0];
      return cId === selectedClientId || cName === selectedClientId;
    });
  }, [earningsRides, selectedClientId]);

  const selectedDriverData = useMemo(() => driverSummaries.find(d => d.driverId === selectedDriverId), [driverSummaries, selectedDriverId]);
  const selectedDriverRides = useMemo(() => history.filter(r => r.driverId === selectedDriverId), [history, selectedDriverId]);

  const invoiceClients = useMemo(() => {
    const names = new Set<string>();
    invoicesList.forEach(inv => { if (inv.clientName) names.add(inv.clientName); });
    return Array.from(names);
  }, [invoicesList]);

  const filteredInvoices = useMemo(() => {
    let f = invoicesList;
    if (invoiceStatusFilter !== "all") f = f.filter(i => i.status === invoiceStatusFilter);
    if (invoiceClientFilter !== "all") f = f.filter(i => i.clientName === invoiceClientFilter);
    if (invoiceSearch) {
      const q = invoiceSearch.toLowerCase();
      f = f.filter(i => (i.clientName || "").toLowerCase().includes(q) || (i.invoiceNumber || "").toLowerCase().includes(q));
    }
    return f;
  }, [invoicesList, invoiceStatusFilter, invoiceClientFilter, invoiceSearch]);

  const handleTabChange = (t: FinanceTab) => {
    setActiveTab(t);
    setEarningsView("overview");
    setPayablesView("overview");
    setSelectedClientId(null);
    setSelectedDriverId(null);
    setInvoiceByClientSelected(null);
    setInvoiceSelectionMode(false);
    setSelectedRidesForInvoice(new Set());
  };

  const handleBack = () => {
    if (invoiceByClientSelected) { setInvoiceByClientSelected(null); return; }
    setEarningsView("overview");
    setPayablesView("overview");
    setSelectedClientId(null);
    setSelectedDriverId(null);
    setInvoiceSelectionMode(false);
    setSelectedRidesForInvoice(new Set());
  };

  const showBack = earningsView === "client-detail" || payablesView === "driver-detail" || !!invoiceByClientSelected;
  const pageTitle = earningsView === "client-detail" && selectedClientData
    ? selectedClientData.name
    : payablesView === "driver-detail" && selectedDriverData
    ? selectedDriverData.name
    : invoiceByClientSelected
    ? invoiceByClientSelected
    : "Finance";

  const confirmToggleRide = confirmToggleRideId ? history.find(r => r.id === confirmToggleRideId) : null;

  const invoiceClient = useMemo(() => {
    if (!selectedInvoiceData?.clientId) return undefined;
    return clients.find(c => c.id === selectedInvoiceData.clientId);
  }, [selectedInvoiceData?.clientId, clients]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="bg-background px-4 pt-4 pb-3">
          <Skeleton className="h-7 w-32" />
        </div>
        <div className="px-4 pt-4 space-y-3">
          <Skeleton className="h-24 w-full rounded-[20px]" />
          <Skeleton className="h-10 w-full rounded-[12px]" />
          <Skeleton className="h-16 w-full rounded-[20px]" />
          <Skeleton className="h-16 w-full rounded-[20px]" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="sticky top-0 z-30 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border">
        <div className="px-4 pt-4 pb-1">
          <div className="flex items-center gap-3 mb-1">
            {showBack && (
              <button onClick={handleBack} data-testid="button-finance-back"
                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center active:bg-muted/80">
                <ArrowLeft className="h-4 w-4 text-foreground" />
              </button>
            )}
            <h1 className="text-[22px] font-bold text-foreground tracking-tight" data-testid="text-finance-title">{pageTitle}</h1>
          </div>
        </div>
        <TabBar active={activeTab} onChange={handleTabChange} />
      </div>

      <div className="pb-24">
        {activeTab === "trips" && (
          <>
            <SearchBarWithFilter
              value={tripsSearch}
              onChange={setTripsSearch}
              placeholder="Search client, address, driver..."
              hasActiveFilters={tripsPeriod !== "this-month" || tripsBreakdown !== "weekly"}
              onFilterPress={() => setTripsFilterOpen(true)}
            />

            <div className="mx-4 mt-3 rounded-[20px] bg-card border border-border overflow-hidden">
              <div className="px-4 py-3 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-0.5">
                    {tripsPeriod === "today" ? "Today's" : tripsPeriod === "this-week" ? "This Week's" : tripsPeriod === "this-month" ? "This Month's" : tripsPeriod === "custom" ? "Custom Range" : "All-Time"} Total
                  </p>
                  <p className="text-[24px] font-bold text-foreground" data-testid="text-trips-total">${tripsTotal.toFixed(2)}</p>
                </div>
                <span className="text-[12px] text-muted-foreground font-medium">{tripsFilteredHistory.length} trip{tripsFilteredHistory.length !== 1 ? "s" : ""}</span>
              </div>
            </div>

            <TripsFilterSheet
              open={tripsFilterOpen}
              onOpenChange={setTripsFilterOpen}
              period={tripsPeriod}
              onPeriodChange={setTripsPeriod}
              breakdown={tripsBreakdown}
              onBreakdownChange={setTripsBreakdown}
              customFrom={tripsCustomFrom}
              customTo={tripsCustomTo}
              onCustomFromChange={setTripsCustomFrom}
              onCustomToChange={setTripsCustomTo}
              onReset={() => { setTripsPeriod("this-month"); setTripsBreakdown("weekly"); setTripsCustomFrom(""); setTripsCustomTo(""); }}
            />

            <div className="px-4 mt-3">
              {tripsFilteredHistory.length === 0 ? (
                <div className="rounded-[20px] bg-card border border-border px-4 py-8 text-center">
                  <Clock className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                  <p className="text-muted-foreground text-[13px]">{history.length === 0 ? "No trip history yet" : "No trips match your filters"}</p>
                </div>
              ) : tripsBreakdown === "daily" ? (
                <div className="space-y-4">
                  {getDailySummaries(tripsFilteredHistory).map(day => (
                    <Accordion key={day.dateKey} type="single" collapsible className="w-full">
                      <AccordionItem value={day.dateKey} className="border rounded-[20px] bg-card overflow-hidden">
                        <AccordionTrigger className="px-4 hover:no-underline" data-testid={`accordion-day-${day.dateKey}`}>
                          <div className="flex flex-col items-start text-left w-full pr-2">
                            <span className="font-semibold text-[14px]">{day.dateLabel}</span>
                            <p className="text-[12px] text-muted-foreground mt-0.5">{day.rides.length} trip{day.rides.length !== 1 ? "s" : ""}</p>
                            <p className="text-[16px] font-bold text-foreground mt-0.5">${day.total.toFixed(2)}</p>
                          </div>
                        </AccordionTrigger>
                        <AccordionContent className="px-4 pb-4">
                          <div className="space-y-2">
                            {day.rides
                              .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())
                              .map(ride => (
                                <HistoryRideCard key={ride.id} ride={ride} clientColors={getClientColors(ride.clientIds)} onClick={() => handleRideClick(ride)} hasPendingSync={hasPendingForRideHistoryId(String(ride.id))} hasSyncFailed={hasSyncFailedForRideHistoryId(String(ride.id))} />
                              ))}
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    </Accordion>
                  ))}
                </div>
              ) : tripsBreakdown === "monthly" ? (
                <div className="space-y-4">
                  {getMonthlySummaries(tripsFilteredHistory).map(month => (
                    <Accordion key={month.monthKey} type="single" collapsible className="w-full">
                      <AccordionItem value={month.monthKey} className="border rounded-[20px] bg-card overflow-hidden">
                        <AccordionTrigger className="px-4 hover:no-underline" data-testid={`accordion-month-${month.monthKey}`}>
                          <div className="flex flex-col items-start text-left w-full pr-2">
                            <span className="font-semibold text-[14px]">{month.monthLabel}</span>
                            <p className="text-[12px] text-muted-foreground mt-0.5">{month.rides.length} trip{month.rides.length !== 1 ? "s" : ""}</p>
                            <p className="text-[16px] font-bold text-foreground mt-0.5">${month.total.toFixed(2)}</p>
                          </div>
                        </AccordionTrigger>
                        <AccordionContent className="px-4 pb-4">
                          <div className="space-y-2">
                            {month.rides
                              .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())
                              .map(ride => (
                                <HistoryRideCard key={ride.id} ride={ride} clientColors={getClientColors(ride.clientIds)} onClick={() => handleRideClick(ride)} hasPendingSync={hasPendingForRideHistoryId(String(ride.id))} hasSyncFailed={hasSyncFailedForRideHistoryId(String(ride.id))} />
                              ))}
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    </Accordion>
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  {getWeeklySummaries(tripsFilteredHistory).map(week => (
                    <Accordion key={week.weekKey} type="single" collapsible className="w-full">
                      <AccordionItem value={week.weekKey} className="border rounded-[20px] bg-card overflow-hidden">
                        <AccordionTrigger className="px-4 hover:no-underline" data-testid={`accordion-week-${week.weekKey}`}>
                          <div className="flex flex-col items-start text-left w-full pr-2">
                            <span className="font-semibold text-[14px]">{week.weekLabel}</span>
                            <p className="text-[12px] text-muted-foreground mt-0.5">{week.rides.length} trip{week.rides.length !== 1 ? "s" : ""}</p>
                            <p className="text-[16px] font-bold text-foreground mt-0.5">${week.total.toFixed(2)}</p>
                          </div>
                        </AccordionTrigger>
                        <AccordionContent className="px-4 pb-4">
                          <div className="space-y-2">
                            {week.rides
                              .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())
                              .map(ride => (
                                <HistoryRideCard key={ride.id} ride={ride} clientColors={getClientColors(ride.clientIds)} onClick={() => handleRideClick(ride)} hasPendingSync={hasPendingForRideHistoryId(String(ride.id))} hasSyncFailed={hasSyncFailedForRideHistoryId(String(ride.id))} />
                              ))}
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    </Accordion>
                  ))}
                </div>
              )}
            </div>

            <RideDetailSheet
              ride={detailRide}
              open={detailSheetOpen}
              onOpenChange={setDetailSheetOpen}
              onEditRide={(ride) => { setSelectedRide(ride); setEditSheetOpen(true); }}
              clients={clients}
              invoiceStatus={detailRide ? rideInvoiceStatus[detailRide.id] : null}
            />

            <CreateRouteSheet
              open={editSheetOpen}
              onOpenChange={setEditSheetOpen}
              onSubmit={() => {}}
              isPending={updateRideMutation.isPending}
              editingRide={selectedRide}
              onUpdateRide={(ride) => { if (selectedRide) updateRideMutation.mutate({ id: selectedRide.id, ride }); }}
              onDeleteRide={(id) => deleteRideMutation.mutate(id)}
              isDeleting={deleteRideMutation.isPending}
            />
          </>
        )}

        {activeTab === "earnings" && earningsView === "overview" && (
          <>
            <SearchBarWithFilter
              value={earningsSearch}
              onChange={setEarningsSearch}
              placeholder="Search client or address..."
              hasActiveFilters={earningsPeriod !== "this-month" || earningsStatusFilter !== "all"}
              onFilterPress={() => setEarningsFilterOpen(true)}
            />

            <SummaryCard icon={TrendingUp} iconColor="#4285F4"
              label1="Total Earned" value1={`$${totalEarned.toFixed(2)}`}
              label2="Outstanding" value2={`$${totalOutstanding.toFixed(2)}`} value2Color="#d97706" />

            <EarningsFilterSheet
              open={earningsFilterOpen}
              onOpenChange={setEarningsFilterOpen}
              period={earningsPeriod}
              onPeriodChange={setEarningsPeriod}
              statusFilter={earningsStatusFilter}
              onStatusFilterChange={setEarningsStatusFilter}
              customFrom={customFrom}
              customTo={customTo}
              onCustomFromChange={setCustomFrom}
              onCustomToChange={setCustomTo}
              onReset={() => { setEarningsPeriod("this-month"); setEarningsStatusFilter("all"); setCustomFrom(""); setCustomTo(""); }}
            />

            <div className="px-4 mt-3">
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">
                By Client {earningsRides.length > 0 && <span className="normal-case font-normal">· {earningsRides.length} ride{earningsRides.length !== 1 ? "s" : ""}</span>}
              </p>
              {clientSummaries.length === 0 ? (
                <div className="rounded-[20px] bg-card border border-border px-4 py-6 text-center text-muted-foreground text-[13px]">No rides match filters</div>
              ) : (
                <div className="space-y-2">
                  {clientSummaries.map(client => (
                    <button key={client.clientId || client.name}
                      onClick={() => { setSelectedClientId(client.clientId || client.name); setEarningsView("client-detail"); }}
                      data-testid={`card-earnings-client-${client.clientId || client.name}`}
                      className="w-full rounded-[20px] bg-card border border-border overflow-hidden flex items-center gap-3 px-4 py-3 active:bg-muted/50">
                      <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0" style={{ backgroundColor: client.color }}>
                        {getInitials(client.name)}
                      </div>
                      <div className="flex-1 text-left min-w-0">
                        <p className="text-[14px] font-semibold text-foreground">{client.name}</p>
                        <p className="text-[12px] text-muted-foreground">{client.count} ride{client.count !== 1 ? "s" : ""}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-[16px] font-bold text-foreground">${client.total.toFixed(2)}</p>
                        {client.outstanding > 0 && <p className="text-[10px] text-amber-600 font-medium">${client.outstanding.toFixed(2)} outstanding</p>}
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === "earnings" && earningsView === "client-detail" && selectedClientData && (
          <ClientDetail
            clientData={selectedClientData}
            rides={selectedClientRides}
            rideInvoiceStatus={rideInvoiceStatus}
            clients={clients}
            onCreateInvoice={(ride) => {
              const clientId = ride.clientIds?.[0] || null;
              const clientName = ride.clientNames?.filter((n): n is string => !!n)?.[0] || "Unknown";
              const client = clientId ? clients.find(c => c.id === clientId) : null;
              createInvoiceMutation.mutate({
                clientId,
                clientName,
                clientColor: client?.color || "#6B7280",
                rideHistoryIds: [ride.id],
              });
            }}
            onBatchCreateInvoice={(rideIds) => {
              const clientId = selectedClientData.clientId;
              createInvoiceMutation.mutate({
                clientId,
                clientName: selectedClientData.name,
                clientColor: selectedClientData.color,
                rideHistoryIds: rideIds,
              });
            }}
            createInvoiceLoading={createInvoiceMutation.isPending}
          />
        )}

        {activeTab === "payables" && payablesView === "overview" && (
          <PayablesOverview
            totalOwed={totalOwed}
            totalPaid={totalPaidDrivers}
            driverSummaries={filteredDriverSummaries}
            search={payablesSearch}
            onSearchChange={setPayablesSearch}
            onSelectDriver={(id) => { setSelectedDriverId(id); setPayablesView("driver-detail"); }}
            onMarkDriverPaid={(id) => { setSelectedDriverId(id); setConfirmMarkAllOpen(true); }}
          />
        )}

        {activeTab === "payables" && payablesView === "driver-detail" && selectedDriverData && (
          <DriverDetail
            driverData={selectedDriverData}
            rides={selectedDriverRides}
            onTogglePaid={(rideId) => setConfirmToggleRideId(rideId)}
            onMarkAllPaid={() => setConfirmMarkAllOpen(true)}
            clients={clients}
          />
        )}

        {activeTab === "invoices" && (
          <InvoicesTab
            invoices={filteredInvoices}
            allInvoices={invoicesList}
            view={invoicesView}
            onViewChange={setInvoicesView}
            search={invoiceSearch}
            onSearchChange={setInvoiceSearch}
            statusFilter={invoiceStatusFilter}
            onStatusChange={setInvoiceStatusFilter}
            clientFilter={invoiceClientFilter}
            onClientChange={setInvoiceClientFilter}
            clients={invoiceClients}
            allClients={clients}
            byClientSelected={invoiceByClientSelected}
            onSelectClient={setInvoiceByClientSelected}
            onSelectInvoice={(id) => setSelectedInvoiceId(id)}
            filterOpen={invoicesFilterOpen}
            onFilterOpenChange={setInvoicesFilterOpen}
            onResetFilters={() => { setInvoiceStatusFilter("all"); setInvoiceClientFilter("all"); }}
          />
        )}
      </div>

      <ConfirmSheet
        open={confirmMarkAllOpen}
        onOpenChange={setConfirmMarkAllOpen}
        title="Mark all as paid?"
        description={selectedDriverData
          ? `Mark ${selectedDriverData.unpaidCount} ride${selectedDriverData.unpaidCount !== 1 ? "s" : ""} for ${selectedDriverData.name} as paid ($${selectedDriverData.owed.toFixed(2)} total).`
          : ""}
        confirmLabel="Mark all paid"
        onConfirm={() => {
          if (selectedDriverData) {
            markAllPaidMutation.mutate(selectedDriverData.unpaidRideIds);
          }
        }}
        loading={markAllPaidMutation.isPending}
        data-testid-confirm="button-confirm-mark-all-paid"
      />

      <ConfirmSheet
        open={!!confirmToggleRideId}
        onOpenChange={(open) => { if (!open) setConfirmToggleRideId(null); }}
        title={confirmToggleRide?.driverPaid ? "Mark as unpaid?" : "Mark as paid?"}
        description={confirmToggleRide
          ? `${confirmToggleRide.driverPaid ? "Unmark" : "Mark"} this $${(confirmToggleRide.price || 0).toFixed(2)} ride for ${confirmToggleRide.driverName || "driver"} as ${confirmToggleRide.driverPaid ? "unpaid" : "paid"}.`
          : ""}
        confirmLabel={confirmToggleRide?.driverPaid ? "Mark unpaid" : "Mark paid"}
        onConfirm={() => {
          if (confirmToggleRide) {
            toggleDriverPaidMutation.mutate({ id: confirmToggleRide.id, paid: !confirmToggleRide.driverPaid });
            setConfirmToggleRideId(null);
          }
        }}
        loading={toggleDriverPaidMutation.isPending}
        data-testid-confirm="button-confirm-toggle-paid"
      />

      <InvoiceDetailModal
        open={!!selectedInvoiceId && !!selectedInvoiceData}
        onClose={() => setSelectedInvoiceId(null)}
        invoice={selectedInvoiceData || null}
        client={invoiceClient}
        branding={branding}
        rideHistory={history}
        onRecordPayment={(amount) => { if (selectedInvoiceId) recordPaymentMutation.mutate({ id: selectedInvoiceId, amount }); }}
        onUpdateStatus={(status) => { if (selectedInvoiceId) updateInvoiceStatusMutation.mutate({ id: selectedInvoiceId, status }); }}
        onSendInvoice={(toEmail, ccEmail, subject, message, paymentInfo) => {
          if (selectedInvoiceId) sendInvoiceMutation.mutate({ id: selectedInvoiceId, toEmail, ccEmail, subject, message, paymentInfo });
        }}
        onDeleteInvoice={() => { if (selectedInvoiceId) deleteInvoiceMutation.mutate(selectedInvoiceId); }}
        onRegenerateInvoice={() => { if (selectedInvoiceId) regenerateInvoiceMutation.mutate(selectedInvoiceId); }}
        onRemoveItem={(itemId) => { if (selectedInvoiceId) removeInvoiceItemMutation.mutate({ invoiceId: selectedInvoiceId, itemId }); }}
        isRecordingPayment={recordPaymentMutation.isPending}
        isUpdatingStatus={updateInvoiceStatusMutation.isPending}
        isSendingInvoice={sendInvoiceMutation.isPending}
        isDeletingInvoice={deleteInvoiceMutation.isPending}
        isRegenerating={regenerateInvoiceMutation.isPending}
        isRemovingItem={removeInvoiceItemMutation.isPending}
      />
    </div>
  );
}

function TabBar({ active, onChange }: { active: FinanceTab; onChange: (t: FinanceTab) => void }) {
  const tabs: { key: FinanceTab; label: string; color: string }[] = [
    { key: "trips", label: "Trips", color: "#6366f1" },
    { key: "earnings", label: "Earnings", color: "#4285F4" },
    { key: "payables", label: "Payables", color: "#16a34a" },
    { key: "invoices", label: "Invoices", color: "#d97706" },
  ];
  return (
    <div className="flex gap-1.5 px-4 pt-3 pb-2">
      {tabs.map(t => (
        <button key={t.key} onClick={() => onChange(t.key)} data-testid={`tab-finance-${t.key}`}
          className="flex-1 py-2 rounded-full text-[13px] font-semibold transition-all"
          style={active === t.key ? { backgroundColor: t.color, color: "#fff" } : { backgroundColor: "hsl(var(--muted))", color: "hsl(var(--muted-foreground))" }}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

function SearchBar({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="mx-4 mt-3 flex items-center gap-2 bg-muted rounded-[12px] px-3 h-[40px]">
      <Search className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
      <input type="text" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder || "Search..."}
        className="flex-1 bg-transparent text-[13px] outline-none text-foreground placeholder:text-muted-foreground" data-testid="input-finance-search" />
      {value && (
        <button onClick={() => onChange("")} className="text-muted-foreground active:text-foreground">
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

function SearchBarWithFilter({ value, onChange, placeholder, hasActiveFilters, onFilterPress }: {
  value: string; onChange: (v: string) => void; placeholder?: string; hasActiveFilters: boolean; onFilterPress: () => void;
}) {
  return (
    <div className="mx-4 mt-3 flex items-center gap-2">
      <div className="flex-1 flex items-center gap-2 bg-muted rounded-[12px] px-3 h-[40px]">
        <Search className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
        <input type="text" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder || "Search..."}
          className="flex-1 bg-transparent text-[13px] outline-none text-foreground placeholder:text-muted-foreground" data-testid="input-finance-search" />
        {value && (
          <button onClick={() => onChange("")} className="text-muted-foreground active:text-foreground" data-testid="button-clear-search">
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      <button
        onClick={onFilterPress}
        className="relative w-[40px] h-[40px] rounded-[12px] bg-muted flex items-center justify-center shrink-0 active:bg-muted/70"
        data-testid="button-open-filters"
      >
        <SlidersHorizontal className="h-4 w-4 text-foreground" />
        {hasActiveFilters && (
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-primary" />
        )}
      </button>
    </div>
  );
}

function TripsFilterSheet({ open, onOpenChange, period, onPeriodChange, breakdown, onBreakdownChange, customFrom, customTo, onCustomFromChange, onCustomToChange, onReset }: {
  open: boolean; onOpenChange: (v: boolean) => void;
  period: TripsPeriod; onPeriodChange: (v: TripsPeriod) => void;
  breakdown: TripsBreakdown; onBreakdownChange: (v: TripsBreakdown) => void;
  customFrom: string; customTo: string; onCustomFromChange: (v: string) => void; onCustomToChange: (v: string) => void;
  onReset: () => void;
}) {
  const isDefault = period === "this-month" && breakdown === "weekly";
  const periodOptions: { key: TripsPeriod; label: string }[] = [
    { key: "today", label: "Today" },
    { key: "this-week", label: "Week" },
    { key: "this-month", label: "Month" },
    { key: "custom", label: "Custom" },
    { key: "all", label: "All" },
  ];
  const breakdownOptions: { key: TripsBreakdown; label: string }[] = [
    { key: "daily", label: "Daily" },
    { key: "weekly", label: "Weekly" },
    { key: "monthly", label: "Monthly" },
  ];
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader className="flex flex-row items-center justify-between pb-2">
          <DrawerTitle className="text-[16px] font-bold">Filters</DrawerTitle>
          {!isDefault && (
            <button onClick={() => { onReset(); }} className="text-[13px] font-medium text-primary" data-testid="button-reset-trips-filters">
              Reset
            </button>
          )}
        </DrawerHeader>
        <DrawerDescription className="sr-only">Filter trips by period and grouping</DrawerDescription>
        <div className="px-4 pb-6 space-y-5 min-h-[40vh]">
          <div>
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">Period</p>
            <div className="flex rounded-[12px] bg-muted p-0.5">
              {periodOptions.map(o => (
                <button key={o.key} onClick={() => onPeriodChange(o.key)} data-testid={`trips-period-${o.key}`}
                  className={`flex-1 py-1.5 text-[12px] font-semibold rounded-[10px] transition-all ${period === o.key ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}>
                  {o.label}
                </button>
              ))}
            </div>
            {period === "custom" && (
              <div className="mt-2 flex gap-2">
                <div className="flex-1 flex items-center gap-1.5 bg-muted rounded-[10px] px-3 h-[36px]">
                  <Calendar className="h-3 w-3 text-muted-foreground shrink-0" />
                  <input type="date" value={customFrom} onChange={e => onCustomFromChange(e.target.value)}
                    className="flex-1 bg-transparent text-[12px] outline-none text-foreground" data-testid="input-trips-custom-from" />
                </div>
                <div className="flex-1 flex items-center gap-1.5 bg-muted rounded-[10px] px-3 h-[36px]">
                  <Calendar className="h-3 w-3 text-muted-foreground shrink-0" />
                  <input type="date" value={customTo} onChange={e => onCustomToChange(e.target.value)}
                    className="flex-1 bg-transparent text-[12px] outline-none text-foreground" data-testid="input-trips-custom-to" />
                </div>
              </div>
            )}
          </div>
          <div>
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">Group By</p>
            <div className="flex rounded-[12px] bg-muted p-0.5">
              {breakdownOptions.map(o => (
                <button key={o.key} onClick={() => onBreakdownChange(o.key)} data-testid={`trips-breakdown-${o.key}`}
                  className={`flex-1 py-1.5 text-[12px] font-semibold rounded-[10px] transition-all ${breakdown === o.key ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}>
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

function EarningsFilterSheet({ open, onOpenChange, period, onPeriodChange, statusFilter, onStatusFilterChange, customFrom, customTo, onCustomFromChange, onCustomToChange, onReset }: {
  open: boolean; onOpenChange: (v: boolean) => void;
  period: EarningsPeriod; onPeriodChange: (v: EarningsPeriod) => void;
  statusFilter: EarningsStatusFilter; onStatusFilterChange: (v: EarningsStatusFilter) => void;
  customFrom: string; customTo: string; onCustomFromChange: (v: string) => void; onCustomToChange: (v: string) => void;
  onReset: () => void;
}) {
  const isDefault = period === "this-month" && statusFilter === "all";
  const periodOptions: { key: EarningsPeriod; label: string }[] = [
    { key: "this-week", label: "Week" },
    { key: "this-month", label: "Month" },
    { key: "custom", label: "Custom" },
    { key: "all", label: "All" },
  ];
  const statusOptions: { key: EarningsStatusFilter; label: string }[] = [
    { key: "all", label: "All" },
    { key: "paid", label: "Paid" },
    { key: "unpaid", label: "Invoiced, unpaid" },
    { key: "no-invoice", label: "No invoice" },
  ];
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader className="flex flex-row items-center justify-between pb-2">
          <DrawerTitle className="text-[16px] font-bold">Filters</DrawerTitle>
          {!isDefault && (
            <button onClick={() => { onReset(); }} className="text-[13px] font-medium text-primary" data-testid="button-reset-earnings-filters">
              Reset
            </button>
          )}
        </DrawerHeader>
        <DrawerDescription className="sr-only">Filter earnings by period and status</DrawerDescription>
        <div className="px-4 pb-6 space-y-5 min-h-[40vh]">
          <div>
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">Period</p>
            <div className="flex rounded-[12px] bg-muted p-0.5">
              {periodOptions.map(o => (
                <button key={o.key} onClick={() => onPeriodChange(o.key)} data-testid={`period-${o.key}`}
                  className={`flex-1 py-1.5 text-[12px] font-semibold rounded-[10px] transition-all ${period === o.key ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}>
                  {o.label}
                </button>
              ))}
            </div>
            {period === "custom" && (
              <div className="mt-2 flex gap-2">
                <div className="flex-1 flex items-center gap-1.5 bg-muted rounded-[10px] px-3 h-[36px]">
                  <Calendar className="h-3 w-3 text-muted-foreground shrink-0" />
                  <input type="date" value={customFrom} onChange={e => onCustomFromChange(e.target.value)}
                    className="flex-1 bg-transparent text-[12px] outline-none text-foreground" data-testid="input-earnings-custom-from" />
                </div>
                <div className="flex-1 flex items-center gap-1.5 bg-muted rounded-[10px] px-3 h-[36px]">
                  <Calendar className="h-3 w-3 text-muted-foreground shrink-0" />
                  <input type="date" value={customTo} onChange={e => onCustomToChange(e.target.value)}
                    className="flex-1 bg-transparent text-[12px] outline-none text-foreground" data-testid="input-earnings-custom-to" />
                </div>
              </div>
            )}
          </div>
          <div>
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">Status</p>
            <div className="flex flex-wrap gap-1.5">
              {statusOptions.map(o => (
                <button key={o.key} onClick={() => onStatusFilterChange(o.key)} data-testid={`filter-earnings-${o.key}`}
                  className={`px-3 py-1.5 rounded-full text-[12px] font-semibold transition-all ${statusFilter === o.key ? "bg-[#4285F4] text-white" : "bg-muted text-muted-foreground"}`}>
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}


function HistoryRideCard({ ride, clientColors, onClick, selected, selectionMode, hasPendingSync, hasSyncFailed }: {
  ride: RideHistory;
  clientColors: string[];
  onClick: () => void;
  selected?: boolean;
  selectionMode?: boolean;
  hasPendingSync?: boolean;
  hasSyncFailed?: boolean;
}) {
  const fromCity = shortenAddress(ride.fromAddress);
  const toCity = shortenAddress(ride.toAddress);
  const stopsCount = ride.stopsCount ?? 0;

  return (
    <div
      className={`p-4 bg-muted/50 dark:bg-muted/20 rounded-[20px] border border-border/50 hover-elevate active-elevate-2 cursor-pointer relative overflow-hidden flex gap-4 items-start ${
        selectionMode && selected ? 'ring-2 ring-primary' : ''
      } ${clientColors.length > 0 ? 'pl-5' : ''}`}
      onClick={onClick}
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

      {selectionMode && (
        <div className="shrink-0 flex items-center pt-5">
          <Checkbox
            checked={selected}
            onClick={(e) => e.stopPropagation()}
            data-testid={`checkbox-ride-${ride.id}`}
          />
        </div>
      )}

      <div className="shrink-0 w-[72px] h-[72px] rounded-[10px] bg-muted dark:bg-muted/50 flex items-center justify-center overflow-hidden">
        <img src={carImage} alt="" className="w-[64px] h-[64px] object-contain pointer-events-none" />
      </div>

      <div className="flex-1 min-w-0 flex flex-col gap-1.5">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white dark:bg-card border border-border/60 rounded-lg">
            <Clock className="h-3.5 w-3.5 text-foreground/70" />
            <span className="text-sm font-medium text-foreground">{format(new Date(ride.completedAt), "MMM d, h:mm a")}</span>
          </div>
          {ride.isRecurring && (
            <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-primary text-primary-foreground font-medium">
              <Repeat className="h-3 w-3" />
            </span>
          )}
          {ride.isRoundTrip && (
            <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground font-medium">
              <RotateCcw className="h-3 w-3" />
            </span>
          )}
          {hasPendingSync && !hasSyncFailed && (
            <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-orange-100 dark:bg-orange-950 text-orange-600 dark:text-orange-400 font-medium" data-testid={`badge-pending-sync-ride-${ride.id}`}>
              <WifiOff className="h-3 w-3" />
              Pending sync
            </span>
          )}
          {hasSyncFailed && (
            <button
              onClick={(e) => { e.stopPropagation(); window.dispatchEvent(new Event("druder:retry-sync")); }}
              className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-950 text-red-600 dark:text-red-400 font-medium hover:bg-red-200 transition-colors"
              data-testid={`badge-sync-failed-retry-ride-${ride.id}`}
            >
              <WifiOff className="h-3 w-3" />
              Sync failed — Retry
            </button>
          )}
        </div>

        <p className="text-sm font-bold text-foreground tracking-tight">
          {fromCity}
          {stopsCount > 0 && <span className="text-xs text-muted-foreground font-medium"> +{stopsCount}</span>}
          {" → "}
          {toCity}
        </p>

        <p className="text-sm font-medium text-muted-foreground truncate">
          {ride.clientNames?.filter((n): n is string => !!n).join(", ") || "Unknown"}
          {ride.price !== null && ride.price !== undefined && (
            <span className="text-foreground font-semibold float-right">${ride.price.toFixed(2)}</span>
          )}
        </p>
      </div>
    </div>
  );
}


function SummaryCard({ icon: Icon, iconColor, label1, value1, label2, value2, value2Color }: {
  icon: typeof TrendingUp; iconColor: string; label1: string; value1: string; label2: string; value2: string; value2Color?: string;
}) {
  return (
    <div className="mx-4 mt-4 rounded-[20px] bg-card border border-border overflow-hidden">
      <div className="grid grid-cols-2 divide-x divide-border">
        <div className="px-4 py-4">
          <div className="flex items-center gap-1.5 mb-1">
            <Icon className="h-3.5 w-3.5" style={{ color: iconColor }} />
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">{label1}</p>
          </div>
          <p className="text-[24px] font-bold text-foreground leading-tight" data-testid={`text-${label1.toLowerCase().replace(/\s/g, "-")}`}>{value1}</p>
        </div>
        <div className="px-4 py-4">
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1">{label2}</p>
          <p className="text-[24px] font-bold leading-tight" style={{ color: value2Color || "hsl(var(--foreground))" }} data-testid={`text-${label2.toLowerCase().replace(/\s/g, "-")}`}>{value2}</p>
        </div>
      </div>
    </div>
  );
}

function RideCard({ ride, showInvoiceStatus, showPayStatus, rideInvoiceStatus, onTogglePaid, onCreateInvoice, createInvoiceLoading, clientColors: clientColorsProp, hasPendingSync, hasSyncFailed }: {
  ride: RideHistory;
  showInvoiceStatus?: boolean;
  showPayStatus?: boolean;
  rideInvoiceStatus?: Record<string, { invoiceId: string; invoiceNumber: string; status: string }>;
  onTogglePaid?: (id: string) => void;
  onCreateInvoice?: (ride: RideHistory) => void;
  createInvoiceLoading?: boolean;
  clientColors?: string[];
  hasPendingSync?: boolean;
  hasSyncFailed?: boolean;
}) {
  const inv = rideInvoiceStatus?.[ride.id];
  const invStatus = inv?.status;
  const fromCity = shortenAddress(ride.fromAddress);
  const toCity = shortenAddress(ride.toAddress);
  const stopsCount = ride.stopsCount ?? 0;
  const colors = clientColorsProp || ["#6B7280"];

  const getInvoiceStatusPill = () => {
    if (!inv) return { className: "bg-muted text-muted-foreground", label: "No invoice" };
    if (invStatus === "paid") return { className: "bg-green-100 text-green-700", label: "Paid" };
    if (invStatus === "sent") return { className: "bg-blue-100 text-blue-700", label: "Sent" };
    return { className: "bg-muted text-muted-foreground", label: "Draft" };
  };

  return (
    <div className="p-4 bg-muted/50 dark:bg-muted/20 rounded-[20px] border border-border/50 hover-elevate active-elevate-2 relative overflow-hidden flex gap-4 items-start pl-5" data-testid={`card-ride-${ride.id}`}>
      <div
        className="absolute left-0 top-0 bottom-0 w-1.5 rounded-l-[20px]"
        style={{
          background: colors.length === 1
            ? colors[0]
            : `linear-gradient(to bottom, ${colors.map((c, i) => `${c} ${(i / colors.length) * 100}%, ${c} ${((i + 1) / colors.length) * 100}%`).join(', ')})`,
        }}
      />

      <div className="shrink-0 w-[72px] h-[72px] rounded-[10px] bg-muted dark:bg-muted/50 flex items-center justify-center overflow-hidden">
        <img src={carImage} alt="" className="w-[64px] h-[64px] object-contain pointer-events-none" />
      </div>

      <div className="flex-1 min-w-0 flex flex-col gap-1.5">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white dark:bg-card border border-border/60 rounded-lg">
            <Clock className="h-3.5 w-3.5 text-foreground/70" />
            <span className="text-sm font-medium text-foreground">{format(new Date(ride.completedAt), "MMM d, h:mm a")}</span>
          </div>
        </div>

        <p className="text-sm font-bold text-foreground tracking-tight">
          {fromCity}
          {stopsCount > 0 && <span className="text-xs text-muted-foreground font-medium"> +{stopsCount}</span>}
          {" → "}
          {toCity}
        </p>

        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-muted-foreground truncate">
            {ride.clientNames?.filter((n): n is string => !!n).join(", ") || "Unknown"}
            {ride.driverName && <span> · {ride.driverName}</span>}
          </p>
          <span className="text-[15px] font-bold text-foreground shrink-0 ml-2">${(ride.price || 0).toFixed(2)}</span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {showInvoiceStatus && (() => {
            const pill = getInvoiceStatusPill();
            return (
              <>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${pill.className}`}>
                  {pill.label}
                </span>
                {!inv && onCreateInvoice && (
                  <button onClick={(e) => { e.stopPropagation(); onCreateInvoice(ride); }} disabled={createInvoiceLoading}
                    data-testid={`button-create-invoice-${ride.id}`}
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 active:bg-amber-200 disabled:opacity-50">
                    + Invoice
                  </button>
                )}
              </>
            );
          })()}
          {showPayStatus && (
            <button onClick={(e) => { e.stopPropagation(); onTogglePaid?.(ride.id); }}
              data-testid={`button-toggle-paid-${ride.id}`}
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full transition-colors ${ride.driverPaid ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}>
              {ride.driverPaid ? "Paid" : "Unpaid"}
            </button>
          )}
          {hasPendingSync && !hasSyncFailed && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-100 dark:bg-orange-950 text-orange-600 dark:text-orange-400" data-testid={`badge-pending-sync-ride-${ride.id}`}>
              <WifiOff className="h-3 w-3" />
              Pending sync
            </span>
          )}
          {hasSyncFailed && (
            <button
              onClick={(e) => { e.stopPropagation(); window.dispatchEvent(new Event("druder:retry-sync")); }}
              className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-950 text-red-600 dark:text-red-400 hover:bg-red-200 transition-colors"
              data-testid={`badge-sync-failed-retry-ride-${ride.id}`}
            >
              <WifiOff className="h-3 w-3" />
              Sync failed — Retry
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function ClientDetail({ clientData, rides, rideInvoiceStatus, onCreateInvoice, onBatchCreateInvoice, createInvoiceLoading, clients }: {
  clientData: { clientId: string | null; name: string; color: string; phone: string; total: number; count: number };
  rides: RideHistory[];
  rideInvoiceStatus: Record<string, { invoiceId: string; invoiceNumber: string; status: string }>;
  onCreateInvoice: (ride: RideHistory) => void;
  onBatchCreateInvoice: (rideIds: string[]) => void;
  createInvoiceLoading: boolean;
  clients: Client[];
}) {
  const { hasPendingForRideHistoryId: clientHasPendingForRideHistoryId, hasSyncFailedForRideHistoryId: clientHasSyncFailedForRideHistoryId } = usePendingActions();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "paid" | "unpaid" | "no-invoice">("all");
  const [batchMode, setBatchMode] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState<Set<string>>(new Set());
  const filtered = useMemo(() => {
    let f = rides;
    if (search) {
      const q = search.toLowerCase();
      f = f.filter(r => r.fromAddress.toLowerCase().includes(q) || r.toAddress.toLowerCase().includes(q));
    }
    if (statusFilter === "paid") f = f.filter(r => rideInvoiceStatus[r.id]?.status === "paid");
    if (statusFilter === "unpaid") f = f.filter(r => rideInvoiceStatus[r.id] && rideInvoiceStatus[r.id].status !== "paid");
    if (statusFilter === "no-invoice") f = f.filter(r => !rideInvoiceStatus[r.id]);
    return f;
  }, [rides, search, statusFilter, rideInvoiceStatus]);
  const total = filtered.reduce((s, r) => s + (r.price || 0), 0);

  const getColors = (ride: RideHistory) => {
    if (!ride.clientIds || ride.clientIds.length === 0) return [clientData.color || "#6B7280"];
    return ride.clientIds
      .map(id => clients.find(c => c.id === id)?.color)
      .filter((c): c is string => !!c);
  };

  return (
    <>
      <div className="mx-4 mt-4 rounded-[20px] bg-card border border-border overflow-hidden">
        <div className="px-4 py-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold" style={{ backgroundColor: clientData.color }}>
            {getInitials(clientData.name)}
          </div>
          <div className="flex-1">
            <p className="text-[16px] font-bold text-foreground" data-testid="text-client-name">{clientData.name}</p>
            <p className="text-[12px] text-muted-foreground">{rides.length} ride{rides.length !== 1 ? "s" : ""} total</p>
          </div>
          <p className="text-[20px] font-bold text-foreground" data-testid="text-client-total">${total.toFixed(2)}</p>
        </div>
      </div>
      <SearchBar value={search} onChange={setSearch} placeholder="Search address..." />
      <div className="mx-4 mt-2 flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {(["all", "paid", "unpaid", "no-invoice"] as const).map(f => (
          <button key={f} onClick={() => setStatusFilter(f)}
            className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 ${statusFilter === f ? "bg-[#4285F4] text-white" : "bg-muted text-muted-foreground"}`}>
            {f === "all" ? "All" : f === "paid" ? "Paid" : f === "unpaid" ? "Invoiced, unpaid" : "No invoice"}
          </button>
        ))}
      </div>

      <div className="mx-4 mt-3">
        {!batchMode ? (
          <button onClick={() => setBatchMode(true)} data-testid="button-batch-invoice"
            className="flex items-center gap-1.5 text-[12px] font-semibold text-muted-foreground mb-2">
            <Printer className="h-3.5 w-3.5" />
            Create Invoice
          </button>
        ) : (
          <div className="space-y-2 mb-3">
            <div className="flex items-center justify-between">
              <span className="text-[12px] text-muted-foreground font-medium">{selectedBatch.size} trip{selectedBatch.size !== 1 ? "s" : ""} selected</span>
              <div className="flex gap-2">
                <button onClick={() => { const all = new Set(filtered.map(r => r.id)); setSelectedBatch(all); }}
                  className="text-[11px] font-semibold text-foreground" data-testid="button-select-all">Select All</button>
                <button onClick={() => setSelectedBatch(new Set())}
                  className="text-[11px] font-semibold text-muted-foreground" data-testid="button-clear-selection">Clear</button>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => { onBatchCreateInvoice(Array.from(selectedBatch)); setBatchMode(false); setSelectedBatch(new Set()); }}
                disabled={selectedBatch.size === 0 || createInvoiceLoading}
                data-testid="button-generate-invoice"
                className="flex-1 h-[36px] rounded-[10px] bg-foreground text-background text-[12px] font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50">
                <Printer className="h-3.5 w-3.5" />
                Generate Invoice
              </button>
              <button onClick={() => { setBatchMode(false); setSelectedBatch(new Set()); }}
                data-testid="button-cancel-invoice"
                className="h-[36px] px-4 rounded-[10px] border border-border text-[12px] font-semibold">
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="px-4 mt-1">
        <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">Rides ({filtered.length})</p>
        {filtered.length === 0 ? (
          <div className="rounded-[20px] bg-card border border-border px-4 py-6 text-center text-muted-foreground text-[13px]">No rides match filters</div>
        ) : (
          <div className="space-y-2">
            {filtered.map(r => batchMode ? (
              <HistoryRideCard key={r.id} ride={r} clientColors={getColors(r)}
                onClick={() => { const n = new Set(selectedBatch); if (n.has(r.id)) n.delete(r.id); else n.add(r.id); setSelectedBatch(n); }}
                selected={selectedBatch.has(r.id)} selectionMode hasPendingSync={clientHasPendingForRideHistoryId(String(r.id))} hasSyncFailed={clientHasSyncFailedForRideHistoryId(String(r.id))} />
            ) : (
              <RideCard key={r.id} ride={r} showInvoiceStatus rideInvoiceStatus={rideInvoiceStatus}
                onCreateInvoice={onCreateInvoice} createInvoiceLoading={createInvoiceLoading}
                clientColors={getColors(r)} hasPendingSync={clientHasPendingForRideHistoryId(String(r.id))} hasSyncFailed={clientHasSyncFailedForRideHistoryId(String(r.id))} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function PayablesOverview({ totalOwed, totalPaid, driverSummaries, search, onSearchChange, onSelectDriver, onMarkDriverPaid }: {
  totalOwed: number; totalPaid: number;
  driverSummaries: { driverId: string; name: string; color: string; initials: string; owed: number; paid: number; count: number; unpaidCount: number }[];
  search: string; onSearchChange: (v: string) => void;
  onSelectDriver: (id: string) => void;
  onMarkDriverPaid: (id: string) => void;
}) {
  return (
    <>
      <SummaryCard icon={Wallet} iconColor="#16a34a"
        label1="Total Owed" value1={`$${totalOwed.toFixed(2)}`}
        label2="Paid Out" value2={`$${totalPaid.toFixed(2)}`} value2Color="#16a34a" />

      {totalOwed > 0 && (
        <div className="mx-4 mt-3 rounded-[16px] bg-amber-50 border border-amber-200 px-3 py-2.5 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
          <p className="text-[12px] text-amber-700 font-medium">
            {driverSummaries.filter(d => d.unpaidCount > 0).reduce((s, d) => s + d.unpaidCount, 0)} rides awaiting payment
          </p>
        </div>
      )}

      <SearchBar value={search} onChange={onSearchChange} placeholder="Search driver..." />

      <div className="px-4 mt-3">
        <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">By Driver</p>
        {driverSummaries.length === 0 ? (
          <div className="rounded-[20px] bg-card border border-border px-4 py-6 text-center text-muted-foreground text-[13px]">No drivers match search</div>
        ) : (
          <div className="space-y-2">
            {driverSummaries.map(driver => (
              <div key={driver.driverId} className="rounded-[20px] bg-card border border-border overflow-hidden" data-testid={`card-driver-${driver.driverId}`}>
                <button onClick={() => onSelectDriver(driver.driverId)}
                  className="w-full flex items-center gap-3 px-4 py-3 active:bg-muted/50">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0" style={{ backgroundColor: driver.color }}>
                    {driver.initials}
                  </div>
                  <div className="flex-1 text-left min-w-0">
                    <p className="text-[14px] font-semibold text-foreground">{driver.name}</p>
                    <p className="text-[12px] text-muted-foreground">
                      {driver.count} route{driver.count !== 1 ? "s" : ""}
                      {driver.unpaidCount > 0 && <span className="text-amber-600"> · {driver.unpaidCount} unpaid</span>}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    {driver.owed > 0 ? <p className="text-[16px] font-bold text-amber-600">${driver.owed.toFixed(2)}</p> : <p className="text-[16px] font-bold text-green-600">$0.00</p>}
                    {driver.paid > 0 && <p className="text-[10px] text-green-600 font-medium">${driver.paid.toFixed(2)} paid</p>}
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                </button>
                {driver.unpaidCount > 0 && (
                  <div className="px-4 pb-3">
                    <button onClick={() => onMarkDriverPaid(driver.driverId)}
                      data-testid={`button-mark-paid-${driver.driverId}`}
                      className="w-full h-[36px] rounded-[10px] bg-[#16a34a] text-white text-[12px] font-semibold flex items-center justify-center gap-1.5 active:opacity-80">
                      <Check className="h-3.5 w-3.5" />
                      Mark paid · ${driver.owed.toFixed(2)}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function DriverDetail({ driverData, rides, onTogglePaid, onMarkAllPaid, clients }: {
  driverData: { driverId: string; name: string; color: string; initials: string; owed: number; paid: number; count: number; unpaidCount: number };
  rides: RideHistory[];
  onTogglePaid: (id: string) => void;
  onMarkAllPaid: () => void;
  clients: Client[];
}) {
  const { hasPendingForRideHistoryId: driverHasPendingForRideHistoryId, hasSyncFailedForRideHistoryId: driverHasSyncFailedForRideHistoryId } = usePendingActions();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "unpaid" | "paid">("all");
  const filtered = useMemo(() => {
    let f = rides;
    if (filter === "unpaid") f = f.filter(r => !r.driverPaid);
    if (filter === "paid") f = f.filter(r => r.driverPaid);
    if (search) {
      const q = search.toLowerCase();
      f = f.filter(r => r.fromAddress.toLowerCase().includes(q) || r.toAddress.toLowerCase().includes(q) ||
        (r.clientNames?.filter((n): n is string => !!n).join(" ").toLowerCase() || "").includes(q));
    }
    return f;
  }, [rides, filter, search]);
  return (
    <>
      <div className="mx-4 mt-4 rounded-[20px] bg-card border border-border overflow-hidden">
        <div className="px-4 py-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0" style={{ backgroundColor: driverData.color }}>
            {driverData.initials}
          </div>
          <div className="flex-1">
            <p className="text-[16px] font-bold text-foreground" data-testid="text-driver-name">{driverData.name}</p>
            <p className="text-[12px] text-muted-foreground">{driverData.count} route{driverData.count !== 1 ? "s" : ""}</p>
          </div>
        </div>
        <div className="h-px bg-border mx-4" />
        <div className="grid grid-cols-2 divide-x divide-border">
          <div className="px-4 py-3 text-center">
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-0.5">Owed</p>
            <p className="text-[20px] font-bold text-amber-600" data-testid="text-driver-owed">${driverData.owed.toFixed(2)}</p>
          </div>
          <div className="px-4 py-3 text-center">
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-0.5">Paid</p>
            <p className="text-[20px] font-bold text-green-600" data-testid="text-driver-paid">${driverData.paid.toFixed(2)}</p>
          </div>
        </div>
        {driverData.unpaidCount > 0 && (
          <>
            <div className="h-px bg-border mx-4" />
            <div className="px-4 py-3">
              <button onClick={onMarkAllPaid} data-testid="button-mark-all-paid"
                className="w-full h-[44px] rounded-[12px] bg-[#16a34a] text-white text-[13px] font-semibold flex items-center justify-center gap-2 active:opacity-80">
                <Check className="h-4 w-4" />
                Mark all {driverData.unpaidCount} as paid
              </button>
            </div>
          </>
        )}
      </div>

      <SearchBar value={search} onChange={setSearch} placeholder="Search ride..." />
      <div className="mx-4 mt-2 flex gap-1.5">
        {(["all", "unpaid", "paid"] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-3 py-1 rounded-full text-[11px] font-semibold ${filter === f ? "bg-[#16a34a] text-white" : "bg-muted text-muted-foreground"}`}>
            {f === "all" ? "All" : f === "unpaid" ? "Unpaid" : "Paid"}
          </button>
        ))}
      </div>

      <div className="px-4 mt-3">
        <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">Rides ({filtered.length})</p>
        {filtered.length === 0 ? (
          <div className="rounded-[20px] bg-card border border-border px-4 py-6 text-center text-muted-foreground text-[13px]">No rides match filters</div>
        ) : (
          <div className="space-y-2">{filtered.map(r => {
            const colors = (r.clientIds || []).map(id => clients.find(c => c.id === id)?.color).filter((c): c is string => !!c);
            return <RideCard key={r.id} ride={r} showPayStatus onTogglePaid={onTogglePaid} clientColors={colors.length > 0 ? colors : undefined} hasPendingSync={driverHasPendingForRideHistoryId(String(r.id))} hasSyncFailed={driverHasSyncFailedForRideHistoryId(String(r.id))} />;
          })}</div>
        )}
      </div>
    </>
  );
}

function InvoiceRow({ inv, onClick }: { inv: Invoice; onClick: () => void }) {
  const statusConfig: Record<string, { bg: string; text: string; label: string }> = {
    draft: { bg: "bg-muted", text: "text-muted-foreground", label: "Draft" },
    sent: { bg: "bg-blue-100", text: "text-blue-700", label: "Sent" },
    paid: { bg: "bg-green-100", text: "text-green-700", label: "Paid" },
    overdue: { bg: "bg-red-100", text: "text-red-700", label: "Overdue" },
    partially_paid: { bg: "bg-amber-100", text: "text-amber-700", label: "Partial" },
  };
  const cfg = statusConfig[inv.status] || statusConfig.draft;
  return (
    <button onClick={onClick} className="w-full rounded-[20px] bg-card border border-border overflow-hidden flex items-center active:bg-muted/50" data-testid={`card-invoice-${inv.id}`}>
      <div className="w-1.5 self-stretch rounded-l-[20px]" style={{ backgroundColor: inv.clientColor || "#6B7280" }} />
      <div className="flex-1 flex items-center justify-between px-4 py-3">
        <div className="text-left">
          <div className="flex items-center gap-2 mb-0.5">
            <p className="text-[14px] font-semibold text-foreground">{inv.invoiceNumber}</p>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${cfg.bg} ${cfg.text}`}>{cfg.label}</span>
          </div>
          <p className="text-[12px] text-muted-foreground">{inv.clientName}</p>
          <p className="text-[10px] text-muted-foreground/60">{format(new Date(inv.createdAt), "MMM d, yyyy")}</p>
        </div>
        <p className="text-[16px] font-bold text-foreground">${(inv.totalAmount || 0).toFixed(2)}</p>
      </div>
    </button>
  );
}

function InvoicesFilterSheet({ open, onOpenChange, statusFilter, onStatusChange, clientFilter, onClientChange, clients, onReset }: {
  open: boolean; onOpenChange: (v: boolean) => void;
  statusFilter: InvoiceStatusFilter; onStatusChange: (v: InvoiceStatusFilter) => void;
  clientFilter: string; onClientChange: (v: string) => void;
  clients: string[];
  onReset: () => void;
}) {
  const isDefault = statusFilter === "all" && clientFilter === "all";
  const statusOptions: { key: InvoiceStatusFilter; label: string }[] = [
    { key: "all", label: "All" },
    { key: "draft", label: "Draft" },
    { key: "sent", label: "Sent" },
    { key: "paid", label: "Paid" },
  ];
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader className="flex flex-row items-center justify-between pb-2">
          <DrawerTitle className="text-[16px] font-bold">Filters</DrawerTitle>
          {!isDefault && (
            <button onClick={onReset} className="text-[13px] font-medium text-primary" data-testid="button-reset-invoices-filters">
              Reset
            </button>
          )}
        </DrawerHeader>
        <DrawerDescription className="sr-only">Filter invoices by status and client</DrawerDescription>
        <div className="px-4 pb-6 space-y-5 min-h-[40vh]">
          <div>
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">Status</p>
            <div className="flex rounded-[12px] bg-muted p-0.5">
              {statusOptions.map(o => (
                <button key={o.key} onClick={() => onStatusChange(o.key)} data-testid={`filter-invoice-${o.key}`}
                  className={`flex-1 py-1.5 text-[12px] font-semibold rounded-[10px] transition-all ${statusFilter === o.key ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}>
                  {o.label}
                </button>
              ))}
            </div>
          </div>
          {clients.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">Client</p>
              <div className="flex flex-wrap gap-1.5">
                <button onClick={() => onClientChange("all")} data-testid="filter-invoice-client-all"
                  className={`px-3 py-1.5 rounded-full text-[12px] font-semibold transition-all ${clientFilter === "all" ? "bg-[#d97706] text-white" : "bg-muted text-muted-foreground"}`}>
                  All clients
                </button>
                {clients.map(c => (
                  <button key={c} onClick={() => onClientChange(c)} data-testid={`filter-invoice-client-${c}`}
                    className={`px-3 py-1.5 rounded-full text-[12px] font-semibold transition-all ${clientFilter === c ? "bg-[#d97706] text-white" : "bg-muted text-muted-foreground"}`}>
                    {c.split(" ")[0]}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}

function InvoicesTab({ invoices, allInvoices, view, onViewChange, search, onSearchChange, statusFilter, onStatusChange, clientFilter, onClientChange, clients, allClients, byClientSelected, onSelectClient, onSelectInvoice, filterOpen, onFilterOpenChange, onResetFilters }: {
  invoices: Invoice[]; allInvoices: Invoice[];
  view: InvoicesView; onViewChange: (v: InvoicesView) => void;
  search: string; onSearchChange: (v: string) => void;
  statusFilter: InvoiceStatusFilter; onStatusChange: (v: InvoiceStatusFilter) => void;
  clientFilter: string; onClientChange: (v: string) => void;
  clients: string[];
  allClients: Client[];
  byClientSelected: string | null;
  onSelectClient: (name: string) => void;
  onSelectInvoice: (id: string) => void;
  filterOpen: boolean; onFilterOpenChange: (v: boolean) => void;
  onResetFilters: () => void;
}) {
  const totalAll = allInvoices.reduce((s, i) => s + (i.totalAmount || 0), 0);
  const totalPaid = allInvoices.filter(i => i.status === "paid").reduce((s, i) => s + (i.totalAmount || 0), 0);

  const clientCards = useMemo(() => {
    const map = new Map<string, { name: string; color: string; phone: string; invoices: Invoice[]; total: number; paidCount: number; sentCount: number; draftCount: number }>();
    invoices.forEach(inv => {
      const name = inv.clientName || "Unknown";
      const client = allClients.find(c => c.id === inv.clientId);
      const color = inv.clientColor || client?.color || "#6B7280";
      const phone = client?.phone || "";
      const ex = map.get(name) || { name, color, phone, invoices: [], total: 0, paidCount: 0, sentCount: 0, draftCount: 0 };
      ex.invoices.push(inv);
      ex.total += inv.totalAmount || 0;
      if (inv.status === "paid") ex.paidCount++;
      else if (inv.status === "sent") ex.sentCount++;
      else ex.draftCount++;
      map.set(name, ex);
    });
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [invoices, allClients]);

  const selectedClientInvoices = useMemo(
    () => allInvoices.filter(i => i.clientName === byClientSelected),
    [allInvoices, byClientSelected]
  );
  const selectedClientObj = byClientSelected ? allClients.find(c => c.name === byClientSelected) : null;

  if (view === "by-client" && byClientSelected) {
    const paid = selectedClientInvoices.filter(i => i.status === "paid").reduce((s, i) => s + (i.totalAmount || 0), 0);
    const total = selectedClientInvoices.reduce((s, i) => s + (i.totalAmount || 0), 0);
    const clientColor = selectedClientObj?.color || clientCards.find(c => c.name === byClientSelected)?.color || "#6B7280";
    const clientPhone = selectedClientObj?.phone || clientCards.find(c => c.name === byClientSelected)?.phone || "";
    return (
      <>
        <div className="mx-4 mt-4 rounded-[20px] bg-card border border-border overflow-hidden px-4 py-4">
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-3">Client contact</p>
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0"
              style={{ backgroundColor: clientColor }}>
              {getInitials(byClientSelected)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[15px] font-semibold text-foreground truncate">{byClientSelected}</p>
              {clientPhone && <p className="text-[13px] text-muted-foreground">{clientPhone}</p>}
            </div>
            <div className="text-right shrink-0">
              <p className="text-[18px] font-bold text-foreground">${total.toFixed(2)}</p>
              <p className="text-[11px] text-green-600 font-medium">${paid.toFixed(2)} collected</p>
            </div>
          </div>
        </div>

        <div className="px-4 mt-4">
          <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">
            Invoices ({selectedClientInvoices.length})
          </p>
          <div className="space-y-2">
            {selectedClientInvoices.map(inv => <InvoiceRow key={inv.id} inv={inv} onClick={() => onSelectInvoice(inv.id)} />)}
          </div>
        </div>
      </>
    );
  }

  if (view === "by-client") {
    return (
      <>
        <SummaryCard icon={FileText} iconColor="#d97706"
          label1="Invoiced" value1={`$${totalAll.toFixed(2)}`}
          label2="Collected" value2={`$${totalPaid.toFixed(2)}`} value2Color="#16a34a" />

        <div className="mx-4 mt-3 flex rounded-[12px] bg-muted p-0.5">
          <button onClick={() => onViewChange("list")}
            className="flex-1 py-1.5 text-[12px] font-semibold rounded-[10px] flex items-center justify-center gap-1.5 text-muted-foreground">
            <FileText className="h-3 w-3" /> All invoices
          </button>
          <button className="flex-1 py-1.5 text-[12px] font-semibold rounded-[10px] flex items-center justify-center gap-1.5 bg-background text-foreground shadow-sm">
            <Users className="h-3 w-3" /> By client
          </button>
        </div>

        <SearchBar value={search} onChange={onSearchChange} placeholder="Search client..." />

        <div className="px-4 mt-3">
          <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">
            Clients ({clientCards.length})
          </p>
          {clientCards.length === 0 ? (
            <div className="rounded-[20px] bg-card border border-border px-4 py-6 text-center text-muted-foreground text-[13px]">No clients match search</div>
          ) : (
            <div className="space-y-2">
              {clientCards.map(c => (
                <button key={c.name} onClick={() => onSelectClient(c.name)}
                  data-testid={`card-invoice-client-${c.name}`}
                  className="w-full rounded-[20px] bg-card border border-border px-4 py-4 flex items-center gap-3 active:bg-muted/50">
                  <div className="w-11 h-11 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0"
                    style={{ backgroundColor: c.color }}>
                    {getInitials(c.name)}
                  </div>
                  <div className="flex-1 min-w-0 text-left">
                    <p className="text-[15px] font-semibold text-foreground truncate">{c.name}</p>
                    {c.phone && <p className="text-[12px] text-muted-foreground">{c.phone}</p>}
                    <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                      {c.paidCount > 0 && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-green-100 text-green-700">{c.paidCount} paid</span>}
                      {c.sentCount > 0 && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700">{c.sentCount} sent</span>}
                      {c.draftCount > 0 && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground">{c.draftCount} draft</span>}
                    </div>
                  </div>
                  <div className="shrink-0 flex items-center gap-2">
                    <p className="text-[16px] font-bold text-foreground">${c.total.toFixed(2)}</p>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </>
    );
  }

  return (
    <>
      <SummaryCard icon={FileText} iconColor="#d97706"
        label1="Invoiced" value1={`$${totalAll.toFixed(2)}`}
        label2="Collected" value2={`$${totalPaid.toFixed(2)}`} value2Color="#16a34a" />

      <div className="mx-4 mt-3 flex rounded-[12px] bg-muted p-0.5">
        <button className="flex-1 py-1.5 text-[12px] font-semibold rounded-[10px] flex items-center justify-center gap-1.5 bg-background text-foreground shadow-sm">
          <FileText className="h-3 w-3" /> All invoices
        </button>
        <button onClick={() => onViewChange("by-client")}
          className="flex-1 py-1.5 text-[12px] font-semibold rounded-[10px] flex items-center justify-center gap-1.5 text-muted-foreground">
          <Users className="h-3 w-3" /> By client
        </button>
      </div>

      <SearchBarWithFilter
        value={search}
        onChange={onSearchChange}
        placeholder="Search client or invoice #..."
        hasActiveFilters={statusFilter !== "all" || clientFilter !== "all"}
        onFilterPress={() => onFilterOpenChange(true)}
      />

      <InvoicesFilterSheet
        open={filterOpen}
        onOpenChange={onFilterOpenChange}
        statusFilter={statusFilter}
        onStatusChange={onStatusChange}
        clientFilter={clientFilter}
        onClientChange={onClientChange}
        clients={clients}
        onReset={onResetFilters}
      />

      <div className="px-4 mt-3">
        <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">Invoices ({invoices.length})</p>
        {invoices.length === 0 ? (
          <div className="rounded-[20px] bg-card border border-border px-4 py-6 text-center text-muted-foreground text-[13px]">No invoices match filters</div>
        ) : (
          <div className="space-y-2">
            {invoices.map(inv => <InvoiceRow key={inv.id} inv={inv} onClick={() => onSelectInvoice(inv.id)} />)}
          </div>
        )}
      </div>
    </>
  );
}
