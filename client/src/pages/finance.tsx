import { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { RideHistory, Client, Driver, Invoice, InvoiceItem, InvoiceBranding, type InvoiceStatus } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmSheet } from "@/components/confirm-sheet";
import {
  ArrowLeft, TrendingUp, FileText, ChevronRight, Check,
  MapPin, Flag, AlertTriangle, Wallet, Search, X,
  Calendar, Users
} from "lucide-react";
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, isWithinInterval } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { shortenAddress } from "@/lib/utils";
import { InvoiceDetailModal } from "@/components/invoice-detail-modal";

type FinanceTab = "earnings" | "payables" | "invoices";
type EarningsView = "overview" | "client-detail";
type PayablesView = "overview" | "driver-detail";
type InvoicesView = "list" | "by-client";
type EarningsPeriod = "this-week" | "this-month" | "custom" | "all";
type InvoiceStatusFilter = "all" | "draft" | "sent" | "paid";
type EarningsStatusFilter = "all" | "paid" | "unpaid" | "no-invoice";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return parts.length >= 2
    ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    : name.slice(0, 2).toUpperCase();
}

export default function FinancePage() {
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<FinanceTab>("earnings");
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

  const [payablesSearch, setPayablesSearch] = useState("");

  const [invoiceSearch, setInvoiceSearch] = useState("");
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState<InvoiceStatusFilter>("all");
  const [invoiceClientFilter, setInvoiceClientFilter] = useState<string>("all");
  const [invoiceByClientSelected, setInvoiceByClientSelected] = useState<string | null>(null);

  const [confirmMarkAllOpen, setConfirmMarkAllOpen] = useState(false);
  const [confirmToggleRideId, setConfirmToggleRideId] = useState<string | null>(null);

  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);

  useEffect(() => { window.scrollTo(0, 0); }, [activeTab, earningsView, payablesView, invoiceByClientSelected]);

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
    mutationFn: ({ id, paid }: { id: string; paid: boolean }) =>
      apiRequest("PATCH", `/api/ride-history/${id}/driver-paid`, { paid }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ride-history"] });
      toast({ title: "Driver pay status updated", variant: "success" });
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
  };

  const handleBack = () => {
    if (invoiceByClientSelected) { setInvoiceByClientSelected(null); return; }
    setEarningsView("overview");
    setPayablesView("overview");
    setSelectedClientId(null);
    setSelectedDriverId(null);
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
      <div className="min-h-screen bg-[#F5F5F7]">
        <div className="bg-background px-4 pt-4 pb-3">
          <Skeleton className="h-7 w-32" />
        </div>
        <div className="px-4 pt-4 space-y-3">
          <Skeleton className="h-24 w-full rounded-[20px]" />
          <Skeleton className="h-10 w-full rounded-[12px]" />
          <Skeleton className="h-16 w-full rounded-[16px]" />
          <Skeleton className="h-16 w-full rounded-[16px]" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F5F7]">
      <div className="bg-background px-4 pt-4 pb-1">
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

      <div className="bg-background">
        <TabBar active={activeTab} onChange={handleTabChange} />
      </div>
      <div className="h-px bg-border" />

      <div className="pb-24">
        {activeTab === "earnings" && earningsView === "overview" && (
          <>
            <SummaryCard icon={TrendingUp} iconColor="#4285F4"
              label1="Total Earned" value1={`$${totalEarned.toFixed(2)}`}
              label2="Outstanding" value2={`$${totalOutstanding.toFixed(2)}`} value2Color="#d97706" />

            <PeriodSelector value={earningsPeriod} onChange={setEarningsPeriod} />
            {earningsPeriod === "custom" && (
              <DateRangeRow from={customFrom} to={customTo} onFromChange={setCustomFrom} onToChange={setCustomTo} />
            )}

            <SearchBar value={earningsSearch} onChange={setEarningsSearch} placeholder="Search client or address..." />

            <div className="mx-4 mt-2 flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {(["all", "paid", "unpaid", "no-invoice"] as const).map(f => (
                <button key={f} onClick={() => setEarningsStatusFilter(f)} data-testid={`filter-earnings-${f}`}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 ${earningsStatusFilter === f ? "bg-[#4285F4] text-white" : "bg-muted text-muted-foreground"}`}>
                  {f === "all" ? "All" : f === "paid" ? "Paid" : f === "unpaid" ? "Invoiced, unpaid" : "No invoice"}
                </button>
              ))}
            </div>

            <div className="px-4 mt-3">
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">
                By Client {earningsRides.length > 0 && <span className="normal-case font-normal">· {earningsRides.length} ride{earningsRides.length !== 1 ? "s" : ""}</span>}
              </p>
              {clientSummaries.length === 0 ? (
                <div className="rounded-[16px] bg-background px-4 py-6 text-center text-muted-foreground text-[13px]">No rides match filters</div>
              ) : (
                <div className="space-y-2">
                  {clientSummaries.map(client => (
                    <button key={client.clientId || client.name}
                      onClick={() => { setSelectedClientId(client.clientId || client.name); setEarningsView("client-detail"); }}
                      data-testid={`card-earnings-client-${client.clientId || client.name}`}
                      className="w-full rounded-[16px] bg-background overflow-hidden flex items-center active:bg-muted/50">
                      <div className="w-1 self-stretch" style={{ backgroundColor: client.color }} />
                      <div className="flex-1 flex items-center justify-between px-4 py-3">
                        <div className="text-left">
                          <p className="text-[14px] font-semibold text-foreground">{client.name}</p>
                          <p className="text-[12px] text-muted-foreground">{client.count} ride{client.count !== 1 ? "s" : ""}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="text-right">
                            <p className="text-[16px] font-bold text-foreground">${client.total.toFixed(2)}</p>
                            {client.outstanding > 0 && <p className="text-[10px] text-amber-600 font-medium">${client.outstanding.toFixed(2)} outstanding</p>}
                          </div>
                          <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                        </div>
                      </div>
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
        onSendInvoice={(toEmail, ccEmail, subject, message, paymentInfo) => { if (selectedInvoiceId) sendInvoiceMutation.mutate({ id: selectedInvoiceId, toEmail, ccEmail, subject, message, paymentInfo }); }}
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

function PeriodSelector({ value, onChange }: { value: EarningsPeriod; onChange: (v: EarningsPeriod) => void }) {
  const options: { key: EarningsPeriod; label: string }[] = [
    { key: "this-week", label: "Week" },
    { key: "this-month", label: "Month" },
    { key: "custom", label: "Custom" },
    { key: "all", label: "All" },
  ];
  return (
    <div className="mx-4 mt-3 flex rounded-[12px] bg-muted p-0.5">
      {options.map(o => (
        <button key={o.key} onClick={() => onChange(o.key)} data-testid={`period-${o.key}`}
          className={`flex-1 py-1.5 text-[12px] font-semibold rounded-[10px] transition-all ${value === o.key ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function DateRangeRow({ from, to, onFromChange, onToChange }: { from: string; to: string; onFromChange: (v: string) => void; onToChange: (v: string) => void }) {
  return (
    <div className="mx-4 mt-2 flex gap-2">
      <div className="flex-1 flex items-center gap-1.5 bg-muted rounded-[10px] px-3 h-[36px]">
        <Calendar className="h-3 w-3 text-muted-foreground shrink-0" />
        <input type="date" value={from} onChange={e => onFromChange(e.target.value)}
          className="flex-1 bg-transparent text-[12px] text-foreground outline-none" data-testid="input-date-from" />
      </div>
      <span className="text-[12px] text-muted-foreground self-center">–</span>
      <div className="flex-1 flex items-center gap-1.5 bg-muted rounded-[10px] px-3 h-[36px]">
        <Calendar className="h-3 w-3 text-muted-foreground shrink-0" />
        <input type="date" value={to} onChange={e => onToChange(e.target.value)}
          className="flex-1 bg-transparent text-[12px] text-foreground outline-none" data-testid="input-date-to" />
      </div>
    </div>
  );
}

function SummaryCard({ icon: Icon, iconColor, label1, value1, label2, value2, value2Color }: {
  icon: typeof TrendingUp; iconColor: string; label1: string; value1: string; label2: string; value2: string; value2Color?: string;
}) {
  return (
    <div className="mx-4 mt-4 rounded-[20px] bg-background overflow-hidden">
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

function RideCard({ ride, showInvoiceStatus, showPayStatus, rideInvoiceStatus, onTogglePaid, onCreateInvoice, createInvoiceLoading }: {
  ride: RideHistory;
  showInvoiceStatus?: boolean;
  showPayStatus?: boolean;
  rideInvoiceStatus?: Record<string, { invoiceId: string; invoiceNumber: string; status: string }>;
  onTogglePaid?: (id: string) => void;
  onCreateInvoice?: (ride: RideHistory) => void;
  createInvoiceLoading?: boolean;
}) {
  const date = format(new Date(ride.completedAt), "MMM d");
  const clientColor = "#6B7280";
  const inv = rideInvoiceStatus?.[ride.id];
  const invStatus = inv?.status;

  const getInvoiceStatusPill = () => {
    if (!inv) return { className: "bg-muted text-muted-foreground", label: "No invoice" };
    if (invStatus === "paid") return { className: "bg-green-100 text-green-700", label: "Paid" };
    if (invStatus === "sent") return { className: "bg-blue-100 text-blue-700", label: "Sent" };
    return { className: "bg-muted text-muted-foreground", label: "Draft" };
  };

  return (
    <div className="rounded-[16px] bg-background overflow-hidden flex" data-testid={`card-ride-${ride.id}`}>
      <div className="w-1 self-stretch" style={{ backgroundColor: clientColor }} />
      <div className="flex-1 px-3 py-3">
        <div className="flex items-start justify-between mb-1.5">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-0.5">
              <MapPin className="h-3 w-3 text-green-500 shrink-0" />
              <p className="text-[12px] text-muted-foreground truncate">{shortenAddress(ride.fromAddress)}</p>
            </div>
            <div className="flex items-center gap-1.5">
              <Flag className="h-3 w-3 text-muted-foreground shrink-0" />
              <p className="text-[12px] text-muted-foreground truncate">{shortenAddress(ride.toAddress)}</p>
            </div>
          </div>
          <div className="text-right shrink-0 ml-2">
            <p className="text-[15px] font-bold text-foreground">${(ride.price || 0).toFixed(2)}</p>
            {ride.duration && <p className="text-[10px] text-muted-foreground">{ride.duration} min</p>}
          </div>
        </div>
        <div className="flex items-center justify-between">
          <p className="text-[10px] text-muted-foreground">{date}{ride.driverName ? ` · ${ride.driverName}` : ""}</p>
          <div className="flex items-center gap-1.5">
            {showInvoiceStatus && (() => {
              const pill = getInvoiceStatusPill();
              return (
                <>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${pill.className}`}>
                    {pill.label}
                  </span>
                  {!inv && onCreateInvoice && (
                    <button onClick={() => onCreateInvoice(ride)} disabled={createInvoiceLoading}
                      data-testid={`button-create-invoice-${ride.id}`}
                      className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 active:bg-amber-200 disabled:opacity-50">
                      + Invoice
                    </button>
                  )}
                </>
              );
            })()}
            {showPayStatus && (
              <button onClick={() => onTogglePaid?.(ride.id)}
                data-testid={`button-toggle-paid-${ride.id}`}
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full transition-colors ${ride.driverPaid ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}>
                {ride.driverPaid ? "Paid" : "Unpaid"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ClientDetail({ clientData, rides, rideInvoiceStatus, onCreateInvoice, createInvoiceLoading }: {
  clientData: { clientId: string | null; name: string; color: string; phone: string; total: number; count: number };
  rides: RideHistory[];
  rideInvoiceStatus: Record<string, { invoiceId: string; invoiceNumber: string; status: string }>;
  onCreateInvoice: (ride: RideHistory) => void;
  createInvoiceLoading: boolean;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "paid" | "unpaid" | "no-invoice">("all");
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
  return (
    <>
      <div className="mx-4 mt-4 rounded-[20px] bg-background overflow-hidden">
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
      <div className="px-4 mt-3">
        <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">Rides ({filtered.length})</p>
        {filtered.length === 0 ? (
          <div className="rounded-[16px] bg-background px-4 py-6 text-center text-muted-foreground text-[13px]">No rides match filters</div>
        ) : (
          <div className="space-y-2">
            {filtered.map(r => (
              <RideCard key={r.id} ride={r} showInvoiceStatus rideInvoiceStatus={rideInvoiceStatus}
                onCreateInvoice={onCreateInvoice} createInvoiceLoading={createInvoiceLoading} />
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
        <div className="mx-4 mt-3 rounded-[14px] bg-amber-50 border border-amber-200 px-3 py-2.5 flex items-center gap-2">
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
          <div className="rounded-[16px] bg-background px-4 py-6 text-center text-muted-foreground text-[13px]">No drivers match search</div>
        ) : (
          <div className="space-y-2">
            {driverSummaries.map(driver => (
              <div key={driver.driverId} className="rounded-[16px] bg-background overflow-hidden" data-testid={`card-driver-${driver.driverId}`}>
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

function DriverDetail({ driverData, rides, onTogglePaid, onMarkAllPaid }: {
  driverData: { driverId: string; name: string; color: string; initials: string; owed: number; paid: number; count: number; unpaidCount: number };
  rides: RideHistory[];
  onTogglePaid: (id: string) => void;
  onMarkAllPaid: () => void;
}) {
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
      <div className="mx-4 mt-4 rounded-[20px] bg-background overflow-hidden">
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
          <div className="rounded-[16px] bg-background px-4 py-6 text-center text-muted-foreground text-[13px]">No rides match filters</div>
        ) : (
          <div className="space-y-2">{filtered.map(r => <RideCard key={r.id} ride={r} showPayStatus onTogglePaid={onTogglePaid} />)}</div>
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
    <button onClick={onClick} className="w-full rounded-[16px] bg-background overflow-hidden flex items-center active:bg-muted/50" data-testid={`card-invoice-${inv.id}`}>
      <div className="w-1 self-stretch" style={{ backgroundColor: inv.clientColor || "#6B7280" }} />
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

function InvoicesTab({ invoices, allInvoices, view, onViewChange, search, onSearchChange, statusFilter, onStatusChange, clientFilter, onClientChange, clients, allClients, byClientSelected, onSelectClient, onSelectInvoice }: {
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
        <div className="mx-4 mt-4 rounded-[20px] bg-background overflow-hidden px-4 py-4">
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
            <div className="rounded-[16px] bg-background px-4 py-6 text-center text-muted-foreground text-[13px]">No clients match search</div>
          ) : (
            <div className="space-y-2">
              {clientCards.map(c => (
                <button key={c.name} onClick={() => onSelectClient(c.name)}
                  data-testid={`card-invoice-client-${c.name}`}
                  className="w-full rounded-[20px] bg-background px-4 py-4 flex items-center gap-3 active:bg-muted/50">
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

      <SearchBar value={search} onChange={onSearchChange} placeholder="Search client or invoice #..." />

      <div className="mx-4 mt-2 flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {(["all", "draft", "sent", "paid"] as const).map(f => (
          <button key={f} onClick={() => onStatusChange(f)} data-testid={`filter-invoice-${f}`}
            className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 ${statusFilter === f ? "bg-[#d97706] text-white" : "bg-muted text-muted-foreground"}`}>
            {f === "all" ? "All" : f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      <div className="mx-4 mt-1.5 flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
        <button onClick={() => onClientChange("all")}
          className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 ${clientFilter === "all" ? "bg-foreground text-background" : "bg-muted text-muted-foreground"}`}>
          All clients
        </button>
        {clients.map(c => (
          <button key={c} onClick={() => onClientChange(c)}
            className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 ${clientFilter === c ? "bg-foreground text-background" : "bg-muted text-muted-foreground"}`}>
            {c.split(" ")[0]}
          </button>
        ))}
      </div>

      <div className="px-4 mt-3">
        <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">Invoices ({invoices.length})</p>
        {invoices.length === 0 ? (
          <div className="rounded-[16px] bg-background px-4 py-6 text-center text-muted-foreground text-[13px]">No invoices match filters</div>
        ) : (
          <div className="space-y-2">
            {invoices.map(inv => <InvoiceRow key={inv.id} inv={inv} onClick={() => onSelectInvoice(inv.id)} />)}
          </div>
        )}
      </div>
    </>
  );
}
