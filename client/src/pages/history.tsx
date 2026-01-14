import { useQuery } from "@tanstack/react-query";
import { RideHistory, Kid } from "@shared/schema";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, History, MapPin, Clock, DollarSign, Calendar } from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";

export default function HistoryPage() {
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

  const recurringRides = history.filter(r => r.isRecurring);
  const oneTimeRides = history.filter(r => !r.isRecurring);

  const recurringTotal = recurringRides.length * (pricing?.weeklyRate || 0) / 7;
  const oneTimeTotal = oneTimeRides.reduce((sum, ride) => {
    if (ride.duration && pricing?.hourlyRate) {
      return sum + (ride.duration / 60) * pricing.hourlyRate;
    }
    return sum + (ride.price || 0);
  }, 0);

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

      <section className="mb-6">
        <Card className="p-4">
          <h2 className="text-lg font-semibold mb-4">Billing Summary</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center p-4 bg-muted/50 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">Recurring Rides</p>
              <p className="text-2xl font-bold text-primary">{recurringRides.length}</p>
              <p className="text-sm text-muted-foreground">
                Est. ${recurringTotal.toFixed(2)}
              </p>
            </div>
            <div className="text-center p-4 bg-muted/50 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">One-Time Rides</p>
              <p className="text-2xl font-bold text-primary">{oneTimeRides.length}</p>
              <p className="text-sm text-muted-foreground">
                Est. ${oneTimeTotal.toFixed(2)}
              </p>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t text-center">
            <p className="text-sm text-muted-foreground">Total Estimated</p>
            <p className="text-3xl font-bold">${(recurringTotal + oneTimeTotal).toFixed(2)}</p>
          </div>
        </Card>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-4 text-muted-foreground">Completed Rides</h2>
        
        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">Loading...</div>
        ) : history.length === 0 ? (
          <Card className="p-8 text-center">
            <History className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
            <p className="text-muted-foreground">No ride history yet</p>
            <p className="text-sm text-muted-foreground/70">Completed rides will appear here</p>
          </Card>
        ) : (
          <div className="space-y-3">
            {history.map((ride) => (
              <Card 
                key={ride.id} 
                className="p-4"
                style={{ borderLeftWidth: 4, borderLeftColor: getKidColor(ride.kidId) }}
                data-testid={`card-history-${ride.id}`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{ride.kidName}</span>
                    <Badge variant={ride.isRecurring ? "default" : "secondary"}>
                      {ride.isRecurring ? "Recurring" : "One-Time"}
                    </Badge>
                  </div>
                  {ride.price && (
                    <span className="text-sm font-medium text-primary flex items-center">
                      <DollarSign className="h-3 w-3" />
                      {ride.price.toFixed(2)}
                    </span>
                  )}
                </div>
                
                <div className="space-y-1 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-3 w-3" />
                    <span>{format(new Date(ride.completedAt), "MMM d, yyyy 'at' h:mm a")}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-3 w-3" />
                    <span className="truncate">{ride.fromAddress} → {ride.toAddress}</span>
                  </div>
                  {ride.duration && (
                    <div className="flex items-center gap-2">
                      <Clock className="h-3 w-3" />
                      <span>{ride.duration} minutes</span>
                    </div>
                  )}
                  {ride.driverName && (
                    <div className="flex items-center gap-2">
                      <span>Driver: {ride.driverName}</span>
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
