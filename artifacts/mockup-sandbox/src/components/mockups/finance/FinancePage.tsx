import { useState, useMemo } from "react";
import {
  ArrowLeft, TrendingUp, FileText, ChevronRight, Check,
  MapPin, Flag, AlertTriangle, Wallet, Search, X,
  Calendar, ChevronDown, Users
} from "lucide-react";

type FinanceTab = "earnings" | "payables" | "invoices";
type EarningsView = "overview" | "client-detail";
type PayablesView = "overview" | "driver-detail";
type InvoicesView = "list" | "by-client";
type EarningsPeriod = "this-week" | "this-month" | "custom" | "all";
type InvoiceStatusFilter = "all" | "draft" | "sent" | "paid";

interface MockClient {
  name: string;
  color: string;
  phone: string;
}

interface MockRide {
  id: string;
  fromAddress: string;
  toAddress: string;
  completedAt: string;
  price: number;
  duration: number;
  clientName: string;
  clientColor: string;
  driverName?: string;
  driverId?: string;
  driverPaid: boolean;
  hasInvoice: boolean;
  invoicePaid: boolean;
}

interface MockInvoice {
  id: string;
  invoiceNumber: string;
  clientName: string;
  clientColor: string;
  total: number;
  itemCount: number;
  status: "draft" | "sent" | "paid";
  createdAt: string;
}

const ALL_RIDES: MockRide[] = [
  { id: "r1", fromAddress: "123 Maple St, Brooklyn", toAddress: "PS 321, Park Slope", completedAt: "2026-03-16T08:30:00", price: 42.50, duration: 32, clientName: "Sarah Miller", clientColor: "#3B82F6", driverName: "Marcus A.", driverId: "d1", driverPaid: false, hasInvoice: true, invoicePaid: true },
  { id: "r2", fromAddress: "456 Oak Ave, Manhattan", toAddress: "Central Park West", completedAt: "2026-03-15T09:00:00", price: 38.00, duration: 28, clientName: "Sarah Miller", clientColor: "#3B82F6", driverName: "Marcus A.", driverId: "d1", driverPaid: false, hasInvoice: true, invoicePaid: false },
  { id: "r3", fromAddress: "789 Pine Rd, Queens", toAddress: "JFK Terminal 4", completedAt: "2026-03-14T07:15:00", price: 65.00, duration: 45, clientName: "David Cohen", clientColor: "#10B981", driverName: "James D.", driverId: "d2", driverPaid: true, hasInvoice: false, invoicePaid: false },
  { id: "r4", fromAddress: "321 Elm St, Bronx", toAddress: "Yankee Stadium", completedAt: "2026-03-13T16:00:00", price: 28.00, duration: 20, clientName: "David Cohen", clientColor: "#10B981", driverName: "James D.", driverId: "d2", driverPaid: false, hasInvoice: true, invoicePaid: true },
  { id: "r5", fromAddress: "55 Water St, FiDi", toAddress: "Brooklyn Bridge Park", completedAt: "2026-03-12T10:30:00", price: 22.50, duration: 15, clientName: "Lisa Chen", clientColor: "#F59E0B", hasInvoice: false, invoicePaid: false, driverPaid: false },
  { id: "r6", fromAddress: "100 Broadway, Manhattan", toAddress: "LaGuardia Airport", completedAt: "2026-03-11T14:00:00", price: 55.00, duration: 40, clientName: "Lisa Chen", clientColor: "#F59E0B", driverName: "Rachel K.", driverId: "d3", driverPaid: false, hasInvoice: true, invoicePaid: false },
  { id: "r7", fromAddress: "220 Park Ave, Midtown", toAddress: "Penn Station", completedAt: "2026-03-08T07:45:00", price: 31.00, duration: 22, clientName: "Sarah Miller", clientColor: "#3B82F6", hasInvoice: true, invoicePaid: true, driverPaid: false },
  { id: "r8", fromAddress: "88 Colin Dr, Monsey", toAddress: "Newark Airport", completedAt: "2026-03-07T06:00:00", price: 78.00, duration: 55, clientName: "David Cohen", clientColor: "#10B981", driverName: "Marcus A.", driverId: "d1", driverPaid: false, hasInvoice: false, invoicePaid: false },
];

const ALL_INVOICES: MockInvoice[] = [
  { id: "inv1", invoiceNumber: "INV-001", clientName: "Sarah Miller", clientColor: "#3B82F6", total: 80.50, itemCount: 2, status: "paid", createdAt: "2026-03-10" },
  { id: "inv2", invoiceNumber: "INV-002", clientName: "David Cohen", clientColor: "#10B981", total: 28.00, itemCount: 1, status: "sent", createdAt: "2026-03-12" },
  { id: "inv3", invoiceNumber: "INV-003", clientName: "Lisa Chen", clientColor: "#F59E0B", total: 55.00, itemCount: 1, status: "draft", createdAt: "2026-03-14" },
  { id: "inv4", invoiceNumber: "INV-004", clientName: "Sarah Miller", clientColor: "#3B82F6", total: 31.00, itemCount: 1, status: "paid", createdAt: "2026-03-08" },
  { id: "inv5", invoiceNumber: "INV-005", clientName: "David Cohen", clientColor: "#10B981", total: 65.00, itemCount: 1, status: "sent", createdAt: "2026-03-16" },
];

const DRIVER_COLORS: Record<string, string> = { d1: "#3B82F6", d2: "#10B981", d3: "#F59E0B" };
const DRIVER_INITIALS: Record<string, string> = { d1: "MA", d2: "JD", d3: "RK" };

const CLIENT_DATA: Record<string, MockClient> = {
  "Sarah Miller": { name: "Sarah Miller", color: "#3B82F6", phone: "917 555 0101" },
  "David Cohen":  { name: "David Cohen",  color: "#10B981", phone: "347 555 0202" },
  "Lisa Chen":    { name: "Lisa Chen",    color: "#F59E0B", phone: "646 555 0303" },
};

function shortenAddr(addr: string): string {
  return addr.split(",")[0].trim();
}

function parseDate(str: string): Date { return new Date(str); }

function isWithinPeriod(dateStr: string, period: EarningsPeriod, customFrom: string, customTo: string): boolean {
  const d = parseDate(dateStr);
  const now = new Date();
  if (period === "all") return true;
  if (period === "this-week") {
    const weekStart = new Date(now); weekStart.setDate(now.getDate() - now.getDay()); weekStart.setHours(0,0,0,0);
    const weekEnd = new Date(weekStart); weekEnd.setDate(weekStart.getDate() + 6); weekEnd.setHours(23,59,59,999);
    return d >= weekStart && d <= weekEnd;
  }
  if (period === "this-month") {
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }
  if (period === "custom") {
    const from = customFrom ? new Date(customFrom + "T00:00:00") : null;
    const to = customTo ? new Date(customTo + "T23:59:59") : null;
    if (from && d < from) return false;
    if (to && d > to) return false;
    return true;
  }
  return true;
}

function TabBar({ active, onChange }: { active: FinanceTab; onChange: (t: FinanceTab) => void }) {
  const tabs: { key: FinanceTab; label: string; color: string }[] = [
    { key: "earnings", label: "Earnings", color: "#4285F4" },
    { key: "payables", label: "Payables", color: "#16a34a" },
    { key: "invoices", label: "Invoices", color: "#d97706" },
  ];
  return (
    <div className="flex gap-1.5 px-4 pt-3 pb-2">
      {tabs.map((t) => (
        <button key={t.key} onClick={() => onChange(t.key)}
          className="flex-1 py-2 rounded-full text-[13px] font-semibold transition-all"
          style={active === t.key ? { backgroundColor: t.color, color: "#fff" } : { backgroundColor: "#252838", color: "#fff" }}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

function SearchBar({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="mx-4 mt-3 flex items-center gap-2 bg-black/5 rounded-[12px] px-3 h-[40px]">
      <Search className="h-3.5 w-3.5 text-black/30 shrink-0" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder || "Search…"}
        className="flex-1 bg-transparent text-[13px] outline-none text-black placeholder:text-black/30"
      />
      {value && (
        <button onClick={() => onChange("")} className="text-black/30 active:text-black/60">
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
    <div className="mx-4 mt-3 flex rounded-[12px] bg-black/5 p-0.5">
      {options.map((o) => (
        <button key={o.key} onClick={() => onChange(o.key)}
          className={`flex-1 py-1.5 text-[12px] font-semibold rounded-[10px] transition-all ${value === o.key ? "bg-white text-black shadow-sm" : "text-black/40"}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function DateRangeRow({ from, to, onFromChange, onToChange }: { from: string; to: string; onFromChange: (v: string) => void; onToChange: (v: string) => void }) {
  return (
    <div className="mx-4 mt-2 flex gap-2">
      <div className="flex-1 flex items-center gap-1.5 bg-black/5 rounded-[10px] px-3 h-[36px]">
        <Calendar className="h-3 w-3 text-black/30 shrink-0" />
        <input type="date" value={from} onChange={(e) => onFromChange(e.target.value)}
          className="flex-1 bg-transparent text-[12px] text-black outline-none" />
      </div>
      <span className="text-[12px] text-black/30 self-center">–</span>
      <div className="flex-1 flex items-center gap-1.5 bg-black/5 rounded-[10px] px-3 h-[36px]">
        <Calendar className="h-3 w-3 text-black/30 shrink-0" />
        <input type="date" value={to} onChange={(e) => onToChange(e.target.value)}
          className="flex-1 bg-transparent text-[12px] text-black outline-none" />
      </div>
    </div>
  );
}

function ConfirmOverlay({ title, message, onConfirm, onCancel }: { title: string; message: string; onConfirm: () => void; onCancel: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onCancel} />
      <div className="relative w-full max-w-[390px] bg-white rounded-t-[24px] p-5 pb-8">
        <div className="flex justify-center mb-4"><div className="w-10 h-1 rounded-full bg-black/15" /></div>
        <h3 className="text-[17px] font-bold text-black mb-1">{title}</h3>
        <p className="text-[14px] text-black/60 mb-5">{message}</p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 h-[48px] rounded-[14px] border border-black/10 text-[14px] font-semibold text-black active:bg-black/5">Cancel</button>
          <button onClick={onConfirm} className="flex-1 h-[48px] rounded-[14px] bg-[#16a34a] text-white text-[14px] font-semibold active:opacity-80">Confirm</button>
        </div>
      </div>
    </div>
  );
}

function SummaryCard({ icon: Icon, iconColor, label1, value1, label2, value2, value2Color }: {
  icon: typeof TrendingUp; iconColor: string; label1: string; value1: string; label2: string; value2: string; value2Color?: string;
}) {
  return (
    <div className="mx-4 mt-4 rounded-[20px] bg-white overflow-hidden">
      <div className="grid grid-cols-2 divide-x divide-black/6">
        <div className="px-4 py-4">
          <div className="flex items-center gap-1.5 mb-1">
            <Icon className="h-3.5 w-3.5" style={{ color: iconColor }} />
            <p className="text-[10px] font-semibold text-black/40 uppercase tracking-wide">{label1}</p>
          </div>
          <p className="text-[24px] font-bold text-black leading-tight">{value1}</p>
        </div>
        <div className="px-4 py-4">
          <p className="text-[10px] font-semibold text-black/40 uppercase tracking-wide mb-1">{label2}</p>
          <p className="text-[24px] font-bold leading-tight" style={{ color: value2Color || "#000" }}>{value2}</p>
        </div>
      </div>
    </div>
  );
}

function RideCard({ ride, showInvoiceStatus, showPayStatus, onTogglePaid }: {
  ride: MockRide; showInvoiceStatus?: boolean; showPayStatus?: boolean; onTogglePaid?: (id: string) => void;
}) {
  const date = parseDate(ride.completedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return (
    <div className="rounded-[16px] bg-white overflow-hidden flex">
      <div className="w-1 self-stretch" style={{ backgroundColor: ride.clientColor }} />
      <div className="flex-1 px-3 py-3">
        <div className="flex items-start justify-between mb-1.5">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-0.5">
              <MapPin className="h-3 w-3 text-green-500 shrink-0" />
              <p className="text-[12px] text-black/60 truncate">{shortenAddr(ride.fromAddress)}</p>
            </div>
            <div className="flex items-center gap-1.5">
              <Flag className="h-3 w-3 text-black/40 shrink-0" />
              <p className="text-[12px] text-black/60 truncate">{shortenAddr(ride.toAddress)}</p>
            </div>
          </div>
          <div className="text-right shrink-0 ml-2">
            <p className="text-[15px] font-bold text-black">${ride.price.toFixed(2)}</p>
            <p className="text-[10px] text-black/40">{ride.duration} min</p>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <p className="text-[10px] text-black/40">{date}{ride.driverName ? ` · ${ride.driverName}` : ""}</p>
          <div className="flex items-center gap-1.5">
            {showInvoiceStatus && (
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${ride.invoicePaid ? "bg-green-100 text-green-700" : ride.hasInvoice ? "bg-blue-100 text-blue-700" : "bg-black/5 text-black/40"}`}>
                {ride.invoicePaid ? "Paid" : ride.hasInvoice ? "Invoiced" : "No invoice"}
              </span>
            )}
            {showPayStatus && (
              <button onClick={() => onTogglePaid?.(ride.id)}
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

export function FinancePage() {
  const [activeTab, setActiveTab] = useState<FinanceTab>("earnings");
  const [earningsView, setEarningsView] = useState<EarningsView>("overview");
  const [payablesView, setPayablesView] = useState<PayablesView>("overview");
  const [invoicesView, setInvoicesView] = useState<InvoicesView>("list");
  const [selectedClientName, setSelectedClientName] = useState<string | null>(null);
  const [selectedDriverId, setSelectedDriverId] = useState<string | null>(null);
  const [rides, setRides] = useState(ALL_RIDES);
  const [confirmMarkAll, setConfirmMarkAll] = useState(false);

  // Earnings filters
  const [earningsPeriod, setEarningsPeriod] = useState<EarningsPeriod>("this-month");
  const [earningsSearch, setEarningsSearch] = useState("");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [earningsStatusFilter, setEarningsStatusFilter] = useState<"all" | "paid" | "unpaid" | "no-invoice">("all");

  // Payables filters
  const [payablesSearch, setPayablesSearch] = useState("");

  // Invoice filters
  const [invoiceSearch, setInvoiceSearch] = useState("");
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState<InvoiceStatusFilter>("all");
  const [invoiceClientFilter, setInvoiceClientFilter] = useState<string>("all");
  const [invoiceByClientSelected, setInvoiceByClientSelected] = useState<string | null>(null);

  const toggleDriverPaid = (rideId: string) => {
    setRides((prev) => prev.map((r) => (r.id === rideId ? { ...r, driverPaid: !r.driverPaid } : r)));
  };

  const markAllPaidForDriver = (driverId: string) => {
    setRides((prev) => prev.map((r) => (r.driverId === driverId ? { ...r, driverPaid: true } : r)));
    setConfirmMarkAll(false);
  };

  // Earnings filtered rides
  const earningsRides = useMemo(() => {
    let filtered = rides.filter((r) => isWithinPeriod(r.completedAt, earningsPeriod, customFrom, customTo));
    if (earningsSearch) {
      const q = earningsSearch.toLowerCase();
      filtered = filtered.filter((r) =>
        r.clientName.toLowerCase().includes(q) ||
        r.fromAddress.toLowerCase().includes(q) ||
        r.toAddress.toLowerCase().includes(q)
      );
    }
    if (earningsStatusFilter === "paid") filtered = filtered.filter((r) => r.invoicePaid);
    if (earningsStatusFilter === "unpaid") filtered = filtered.filter((r) => r.hasInvoice && !r.invoicePaid);
    if (earningsStatusFilter === "no-invoice") filtered = filtered.filter((r) => !r.hasInvoice);
    return filtered;
  }, [rides, earningsPeriod, customFrom, customTo, earningsSearch, earningsStatusFilter]);

  const clientSummaries = useMemo(() => {
    const map = new Map<string, { name: string; color: string; total: number; outstanding: number; count: number }>();
    earningsRides.forEach((r) => {
      const ex = map.get(r.clientName) || { name: r.clientName, color: r.clientColor, total: 0, outstanding: 0, count: 0 };
      ex.total += r.price;
      if (!r.invoicePaid) ex.outstanding += r.price;
      ex.count++;
      map.set(r.clientName, ex);
    });
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [earningsRides]);

  const totalEarned = useMemo(() => earningsRides.reduce((s, r) => s + r.price, 0), [earningsRides]);
  const totalOutstanding = useMemo(() => earningsRides.filter((r) => !r.invoicePaid).reduce((s, r) => s + r.price, 0), [earningsRides]);

  // Payables
  const driverRides = useMemo(() => rides.filter((r) => r.driverId), [rides]);
  const driverSummaries = useMemo(() => {
    const map = new Map<string, { driverId: string; name: string; color: string; initials: string; owed: number; paid: number; count: number; unpaidCount: number }>();
    driverRides.forEach((r) => {
      if (!r.driverId || !r.driverName) return;
      const ex = map.get(r.driverId) || { driverId: r.driverId, name: r.driverName, color: DRIVER_COLORS[r.driverId] || "#6B7280", initials: DRIVER_INITIALS[r.driverId] || "??", owed: 0, paid: 0, count: 0, unpaidCount: 0 };
      ex.count++;
      if (r.driverPaid) { ex.paid += r.price; } else { ex.owed += r.price; ex.unpaidCount++; }
      map.set(r.driverId, ex);
    });
    return Array.from(map.values()).sort((a, b) => b.owed - a.owed);
  }, [driverRides]);

  const filteredDriverSummaries = useMemo(() => {
    if (!payablesSearch) return driverSummaries;
    const q = payablesSearch.toLowerCase();
    return driverSummaries.filter((d) => d.name.toLowerCase().includes(q));
  }, [driverSummaries, payablesSearch]);

  const totalOwed = useMemo(() => driverSummaries.reduce((s, d) => s + d.owed, 0), [driverSummaries]);
  const totalPaidDrivers = useMemo(() => driverSummaries.reduce((s, d) => s + d.paid, 0), [driverSummaries]);

  const selectedClientRides = useMemo(() => earningsRides.filter((r) => r.clientName === selectedClientName), [earningsRides, selectedClientName]);
  const selectedDriverRides = useMemo(() => rides.filter((r) => r.driverId === selectedDriverId), [rides, selectedDriverId]);
  const selectedDriverData = useMemo(() => driverSummaries.find((d) => d.driverId === selectedDriverId), [driverSummaries, selectedDriverId]);

  // Invoices
  const invoiceClients = useMemo(() => Array.from(new Set(ALL_INVOICES.map((i) => i.clientName))), []);
  const filteredInvoices = useMemo(() => {
    let f = ALL_INVOICES;
    if (invoiceStatusFilter !== "all") f = f.filter((i) => i.status === invoiceStatusFilter);
    if (invoiceClientFilter !== "all") f = f.filter((i) => i.clientName === invoiceClientFilter);
    if (invoiceSearch) {
      const q = invoiceSearch.toLowerCase();
      f = f.filter((i) => i.clientName.toLowerCase().includes(q) || i.invoiceNumber.toLowerCase().includes(q));
    }
    return f;
  }, [invoiceStatusFilter, invoiceClientFilter, invoiceSearch]);

  const handleTabChange = (t: FinanceTab) => {
    setActiveTab(t);
    setEarningsView("overview");
    setPayablesView("overview");
    setSelectedClientName(null);
    setSelectedDriverId(null);
    setInvoiceByClientSelected(null);
  };

  const handleBack = () => {
    if (invoiceByClientSelected) { setInvoiceByClientSelected(null); return; }
    setEarningsView("overview");
    setPayablesView("overview");
    setSelectedClientName(null);
    setSelectedDriverId(null);
  };

  const showBack = earningsView === "client-detail" || payablesView === "driver-detail" || !!invoiceByClientSelected;
  const pageTitle = earningsView === "client-detail" && selectedClientName
    ? selectedClientName
    : payablesView === "driver-detail" && selectedDriverData
    ? selectedDriverData.name
    : invoiceByClientSelected
    ? invoiceByClientSelected
    : "Finance";

  return (
    <div className="min-h-screen bg-[#F0F0F0] flex justify-center font-['Inter']">
      <div className="w-full max-w-[390px] bg-[#F5F5F7] min-h-screen relative">

        {/* Header */}
        <div className="bg-white px-4 pt-4 pb-1">
          <div className="flex items-center gap-3 mb-1">
            {showBack && (
              <button onClick={handleBack}
                className="w-8 h-8 rounded-full bg-black/5 flex items-center justify-center active:bg-black/10">
                <ArrowLeft className="h-4 w-4 text-black" />
              </button>
            )}
            <h1 className="text-[22px] font-bold text-black tracking-tight">{pageTitle}</h1>
          </div>
        </div>

        <div className="bg-white">
          <TabBar active={activeTab} onChange={handleTabChange} />
        </div>
        <div className="h-px bg-black/6" />

        <div className="pb-24">
          {/* ── EARNINGS ── */}
          {activeTab === "earnings" && earningsView === "overview" && (
            <>
              <SummaryCard icon={TrendingUp} iconColor="#4285F4"
                label1="Total Earned" value1={`$${totalEarned.toFixed(2)}`}
                label2="Outstanding" value2={`$${totalOutstanding.toFixed(2)}`} value2Color="#d97706" />

              <PeriodSelector value={earningsPeriod} onChange={setEarningsPeriod} />
              {earningsPeriod === "custom" && (
                <DateRangeRow from={customFrom} to={customTo} onFromChange={setCustomFrom} onToChange={setCustomTo} />
              )}

              <SearchBar value={earningsSearch} onChange={setEarningsSearch} placeholder="Search client or address…" />

              {/* Status filter chips */}
              <div className="mx-4 mt-2 flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                {(["all", "paid", "unpaid", "no-invoice"] as const).map((f) => (
                  <button key={f} onClick={() => setEarningsStatusFilter(f)}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 ${earningsStatusFilter === f ? "bg-[#4285F4] text-white" : "bg-black/5 text-black/50"}`}>
                    {f === "all" ? "All" : f === "paid" ? "Paid" : f === "unpaid" ? "Invoiced, unpaid" : "No invoice"}
                  </button>
                ))}
              </div>

              <div className="px-4 mt-3">
                <p className="text-[11px] font-semibold text-black/40 uppercase tracking-widest mb-2">
                  By Client {earningsRides.length > 0 && <span className="normal-case font-normal">· {earningsRides.length} ride{earningsRides.length !== 1 ? "s" : ""}</span>}
                </p>
                {clientSummaries.length === 0 ? (
                  <div className="rounded-[16px] bg-white px-4 py-6 text-center text-black/30 text-[13px]">No rides match filters</div>
                ) : (
                  <div className="space-y-2">
                    {clientSummaries.map((client) => (
                      <button key={client.name} onClick={() => { setSelectedClientName(client.name); setEarningsView("client-detail"); }}
                        className="w-full rounded-[16px] bg-white overflow-hidden flex items-center active:bg-black/[0.02]">
                        <div className="w-1 self-stretch" style={{ backgroundColor: client.color }} />
                        <div className="flex-1 flex items-center justify-between px-4 py-3">
                          <div className="text-left">
                            <p className="text-[14px] font-semibold text-black">{client.name}</p>
                            <p className="text-[12px] text-black/40">{client.count} ride{client.count !== 1 ? "s" : ""}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="text-right">
                              <p className="text-[16px] font-bold text-black">${client.total.toFixed(2)}</p>
                              {client.outstanding > 0 && <p className="text-[11px] font-medium text-amber-600">${client.outstanding.toFixed(2)} unpaid</p>}
                            </div>
                            <ChevronRight className="h-4 w-4 text-black/20" />
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === "earnings" && earningsView === "client-detail" && selectedClientName && (
            <ClientDetail clientName={selectedClientName} rides={selectedClientRides}
              clientColor={selectedClientRides[0]?.clientColor || "#6B7280"} />
          )}

          {/* ── PAYABLES ── */}
          {activeTab === "payables" && payablesView === "overview" && (
            <PayablesOverview totalOwed={totalOwed} totalPaid={totalPaidDrivers}
              driverSummaries={filteredDriverSummaries}
              search={payablesSearch} onSearchChange={setPayablesSearch}
              onSelectDriver={(id) => { setSelectedDriverId(id); setPayablesView("driver-detail"); }}
              onMarkDriverPaid={markAllPaidForDriver} />
          )}

          {activeTab === "payables" && payablesView === "driver-detail" && selectedDriverId && selectedDriverData && (
            <DriverDetail driverData={selectedDriverData} rides={selectedDriverRides}
              onTogglePaid={toggleDriverPaid} onMarkAllPaid={() => setConfirmMarkAll(true)} />
          )}

          {/* ── INVOICES ── */}
          {activeTab === "invoices" && (
            <InvoicesTab invoices={filteredInvoices} allInvoices={ALL_INVOICES}
              view={invoicesView} onViewChange={(v) => { setInvoicesView(v); setInvoiceByClientSelected(null); }}
              search={invoiceSearch} onSearchChange={setInvoiceSearch}
              statusFilter={invoiceStatusFilter} onStatusChange={setInvoiceStatusFilter}
              clientFilter={invoiceClientFilter} onClientChange={setInvoiceClientFilter}
              clients={invoiceClients}
              byClientSelected={invoiceByClientSelected}
              onSelectClient={setInvoiceByClientSelected} />
          )}
        </div>

        {confirmMarkAll && selectedDriverId && selectedDriverData && (
          <ConfirmOverlay
            title="Mark all as paid?"
            message={`Mark ${selectedDriverData.unpaidCount} ride${selectedDriverData.unpaidCount !== 1 ? "s" : ""} for ${selectedDriverData.name} as paid ($${selectedDriverData.owed.toFixed(2)} total).`}
            onConfirm={() => markAllPaidForDriver(selectedDriverId)}
            onCancel={() => setConfirmMarkAll(false)} />
        )}
      </div>
    </div>
  );
}

// ─── Client detail ─────────────────────────────────────────────────────────
function ClientDetail({ clientName, rides, clientColor }: { clientName: string; rides: MockRide[]; clientColor: string }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "paid" | "unpaid" | "no-invoice">("all");
  const filtered = useMemo(() => {
    let f = rides;
    if (search) { const q = search.toLowerCase(); f = f.filter((r) => r.fromAddress.toLowerCase().includes(q) || r.toAddress.toLowerCase().includes(q)); }
    if (statusFilter === "paid") f = f.filter((r) => r.invoicePaid);
    if (statusFilter === "unpaid") f = f.filter((r) => r.hasInvoice && !r.invoicePaid);
    if (statusFilter === "no-invoice") f = f.filter((r) => !r.hasInvoice);
    return f;
  }, [rides, search, statusFilter]);
  const total = filtered.reduce((s, r) => s + r.price, 0);
  return (
    <>
      <div className="mx-4 mt-4 rounded-[20px] bg-white overflow-hidden">
        <div className="px-4 py-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold" style={{ backgroundColor: clientColor }}>
            {clientName.split(" ").map((n) => n[0]).join("")}
          </div>
          <div className="flex-1">
            <p className="text-[16px] font-bold text-black">{clientName}</p>
            <p className="text-[12px] text-black/40">{rides.length} ride{rides.length !== 1 ? "s" : ""} total</p>
          </div>
          <p className="text-[20px] font-bold text-black">${total.toFixed(2)}</p>
        </div>
      </div>
      <SearchBar value={search} onChange={setSearch} placeholder="Search address…" />
      <div className="mx-4 mt-2 flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {(["all", "paid", "unpaid", "no-invoice"] as const).map((f) => (
          <button key={f} onClick={() => setStatusFilter(f)}
            className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 ${statusFilter === f ? "bg-[#4285F4] text-white" : "bg-black/5 text-black/50"}`}>
            {f === "all" ? "All" : f === "paid" ? "Paid" : f === "unpaid" ? "Invoiced, unpaid" : "No invoice"}
          </button>
        ))}
      </div>
      <div className="px-4 mt-3">
        <p className="text-[11px] font-semibold text-black/40 uppercase tracking-widest mb-2">Rides ({filtered.length})</p>
        {filtered.length === 0 ? (
          <div className="rounded-[16px] bg-white px-4 py-6 text-center text-black/30 text-[13px]">No rides match filters</div>
        ) : (
          <div className="space-y-2">{filtered.map((r) => <RideCard key={r.id} ride={r} showInvoiceStatus />)}</div>
        )}
      </div>
    </>
  );
}

// ─── Payables overview ─────────────────────────────────────────────────────
function PayablesOverview({ totalOwed, totalPaid, driverSummaries, search, onSearchChange, onSelectDriver, onMarkDriverPaid }: {
  totalOwed: number; totalPaid: number;
  driverSummaries: { driverId: string; name: string; color: string; initials: string; owed: number; paid: number; count: number; unpaidCount: number }[];
  search: string; onSearchChange: (v: string) => void;
  onSelectDriver: (id: string) => void;
  onMarkDriverPaid: (id: string) => void;
}) {
  const [confirmDriverId, setConfirmDriverId] = useState<string | null>(null);
  const confirmDriver = driverSummaries.find((d) => d.driverId === confirmDriverId);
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

      <SearchBar value={search} onChange={onSearchChange} placeholder="Search driver…" />

      <div className="px-4 mt-3">
        <p className="text-[11px] font-semibold text-black/40 uppercase tracking-widest mb-2">By Driver</p>
        {driverSummaries.length === 0 ? (
          <div className="rounded-[16px] bg-white px-4 py-6 text-center text-black/30 text-[13px]">No drivers match search</div>
        ) : (
          <div className="space-y-2">
            {driverSummaries.map((driver) => (
              <div key={driver.driverId} className="rounded-[16px] bg-white overflow-hidden">
                <button onClick={() => onSelectDriver(driver.driverId)}
                  className="w-full flex items-center gap-3 px-4 py-3 active:bg-black/[0.02]">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0" style={{ backgroundColor: driver.color }}>
                    {driver.initials}
                  </div>
                  <div className="flex-1 text-left min-w-0">
                    <p className="text-[14px] font-semibold text-black">{driver.name}</p>
                    <p className="text-[12px] text-black/40">
                      {driver.count} route{driver.count !== 1 ? "s" : ""}
                      {driver.unpaidCount > 0 && <span className="text-amber-600"> · {driver.unpaidCount} unpaid</span>}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    {driver.owed > 0 ? <p className="text-[16px] font-bold text-amber-600">${driver.owed.toFixed(2)}</p> : <p className="text-[16px] font-bold text-green-600">$0.00</p>}
                    {driver.paid > 0 && <p className="text-[10px] text-green-600 font-medium">${driver.paid.toFixed(2)} paid</p>}
                  </div>
                  <ChevronRight className="h-4 w-4 text-black/20 shrink-0" />
                </button>
                {driver.unpaidCount > 0 && (
                  <div className="px-4 pb-3">
                    <button onClick={() => setConfirmDriverId(driver.driverId)}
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

      {confirmDriverId && confirmDriver && (
        <ConfirmOverlay
          title="Mark all as paid?"
          message={`Mark ${confirmDriver.unpaidCount} ride${confirmDriver.unpaidCount !== 1 ? "s" : ""} for ${confirmDriver.name} as paid ($${confirmDriver.owed.toFixed(2)} total).`}
          onConfirm={() => { onMarkDriverPaid(confirmDriverId); setConfirmDriverId(null); }}
          onCancel={() => setConfirmDriverId(null)} />
      )}
    </>
  );
}

// ─── Driver detail ─────────────────────────────────────────────────────────
function DriverDetail({ driverData, rides, onTogglePaid, onMarkAllPaid }: {
  driverData: { driverId: string; name: string; color: string; initials: string; owed: number; paid: number; count: number; unpaidCount: number };
  rides: MockRide[]; onTogglePaid: (id: string) => void; onMarkAllPaid: () => void;
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "unpaid" | "paid">("all");
  const filtered = useMemo(() => {
    let f = rides;
    if (filter === "unpaid") f = f.filter((r) => !r.driverPaid);
    if (filter === "paid") f = f.filter((r) => r.driverPaid);
    if (search) { const q = search.toLowerCase(); f = f.filter((r) => r.fromAddress.toLowerCase().includes(q) || r.toAddress.toLowerCase().includes(q) || r.clientName.toLowerCase().includes(q)); }
    return f;
  }, [rides, filter, search]);
  return (
    <>
      <div className="mx-4 mt-4 rounded-[20px] bg-white overflow-hidden">
        <div className="px-4 py-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0" style={{ backgroundColor: driverData.color }}>
            {driverData.initials}
          </div>
          <div className="flex-1">
            <p className="text-[16px] font-bold text-black">{driverData.name}</p>
            <p className="text-[12px] text-black/40">{driverData.count} route{driverData.count !== 1 ? "s" : ""}</p>
          </div>
        </div>
        <div className="h-px bg-black/6 mx-4" />
        <div className="grid grid-cols-2 divide-x divide-black/6">
          <div className="px-4 py-3 text-center">
            <p className="text-[10px] font-semibold text-black/40 uppercase tracking-wide mb-0.5">Owed</p>
            <p className="text-[20px] font-bold text-amber-600">${driverData.owed.toFixed(2)}</p>
          </div>
          <div className="px-4 py-3 text-center">
            <p className="text-[10px] font-semibold text-black/40 uppercase tracking-wide mb-0.5">Paid</p>
            <p className="text-[20px] font-bold text-green-600">${driverData.paid.toFixed(2)}</p>
          </div>
        </div>
        {driverData.unpaidCount > 0 && (
          <>
            <div className="h-px bg-black/6 mx-4" />
            <div className="px-4 py-3">
              <button onClick={onMarkAllPaid}
                className="w-full h-[44px] rounded-[12px] bg-[#16a34a] text-white text-[13px] font-semibold flex items-center justify-center gap-2 active:opacity-80">
                <Check className="h-4 w-4" />
                Mark all {driverData.unpaidCount} as paid
              </button>
            </div>
          </>
        )}
      </div>

      <SearchBar value={search} onChange={setSearch} placeholder="Search ride…" />
      <div className="mx-4 mt-2 flex gap-1.5">
        {(["all", "unpaid", "paid"] as const).map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-3 py-1 rounded-full text-[11px] font-semibold ${filter === f ? "bg-[#16a34a] text-white" : "bg-black/5 text-black/50"}`}>
            {f === "all" ? "All" : f === "unpaid" ? "Unpaid" : "Paid"}
          </button>
        ))}
      </div>

      <div className="px-4 mt-3">
        <p className="text-[11px] font-semibold text-black/40 uppercase tracking-widest mb-2">Rides ({filtered.length})</p>
        {filtered.length === 0 ? (
          <div className="rounded-[16px] bg-white px-4 py-6 text-center text-black/30 text-[13px]">No rides match filters</div>
        ) : (
          <div className="space-y-2">{filtered.map((r) => <RideCard key={r.id} ride={r} showPayStatus onTogglePaid={onTogglePaid} />)}</div>
        )}
      </div>
    </>
  );
}

// ─── Invoice row ───────────────────────────────────────────────────────────
function InvoiceRow({ inv }: { inv: MockInvoice }) {
  const statusConfig = {
    draft: { bg: "bg-black/5", text: "text-black/50", label: "Draft" },
    sent:  { bg: "bg-blue-100", text: "text-blue-700", label: "Sent" },
    paid:  { bg: "bg-green-100", text: "text-green-700", label: "Paid" },
  };
  const cfg = statusConfig[inv.status];
  return (
    <div className="rounded-[16px] bg-white overflow-hidden flex items-center">
      <div className="w-1 self-stretch" style={{ backgroundColor: inv.clientColor }} />
      <div className="flex-1 flex items-center justify-between px-4 py-3">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <p className="text-[14px] font-semibold text-black">{inv.invoiceNumber}</p>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${cfg.bg} ${cfg.text}`}>{cfg.label}</span>
          </div>
          <p className="text-[12px] text-black/40">{inv.clientName} · {inv.itemCount} item{inv.itemCount !== 1 ? "s" : ""}</p>
          <p className="text-[10px] text-black/30">{new Date(inv.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</p>
        </div>
        <p className="text-[16px] font-bold text-black">${inv.total.toFixed(2)}</p>
      </div>
    </div>
  );
}

// ─── Invoices tab ──────────────────────────────────────────────────────────
function InvoicesTab({ invoices, allInvoices, view, onViewChange, search, onSearchChange, statusFilter, onStatusChange, clientFilter, onClientChange, clients, byClientSelected, onSelectClient }: {
  invoices: MockInvoice[]; allInvoices: MockInvoice[];
  view: InvoicesView; onViewChange: (v: InvoicesView) => void;
  search: string; onSearchChange: (v: string) => void;
  statusFilter: InvoiceStatusFilter; onStatusChange: (v: InvoiceStatusFilter) => void;
  clientFilter: string; onClientChange: (v: string) => void;
  clients: string[];
  byClientSelected: string | null;
  onSelectClient: (name: string) => void;
}) {
  const totalAll = allInvoices.reduce((s, i) => s + i.total, 0);
  const totalPaid = allInvoices.filter((i) => i.status === "paid").reduce((s, i) => s + i.total, 0);

  // Client cards for "by-client" overview
  const clientCards = useMemo(() => {
    const map = new Map<string, { name: string; color: string; phone: string; invoices: MockInvoice[]; total: number; paidCount: number; sentCount: number; draftCount: number }>();
    invoices.forEach((inv) => {
      const cd = CLIENT_DATA[inv.clientName] || { name: inv.clientName, color: inv.clientColor, phone: "" };
      const ex = map.get(inv.clientName) || { name: cd.name, color: cd.color, phone: cd.phone, invoices: [], total: 0, paidCount: 0, sentCount: 0, draftCount: 0 };
      ex.invoices.push(inv);
      ex.total += inv.total;
      if (inv.status === "paid") ex.paidCount++;
      else if (inv.status === "sent") ex.sentCount++;
      else ex.draftCount++;
      map.set(inv.clientName, ex);
    });
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [invoices]);

  // Invoices for selected client in by-client detail
  const selectedClientInvoices = useMemo(
    () => ALL_INVOICES.filter((i) => i.clientName === byClientSelected),
    [byClientSelected]
  );
  const selectedClientData = byClientSelected ? CLIENT_DATA[byClientSelected] : null;

  function getInitials(name: string) {
    const parts = name.trim().split(/\s+/);
    return parts.length >= 2 ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase() : name.slice(0, 2).toUpperCase();
  }

  // ── By-client detail (client's invoices) ───────────────────────────────
  if (view === "by-client" && byClientSelected && selectedClientData) {
    const paid = selectedClientInvoices.filter(i => i.status === "paid").reduce((s, i) => s + i.total, 0);
    const total = selectedClientInvoices.reduce((s, i) => s + i.total, 0);
    return (
      <>
        {/* Client contact card — matches app's ClientContactCard */}
        <div className="mx-4 mt-4 rounded-[20px] bg-white overflow-hidden px-4 py-4">
          <p className="text-[10px] font-semibold text-black/40 uppercase tracking-widest mb-3">Client contact</p>
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0"
              style={{ backgroundColor: selectedClientData.color }}>
              {getInitials(selectedClientData.name)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[15px] font-semibold text-black truncate">{selectedClientData.name}</p>
              <p className="text-[13px] text-black/40">{selectedClientData.phone}</p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[18px] font-bold text-black">${total.toFixed(2)}</p>
              <p className="text-[11px] text-green-600 font-medium">${paid.toFixed(2)} collected</p>
            </div>
          </div>
        </div>

        <div className="px-4 mt-4">
          <p className="text-[11px] font-semibold text-black/40 uppercase tracking-widest mb-2">
            Invoices ({selectedClientInvoices.length})
          </p>
          <div className="space-y-2">
            {selectedClientInvoices.map((inv) => <InvoiceRow key={inv.id} inv={inv} />)}
          </div>
        </div>
      </>
    );
  }

  // ── By-client overview (client contact cards list) ─────────────────────
  if (view === "by-client") {
    return (
      <>
        <SummaryCard icon={FileText} iconColor="#d97706"
          label1="Invoiced" value1={`$${totalAll.toFixed(2)}`}
          label2="Collected" value2={`$${totalPaid.toFixed(2)}`} value2Color="#16a34a" />

        <div className="mx-4 mt-3 flex rounded-[12px] bg-black/5 p-0.5">
          <button onClick={() => onViewChange("list")}
            className="flex-1 py-1.5 text-[12px] font-semibold rounded-[10px] flex items-center justify-center gap-1.5 text-black/40">
            <FileText className="h-3 w-3" /> All invoices
          </button>
          <button className="flex-1 py-1.5 text-[12px] font-semibold rounded-[10px] flex items-center justify-center gap-1.5 bg-white text-black shadow-sm">
            <Users className="h-3 w-3" /> By client
          </button>
        </div>

        <SearchBar value={search} onChange={onSearchChange} placeholder="Search client…" />

        <div className="px-4 mt-3">
          <p className="text-[11px] font-semibold text-black/40 uppercase tracking-widest mb-2">
            Clients ({clientCards.length})
          </p>
          {clientCards.length === 0 ? (
            <div className="rounded-[16px] bg-white px-4 py-6 text-center text-black/30 text-[13px]">No clients match search</div>
          ) : (
            <div className="space-y-2">
              {clientCards.map((c) => (
                <button key={c.name} onClick={() => onSelectClient(c.name)}
                  className="w-full rounded-[20px] bg-white px-4 py-4 flex items-center gap-3 active:bg-black/[0.02]">
                  <div className="w-11 h-11 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0"
                    style={{ backgroundColor: c.color }}>
                    {getInitials(c.name)}
                  </div>
                  <div className="flex-1 min-w-0 text-left">
                    <p className="text-[15px] font-semibold text-black truncate">{c.name}</p>
                    <p className="text-[12px] text-black/40">{c.phone}</p>
                    <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                      {c.paidCount > 0 && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-green-100 text-green-700">{c.paidCount} paid</span>}
                      {c.sentCount > 0 && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700">{c.sentCount} sent</span>}
                      {c.draftCount > 0 && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-black/5 text-black/50">{c.draftCount} draft</span>}
                    </div>
                  </div>
                  <div className="shrink-0 flex items-center gap-2">
                    <p className="text-[16px] font-bold text-black">${c.total.toFixed(2)}</p>
                    <ChevronRight className="h-4 w-4 text-black/20" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </>
    );
  }

  // ── All invoices (list view) ────────────────────────────────────────────
  return (
    <>
      <SummaryCard icon={FileText} iconColor="#d97706"
        label1="Invoiced" value1={`$${totalAll.toFixed(2)}`}
        label2="Collected" value2={`$${totalPaid.toFixed(2)}`} value2Color="#16a34a" />

      <div className="mx-4 mt-3 flex rounded-[12px] bg-black/5 p-0.5">
        <button className="flex-1 py-1.5 text-[12px] font-semibold rounded-[10px] flex items-center justify-center gap-1.5 bg-white text-black shadow-sm">
          <FileText className="h-3 w-3" /> All invoices
        </button>
        <button onClick={() => onViewChange("by-client")}
          className="flex-1 py-1.5 text-[12px] font-semibold rounded-[10px] flex items-center justify-center gap-1.5 text-black/40">
          <Users className="h-3 w-3" /> By client
        </button>
      </div>

      <SearchBar value={search} onChange={onSearchChange} placeholder="Search client or invoice #…" />

      <div className="mx-4 mt-2 flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {(["all", "draft", "sent", "paid"] as const).map((f) => (
          <button key={f} onClick={() => onStatusChange(f)}
            className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 ${statusFilter === f ? "bg-[#d97706] text-white" : "bg-black/5 text-black/50"}`}>
            {f === "all" ? "All" : f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      <div className="mx-4 mt-1.5 flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
        <button onClick={() => onClientChange("all")}
          className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 ${clientFilter === "all" ? "bg-black text-white" : "bg-black/5 text-black/50"}`}>
          All clients
        </button>
        {clients.map((c) => (
          <button key={c} onClick={() => onClientChange(c)}
            className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 ${clientFilter === c ? "bg-black text-white" : "bg-black/5 text-black/50"}`}>
            {c.split(" ")[0]}
          </button>
        ))}
      </div>

      <div className="px-4 mt-3">
        <p className="text-[11px] font-semibold text-black/40 uppercase tracking-widest mb-2">Invoices ({invoices.length})</p>
        {invoices.length === 0 ? (
          <div className="rounded-[16px] bg-white px-4 py-6 text-center text-black/30 text-[13px]">No invoices match filters</div>
        ) : (
          <div className="space-y-2">
            {invoices.map((inv) => <InvoiceRow key={inv.id} inv={inv} />)}
          </div>
        )}
      </div>
    </>
  );
}
