import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { RideHistory, Kid, InsertRideHistory } from "@shared/schema";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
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
import { ArrowLeft, History, Clock, DollarSign, Calendar, FileText, Repeat, AlertCircle, Copy, Printer, Search, X, Filter, Pencil } from "lucide-react";
import { Link } from "wouter";
import { format, startOfWeek, endOfWeek, getWeek, getYear } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { CreateRouteSheet } from "@/components/create-route-sheet";
import { InsertRoute } from "@shared/schema";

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

type RouteTypeFilter = "all" | "recurring" | "onetime";

export default function HistoryPage() {
  const { toast } = useToast();
  
  const [searchQuery, setSearchQuery] = useState("");
  const [kidFilter, setKidFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<RouteTypeFilter>("all");
  const [dateFrom, setDateFrom] = useState<Date | undefined>(undefined);
  const [dateTo, setDateTo] = useState<Date | undefined>(undefined);
  const [showFilters, setShowFilters] = useState(false);
  const [editSheetOpen, setEditSheetOpen] = useState(false);
  const [selectedRide, setSelectedRide] = useState<RideHistory | null>(null);
  
  const { data: history = [], isLoading } = useQuery<RideHistory[]>({
    queryKey: ["/api/ride-history"],
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, ride }: { id: string; ride: InsertRideHistory }) => 
      apiRequest("PUT", `/api/ride-history/${id}`, ride),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ride-history"] });
      setEditSheetOpen(false);
      setSelectedRide(null);
      toast({ title: "Ride updated" });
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
      toast({ title: "Ride deleted" });
    },
    onError: () => {
      toast({ title: "Failed to delete ride", variant: "destructive" });
    },
  });

  const handleEditRide = (ride: RideHistory) => {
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

  const { data: kids = [] } = useQuery<Kid[]>({
    queryKey: ["/api/kids"],
  });

  const { data: pricing } = useQuery<{ weeklyRate: number; hourlyRate: number }>({
    queryKey: ["/api/pricing"],
  });

  const getKidColors = (kidIds: string[] | null | undefined): string[] => {
    if (!kidIds || kidIds.length === 0) return ["#6B7280"];
    return kidIds
      .map(id => kids.find(k => k.id === id)?.color)
      .filter((color): color is string => !!color);
  };
  
  const getDisplayNames = (ride: RideHistory): string => {
    return ride.kidNames?.filter((n): n is string => !!n).join(", ") || "Unknown";
  };

  const filterRides = (rides: RideHistory[]): RideHistory[] => {
    return rides.filter(ride => {
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const kidNamesStr = ride.kidNames?.filter((n): n is string => !!n).join(" ").toLowerCase() || "";
        const matchesSearch = 
          kidNamesStr.includes(query) ||
          ride.fromAddress.toLowerCase().includes(query) ||
          ride.toAddress.toLowerCase().includes(query) ||
          (ride.driverName && ride.driverName.toLowerCase().includes(query));
        if (!matchesSearch) return false;
      }

      if (kidFilter !== "all" && (!ride.kidIds || !ride.kidIds.includes(kidFilter))) {
        return false;
      }

      if (typeFilter === "recurring" && !ride.isRecurring) {
        return false;
      }
      if (typeFilter === "onetime" && ride.isRecurring) {
        return false;
      }

      return true;
    });
  };

  const weekOverlapsDateRange = (weekStart: Date, weekEnd: Date): boolean => {
    if (!dateFrom && !dateTo) return true;
    
    if (dateFrom && dateTo) {
      return !(weekEnd < dateFrom || weekStart > dateTo);
    }
    
    if (dateFrom) {
      return weekEnd >= dateFrom;
    }
    
    if (dateTo) {
      return weekStart <= dateTo;
    }
    
    return true;
  };

  const getWeeklySummaries = (): WeeklySummary[] => {
    const filteredHistory = filterRides(history);
    const weekMap = new Map<string, WeeklySummary>();

    filteredHistory.forEach(ride => {
      const completedDate = new Date(ride.completedAt);
      const weekStart = startOfWeek(completedDate, { weekStartsOn: 0 });
      const weekEnd = endOfWeek(completedDate, { weekStartsOn: 0 });
      
      if (!weekOverlapsDateRange(weekStart, weekEnd)) {
        return;
      }
      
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
      // Weekly base rate + any extra charges from recurring rides with duration entered
      const weeklyBase = summary.recurringRides.length > 0 ? (pricing?.weeklyRate || 0) : 0;
      const recurringExtras = summary.recurringRides.reduce((sum, ride) => {
        // If a recurring ride has duration entered, add its calculated price as extra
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

  const escapeHtml = (text: string): string => {
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  };

  const generateInvoiceHtml = (week: WeeklySummary): string => {
    let rows = "";
    
    if (week.recurringRides.length > 0) {
      // Base weekly rate
      const weeklyBase = pricing?.weeklyRate || 0;
      rows += `
        <tr>
          <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">Weekly Recurring Service</td>
          <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: center;">${week.recurringRides.length} rides</td>
          <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right; font-weight: 600;">$${weeklyBase.toFixed(2)}</td>
        </tr>
      `;
      
      // Add rows for recurring rides with extra duration charges
      week.recurringRides.forEach(ride => {
        if (ride.duration && ride.price) {
          const dateStr = format(new Date(ride.completedAt), "MMM d");
          rows += `
            <tr>
              <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #ea580c;">${escapeHtml(ride.kidNames?.filter((n): n is string => !!n).join(", ") || "Unknown")} - Extra time (${dateStr})</td>
              <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: center;">${ride.duration} min</td>
              <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right; font-weight: 600; color: #ea580c;">+$${ride.price.toFixed(2)}</td>
            </tr>
          `;
        }
      });
    }
    
    week.oneTimeRides.forEach(ride => {
      const dateStr = format(new Date(ride.completedAt), "MMM d");
      const durationStr = ride.duration ? `${ride.duration} min` : "-";
      rows += `
        <tr>
          <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">${escapeHtml(ride.kidNames?.filter((n): n is string => !!n).join(", ") || "Unknown")} - One-time (${dateStr})</td>
          <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: center;">${durationStr}</td>
          <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right; font-weight: 600;">$${(ride.price || 0).toFixed(2)}</td>
        </tr>
      `;
    });

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Invoice - ${escapeHtml(week.weekLabel)}</title>
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 40px; background: #fff; color: #1f2937; }
          .invoice { max-width: 600px; margin: 0 auto; }
          .header { text-align: center; margin-bottom: 32px; padding-bottom: 24px; border-bottom: 2px solid #3b82f6; }
          .header h1 { font-size: 28px; color: #3b82f6; margin-bottom: 8px; }
          .header p { color: #6b7280; font-size: 14px; }
          .period { background: #f3f4f6; padding: 16px; border-radius: 8px; margin-bottom: 24px; text-align: center; }
          .period strong { color: #1f2937; font-size: 16px; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
          th { background: #f9fafb; padding: 12px; text-align: left; font-weight: 600; border-bottom: 2px solid #e5e7eb; }
          th:nth-child(2), th:nth-child(3) { text-align: center; }
          th:last-child { text-align: right; }
          .total-row { background: #3b82f6; color: white; }
          .total-row td { padding: 16px; font-size: 18px; font-weight: 700; }
          .total-row td:first-child { border-radius: 8px 0 0 8px; }
          .total-row td:last-child { border-radius: 0 8px 8px 0; text-align: right; }
          .footer { text-align: center; margin-top: 32px; padding-top: 24px; border-top: 1px solid #e5e7eb; color: #9ca3af; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="invoice">
          <div class="header">
            <h1>Route Planner</h1>
            <p>Pickup & Drop-off Services</p>
          </div>
          
          <div class="period">
            <strong>${escapeHtml(week.weekLabel)}</strong>
          </div>
          
          <table>
            <thead>
              <tr>
                <th>Service</th>
                <th>Duration</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              ${rows}
            </tbody>
          </table>
          
          <table>
            <tr class="total-row">
              <td>Total Due</td>
              <td style="text-align: right;">$${week.grandTotal.toFixed(2)}</td>
            </tr>
          </table>
          
          <div class="footer">
            <p>Thank you for your business!</p>
            <p>Generated on ${format(new Date(), "MMMM d, yyyy")}</p>
          </div>
        </div>
      </body>
      </html>
    `;
  };

  const generateInvoiceText = (week: WeeklySummary): string => {
    let text = `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
    text += `           ROUTE PLANNER INVOICE\n`;
    text += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;
    text += `Period: ${week.weekLabel}\n\n`;
    text += `┌────────────────────────────────────────┐\n`;
    text += `│  SERVICES                              │\n`;
    text += `├────────────────────────────────────────┤\n`;
    
    if (week.recurringRides.length > 0) {
      const weeklyBase = pricing?.weeklyRate || 0;
      text += `│  Weekly Recurring Service              │\n`;
      text += `│    ${week.recurringRides.length} rides completed                    │\n`;
      text += `│                          $${weeklyBase.toFixed(2).padStart(8)}  │\n`;
      
      // Add extra charges for recurring rides with duration
      week.recurringRides.forEach(ride => {
        if (ride.duration && ride.price) {
          const dateStr = format(new Date(ride.completedAt), "MMM d");
          const name = (ride.kidNames?.filter((n): n is string => !!n).join(", ") || "Unknown").substring(0, 15);
          text += `│  + ${name.padEnd(15)} Extra (${dateStr})  │\n`;
          text += `│    Duration: ${ride.duration} min                  │\n`;
          text += `│                         +$${ride.price.toFixed(2).padStart(8)}  │\n`;
        }
      });
      text += `├────────────────────────────────────────┤\n`;
    }
    
    if (week.oneTimeRides.length > 0) {
      week.oneTimeRides.forEach(ride => {
        const dateStr = format(new Date(ride.completedAt), "MMM d");
        const durationStr = ride.duration ? `${ride.duration} min` : "";
        const name = (ride.kidNames?.filter((n): n is string => !!n).join(", ") || "Unknown").substring(0, 20);
        text += `│  ${name.padEnd(20)} (${dateStr})     │\n`;
        if (durationStr) {
          text += `│    Duration: ${durationStr.padEnd(24)}│\n`;
        }
        text += `│                          $${(ride.price || 0).toFixed(2).padStart(8)}  │\n`;
      });
      text += `├────────────────────────────────────────┤\n`;
    }
    
    text += `└────────────────────────────────────────┘\n\n`;
    text += `╔════════════════════════════════════════╗\n`;
    text += `║  TOTAL DUE              $${week.grandTotal.toFixed(2).padStart(12)}  ║\n`;
    text += `╚════════════════════════════════════════╝\n\n`;
    text += `Generated: ${format(new Date(), "MMMM d, yyyy")}\n`;
    text += `Thank you for your business!\n`;
    
    return text;
  };

  const handleCopyInvoice = async (week: WeeklySummary) => {
    const text = generateInvoiceText(week);
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: "Invoice copied to clipboard" });
    } catch {
      toast({ title: "Failed to copy", variant: "destructive" });
    }
  };

  const handlePrintInvoice = (week: WeeklySummary) => {
    const html = generateInvoiceHtml(week);
    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.write(html);
      printWindow.document.close();
      printWindow.print();
    }
  };

  const clearFilters = () => {
    setSearchQuery("");
    setKidFilter("all");
    setTypeFilter("all");
    setDateFrom(undefined);
    setDateTo(undefined);
  };

  const hasActiveFilters = searchQuery || kidFilter !== "all" || typeFilter !== "all" || dateFrom || dateTo;

  const weeklySummaries = getWeeklySummaries();

  const filteredAllTimeRecurring = weeklySummaries.reduce((sum, w) => sum + w.recurringTotal, 0);
  const filteredAllTimeOneTime = weeklySummaries.reduce((sum, w) => sum + w.oneTimeTotal, 0);
  const filteredAllTimeTotal = filteredAllTimeRecurring + filteredAllTimeOneTime;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-4 pb-24">
        <header className="mb-6">
          <div className="flex items-center gap-3 mb-2">
            <Link href="/">
              <Button variant="ghost" size="icon" className="h-12 w-12">
                <ArrowLeft className="h-6 w-6" />
              </Button>
            </Link>
            <History className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-bold">Ride History</h1>
          </div>
        </header>
        <Skeleton className="h-40 w-full rounded-lg mb-4" />
        <Skeleton className="h-24 w-full rounded-lg mb-4" />
        <Skeleton className="h-24 w-full rounded-lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 pb-24">
      <header className="mb-4">
        <div className="flex items-center gap-3 mb-2">
          <Link href="/">
            <Button variant="ghost" size="icon" className="h-12 w-12" data-testid="button-back">
              <ArrowLeft className="h-6 w-6" />
            </Button>
          </Link>
          <History className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold" data-testid="text-history-title">Ride History</h1>
        </div>
      </header>

      {history.length > 0 && (
        <section className="mb-4 space-y-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search kid, address, driver..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
                data-testid="input-search"
              />
            </div>
            <Button
              variant={showFilters ? "default" : "outline"}
              size="icon"
              onClick={() => setShowFilters(!showFilters)}
              data-testid="button-toggle-filters"
            >
              <Filter className="h-4 w-4" />
            </Button>
          </div>

          {showFilters && (
            <Card className="p-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Kid</label>
                  <Select value={kidFilter} onValueChange={setKidFilter}>
                    <SelectTrigger data-testid="select-kid-filter">
                      <SelectValue placeholder="All Kids" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Kids</SelectItem>
                      {kids.map((kid) => (
                        <SelectItem key={kid.id} value={kid.id}>
                          {kid.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Type</label>
                  <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as RouteTypeFilter)}>
                    <SelectTrigger data-testid="select-type-filter">
                      <SelectValue placeholder="All Types" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Types</SelectItem>
                      <SelectItem value="recurring">Recurring</SelectItem>
                      <SelectItem value="onetime">One-time</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">From Date</label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal"
                        data-testid="button-date-from"
                      >
                        <Calendar className="mr-2 h-4 w-4" />
                        {dateFrom ? format(dateFrom, "MMM d, yyyy") : "Pick date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <CalendarComponent
                        mode="single"
                        selected={dateFrom}
                        onSelect={setDateFrom}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">To Date</label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal"
                        data-testid="button-date-to"
                      >
                        <Calendar className="mr-2 h-4 w-4" />
                        {dateTo ? format(dateTo, "MMM d, yyyy") : "Pick date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <CalendarComponent
                        mode="single"
                        selected={dateTo}
                        onSelect={setDateTo}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>

              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearFilters}
                  className="w-full"
                  data-testid="button-clear-filters"
                >
                  <X className="h-4 w-4 mr-1" />
                  Clear All Filters
                </Button>
              )}
            </Card>
          )}

          {hasActiveFilters && (
            <div className="flex flex-wrap gap-2">
              {searchQuery && (
                <Badge variant="secondary" className="gap-1">
                  Search: {searchQuery}
                  <X className="h-3 w-3 cursor-pointer" onClick={() => setSearchQuery("")} />
                </Badge>
              )}
              {kidFilter !== "all" && (
                <Badge variant="secondary" className="gap-1">
                  Kid: {kids.find(k => k.id === kidFilter)?.name}
                  <X className="h-3 w-3 cursor-pointer" onClick={() => setKidFilter("all")} />
                </Badge>
              )}
              {typeFilter !== "all" && (
                <Badge variant="secondary" className="gap-1">
                  Type: {typeFilter === "recurring" ? "Recurring" : "One-time"}
                  <X className="h-3 w-3 cursor-pointer" onClick={() => setTypeFilter("all")} />
                </Badge>
              )}
              {dateFrom && (
                <Badge variant="secondary" className="gap-1">
                  From: {format(dateFrom, "MMM d")}
                  <X className="h-3 w-3 cursor-pointer" onClick={() => setDateFrom(undefined)} />
                </Badge>
              )}
              {dateTo && (
                <Badge variant="secondary" className="gap-1">
                  To: {format(dateTo, "MMM d")}
                  <X className="h-3 w-3 cursor-pointer" onClick={() => setDateTo(undefined)} />
                </Badge>
              )}
            </div>
          )}
        </section>
      )}

      {history.length === 0 ? (
        <Card className="p-8 text-center">
          <History className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
          <p className="text-muted-foreground">No ride history yet</p>
          <p className="text-sm text-muted-foreground/70">Completed rides will appear here</p>
        </Card>
      ) : weeklySummaries.length === 0 ? (
        <Card className="p-8 text-center">
          <Search className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
          <p className="text-muted-foreground">No results found</p>
          <p className="text-sm text-muted-foreground/70">Try adjusting your filters</p>
          <Button variant="outline" onClick={clearFilters} className="mt-4">
            Clear Filters
          </Button>
        </Card>
      ) : (
        <>
          <section className="mb-6">
            <Card className="p-4">
              <div className="flex items-center gap-2 mb-4">
                <FileText className="h-5 w-5 text-primary" />
                <h2 className="text-lg font-semibold">
                  {hasActiveFilters ? "Filtered Summary" : "All-Time Summary"}
                </h2>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Recurring (weekly rates)</span>
                  <span className="font-medium">${filteredAllTimeRecurring.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">One-time (hourly)</span>
                  <span className="font-medium">${filteredAllTimeOneTime.toFixed(2)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t text-base font-bold">
                  <span>Total</span>
                  <span className="text-primary">${filteredAllTimeTotal.toFixed(2)}</span>
                </div>
              </div>
            </Card>
          </section>

          <section>
            <h2 className="text-lg font-semibold mb-4 text-muted-foreground flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Weekly Breakdown
              {hasActiveFilters && (
                <Badge variant="outline" className="ml-2">
                  {weeklySummaries.length} week{weeklySummaries.length !== 1 ? "s" : ""}
                </Badge>
              )}
            </h2>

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
                      <Card className="p-4 mb-4 bg-muted/30">
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="font-medium flex items-center gap-2">
                            <DollarSign className="h-4 w-4" />
                            Invoice Summary
                          </h4>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleCopyInvoice(week)}
                              data-testid={`button-copy-${week.weekKey}`}
                            >
                              <Copy className="h-4 w-4 mr-1" />
                              Copy
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handlePrintInvoice(week)}
                              data-testid={`button-print-${week.weekKey}`}
                            >
                              <Printer className="h-4 w-4 mr-1" />
                              Print
                            </Button>
                          </div>
                        </div>
                        <div className="space-y-2 text-sm">
                          {week.recurringRides.length > 0 && (
                            <>
                              <div className="flex justify-between items-center">
                                <div>
                                  <span className="font-medium">Weekly Recurring Rate</span>
                                  <p className="text-xs text-muted-foreground">
                                    {week.recurringRides.length} rides completed
                                  </p>
                                </div>
                                <span className="font-medium">${(pricing?.weeklyRate || 0).toFixed(2)}</span>
                              </div>
                              
                              {week.recurringRides.filter(r => r.duration && r.price).map((ride) => (
                                <div key={ride.id} className="flex justify-between items-center pl-4 text-orange-500">
                                  <div>
                                    <span>{ride.kidNames?.filter((n): n is string => !!n).join(", ") || "Unknown"} - Extra time</span>
                                    <p className="text-xs opacity-75">
                                      {format(new Date(ride.completedAt), "MMM d")} - {ride.duration} min
                                    </p>
                                  </div>
                                  <span className="font-medium">+${ride.price?.toFixed(2)}</span>
                                </div>
                              ))}
                              
                              {week.recurringRides.some(r => r.duration && r.price) && (
                                <div className="flex justify-between pt-2 border-t">
                                  <span className="text-muted-foreground">Recurring Subtotal</span>
                                  <span className="font-medium">${week.recurringTotal.toFixed(2)}</span>
                                </div>
                              )}
                            </>
                          )}
                          
                          {week.oneTimeRides.length > 0 && (
                            <>
                              <div className="border-t pt-2 mt-2">
                                <span className="font-medium text-muted-foreground">One-Time Rides:</span>
                              </div>
                              {week.oneTimeRides.map((ride) => (
                                <div key={ride.id} className="flex justify-between items-center pl-4">
                                  <div>
                                    <span>{ride.kidNames?.filter((n): n is string => !!n).join(", ") || "Unknown"}</span>
                                    <p className="text-xs text-muted-foreground">
                                      {format(new Date(ride.completedAt), "MMM d")} - 
                                      {ride.duration ? ` ${ride.duration} min` : " no timer"}
                                    </p>
                                  </div>
                                  <span className="font-medium">
                                    ${(ride.price || 0).toFixed(2)}
                                  </span>
                                </div>
                              ))}
                              <div className="flex justify-between pt-2 border-t">
                                <span className="text-muted-foreground">One-Time Subtotal</span>
                                <span className="font-medium">${week.oneTimeTotal.toFixed(2)}</span>
                              </div>
                            </>
                          )}
                          
                          <div className="flex justify-between pt-3 border-t text-base font-bold">
                            <span>Week Total</span>
                            <span className="text-primary">${week.grandTotal.toFixed(2)}</span>
                          </div>
                        </div>
                      </Card>

                      <div className="space-y-2">
                        <h4 className="font-medium text-sm text-muted-foreground">All Completed Rides</h4>
                        {[...week.recurringRides, ...week.oneTimeRides]
                          .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())
                          .map((ride) => (
                          <div 
                            key={ride.id}
                            className="flex items-center justify-between p-3 bg-muted/30 rounded-lg cursor-pointer hover-elevate"
                            style={{ borderLeftWidth: 3, borderLeftColor: getKidColors(ride.kidIds)[0] || "#6B7280" }}
                            onClick={() => handleEditRide(ride)}
                            data-testid={`ride-item-${ride.id}`}
                          >
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-medium truncate">{ride.kidNames?.filter((n): n is string => !!n).join(", ") || "Unknown"}</span>
                                <Badge variant={ride.isRecurring ? "default" : "outline"} className="text-xs">
                                  {ride.isRecurring ? "Recurring" : "One-time"}
                                </Badge>
                              </div>
                              <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                                <Clock className="h-3 w-3" />
                                <span>{format(new Date(ride.completedAt), "MMM d, h:mm a")}</span>
                                {ride.duration && (
                                  <span className="ml-2">({ride.duration} min)</span>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              {!ride.isRecurring && ride.price !== null && (
                                <span className="font-medium text-primary">
                                  ${ride.price.toFixed(2)}
                                </span>
                              )}
                              {ride.isRecurring && ride.duration && ride.price !== null && (
                                <span className="font-medium text-orange-500" title="Extra charge for extended duration">
                                  +${ride.price.toFixed(2)}
                                </span>
                              )}
                              <Pencil className="h-4 w-4 text-muted-foreground" />
                            </div>
                          </div>
                        ))}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              ))}
            </div>
          </section>
        </>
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
    </div>
  );
}
