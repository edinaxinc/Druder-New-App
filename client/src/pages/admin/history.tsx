import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useSearch } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, ArrowLeft, X, Clock } from "lucide-react";

interface RideHistoryItem {
  id: string;
  clientNames?: string[];
  driverName?: string;
  fromAddress: string;
  fromAddressName?: string;
  toAddress: string;
  toAddressName?: string;
  completedAt: string;
  isRoundTrip?: boolean;
  price?: number;
  duration?: number;
  drivingSeconds?: number;
  waitingSeconds?: number;
  ownerId?: string;
}

interface User {
  id: string;
  fullName: string;
}

function formatDuration(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export default function AdminHistory() {
  const [, setLocation] = useLocation();
  const searchParams = useSearch();
  const params = new URLSearchParams(searchParams);
  const filterUserId = params.get("userId");
  const [search, setSearch] = useState("");

  const { data: history, isLoading } = useQuery<RideHistoryItem[]>({
    queryKey: ["/api/admin/ride-history"],
  });

  const { data: users } = useQuery<User[]>({
    queryKey: ["/api/admin/users"],
  });

  const userMap = users?.reduce<Record<string, string>>((acc, u) => {
    acc[u.id] = u.fullName;
    return acc;
  }, {}) ?? {};

  const filteredHistory = history?.filter((item) => {
    if (filterUserId && item.ownerId !== filterUserId) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        item.fromAddress?.toLowerCase().includes(q) ||
        item.toAddress?.toLowerCase().includes(q) ||
        item.fromAddressName?.toLowerCase().includes(q) ||
        item.toAddressName?.toLowerCase().includes(q) ||
        item.clientNames?.some((c) => c.toLowerCase().includes(q)) ||
        item.driverName?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filterUserName = filterUserId ? userMap[filterUserId] : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-2xl font-semibold" data-testid="text-history-title">Ride History</h2>
          <p className="text-sm text-muted-foreground mt-1">
            {filterUserName
              ? `Showing ride history for ${filterUserName}`
              : "View all completed trips across all users"}
          </p>
        </div>
      </div>

      {filterUserId && (
        <div className="flex items-center gap-2">
          <Badge variant="secondary" data-testid="badge-filter-history">
            Filtered by: {filterUserName || filterUserId}
          </Badge>
          <Button variant="ghost" size="icon" onClick={() => setLocation("/admin/history")} data-testid="button-clear-filter-history">
            <X className="h-3 w-3" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setLocation(`/admin/users/${filterUserId}`)} data-testid="button-back-user">
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to User
          </Button>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-sm text-muted-foreground" data-testid="text-history-count">
          Showing {filteredHistory?.length ?? 0} rides
        </p>
        <div className="relative w-64">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search history..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8"
            data-testid="input-search-history"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="divide-y">
              {filteredHistory?.length === 0 && (
                <div className="p-6 text-center text-muted-foreground" data-testid="text-no-history">
                  No ride history found
                </div>
              )}
              {filteredHistory?.map((item) => (
                <div
                  key={item.id}
                  className="p-4 space-y-2"
                  data-testid={`row-history-${item.id}`}
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium" data-testid={`text-history-date-${item.id}`}>
                        {new Date(item.completedAt).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                      {item.isRoundTrip && <Badge variant="outline">Round Trip</Badge>}
                    </div>
                    <span className="text-sm text-muted-foreground" data-testid={`text-history-owner-${item.id}`}>
                      {userMap[item.ownerId || ""] || "Unknown"}
                    </span>
                  </div>
                  <div className="text-sm space-y-1">
                    <div>
                      <span className="text-muted-foreground">From: </span>
                      {item.fromAddressName || item.fromAddress}
                    </div>
                    <div>
                      <span className="text-muted-foreground">To: </span>
                      {item.toAddressName || item.toAddress}
                    </div>
                    <div className="flex items-center gap-4 flex-wrap text-muted-foreground">
                      {item.clientNames && item.clientNames.length > 0 && (
                        <span>Clients: {item.clientNames.join(", ")}</span>
                      )}
                      {item.driverName && <span>Driver: {item.driverName}</span>}
                      {item.price != null && item.price > 0 && <span>${item.price.toFixed(2)}</span>}
                      {item.drivingSeconds != null && item.drivingSeconds > 0 && (
                        <span>Driving: {formatDuration(item.drivingSeconds)}</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
