import { useQuery } from "@tanstack/react-query";
import { RideHistory, Kid } from "@shared/schema";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { ArrowLeft, History, Clock, DollarSign, Calendar, FileText, Repeat, AlertCircle, Copy, Printer } from "lucide-react";
import { Link } from "wouter";
import { format, startOfWeek, endOfWeek, getWeek, getYear } from "date-fns";
import { useToast } from "@/hooks/use-toast";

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

export default function HistoryPage() {
  const { toast } = useToast();
  
  const { data: history = [], isLoading } = useQuery<RideHistory[]>({
    queryKey: ["/api/ride-history"],
  });

  const { data: kids = [] } = useQuery<Kid[]>({
    queryKey: ["/api/kids"],
  });

  const { data: pricing } = useQuery<{ weeklyRate: number; hourlyRate: number }>({
    queryKey: ["/api/pricing"],
  });

  const getKidColor = (kidId: string | null) => {
    if (!kidId) return "#6B7280";
    const kid = kids.find(k => k.id === kidId);
    return kid?.color || "#6B7280";
  };

  const getWeeklySummaries = (): WeeklySummary[] => {
    const weekMap = new Map<string, WeeklySummary>();

    history.forEach(ride => {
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
      summary.recurringTotal = summary.recurringRides.length > 0 ? (pricing?.weeklyRate || 0) : 0;
      summary.oneTimeTotal = summary.oneTimeRides.reduce((sum, ride) => {
        return sum + (ride.price || 0);
      }, 0);
      summary.grandTotal = summary.recurringTotal + summary.oneTimeTotal;
    });

    return Array.from(weekMap.values()).sort((a, b) => b.startDate.getTime() - a.startDate.getTime());
  };

  const generateInvoiceText = (week: WeeklySummary): string => {
    let text = `INVOICE - ${week.weekLabel}\n`;
    text += `${"=".repeat(40)}\n\n`;
    
    if (week.recurringRides.length > 0) {
      text += `Weekly Recurring Rate: $${week.recurringTotal.toFixed(2)}\n`;
      text += `  (${week.recurringRides.length} rides completed)\n\n`;
    }
    
    if (week.oneTimeRides.length > 0) {
      text += `One-Time Rides:\n`;
      week.oneTimeRides.forEach(ride => {
        const dateStr = format(new Date(ride.completedAt), "MMM d");
        const durationStr = ride.duration ? `${ride.duration} min` : "";
        text += `  - ${ride.kidName} (${dateStr}${durationStr ? `, ${durationStr}` : ""}): $${(ride.price || 0).toFixed(2)}\n`;
      });
      text += `\nOne-Time Subtotal: $${week.oneTimeTotal.toFixed(2)}\n\n`;
    }
    
    text += `${"=".repeat(40)}\n`;
    text += `TOTAL DUE: $${week.grandTotal.toFixed(2)}\n`;
    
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
    const text = generateInvoiceText(week);
    const escapedText = text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
    const escapedLabel = week.weekLabel
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Invoice - ${escapedLabel}</title>
            <style>
              body { font-family: monospace; padding: 40px; white-space: pre-wrap; }
            </style>
          </head>
          <body>${escapedText}</body>
        </html>
      `);
      printWindow.document.close();
      printWindow.print();
    }
  };

  const weeklySummaries = getWeeklySummaries();

  const allTimeRecurring = weeklySummaries.reduce((sum, w) => sum + w.recurringTotal, 0);
  const allTimeOneTime = weeklySummaries.reduce((sum, w) => sum + w.oneTimeTotal, 0);
  const allTimeTotal = allTimeRecurring + allTimeOneTime;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-4 pb-24">
        <header className="mb-6">
          <div className="flex items-center gap-3 mb-2">
            <Link href="/">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-5 w-5" />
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
      <header className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <Link href="/">
            <Button variant="ghost" size="icon" data-testid="button-back">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <History className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold" data-testid="text-history-title">Ride History</h1>
        </div>
      </header>

      {history.length === 0 ? (
        <Card className="p-8 text-center">
          <History className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
          <p className="text-muted-foreground">No ride history yet</p>
          <p className="text-sm text-muted-foreground/70">Completed rides will appear here</p>
        </Card>
      ) : (
        <>
          <section className="mb-6">
            <Card className="p-4">
              <div className="flex items-center gap-2 mb-4">
                <FileText className="h-5 w-5 text-primary" />
                <h2 className="text-lg font-semibold">All-Time Summary</h2>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Recurring (weekly rates)</span>
                  <span className="font-medium">${allTimeRecurring.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">One-time (hourly)</span>
                  <span className="font-medium">${allTimeOneTime.toFixed(2)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t text-base font-bold">
                  <span>Total</span>
                  <span className="text-primary">${allTimeTotal.toFixed(2)}</span>
                </div>
              </div>
            </Card>
          </section>

          <section>
            <h2 className="text-lg font-semibold mb-4 text-muted-foreground flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Weekly Breakdown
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
                          <div className="flex justify-between items-center">
                            <div>
                              <span className="font-medium">Weekly Recurring Rate</span>
                              <p className="text-xs text-muted-foreground">
                                {week.recurringRides.length} rides completed
                              </p>
                            </div>
                            <span className="font-medium">${week.recurringTotal.toFixed(2)}</span>
                          </div>
                          
                          {week.oneTimeRides.length > 0 && (
                            <>
                              <div className="border-t pt-2 mt-2">
                                <span className="font-medium text-muted-foreground">One-Time Rides:</span>
                              </div>
                              {week.oneTimeRides.map((ride) => (
                                <div key={ride.id} className="flex justify-between items-center pl-4">
                                  <div>
                                    <span>{ride.kidName}</span>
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
                            className="flex items-center justify-between p-3 bg-muted/30 rounded-lg"
                            style={{ borderLeftWidth: 3, borderLeftColor: getKidColor(ride.kidId) }}
                          >
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-medium truncate">{ride.kidName}</span>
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
                            {!ride.isRecurring && ride.price !== null && (
                              <span className="font-medium text-primary">
                                ${ride.price.toFixed(2)}
                              </span>
                            )}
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
    </div>
  );
}
