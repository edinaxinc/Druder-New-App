import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useSearch } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, ArrowLeft, X } from "lucide-react";

interface RouteItem {
  id: string;
  pickupTime?: string;
  fromAddress?: string;
  fromAddressName?: string;
  toAddress?: string;
  toAddressName?: string;
  clientNames?: string[];
  driverName?: string;
  ownerId?: string;
  isCompleted?: boolean;
  isDisabled?: boolean;
  scheduledDate?: string;
  day?: string;
  isOneTime?: boolean;
}

interface User {
  id: string;
  fullName: string;
}

function getStatusBadge(route: RouteItem) {
  if (route.isCompleted) return <Badge variant="secondary">Completed</Badge>;
  if (route.isDisabled) return <Badge variant="outline">Disabled</Badge>;
  return <Badge variant="default">Active</Badge>;
}

export default function AdminRoutes() {
  const [, setLocation] = useLocation();
  const searchParams = useSearch();
  const params = new URLSearchParams(searchParams);
  const filterUserId = params.get("userId");
  const [search, setSearch] = useState("");

  const { data: routes, isLoading } = useQuery<RouteItem[]>({
    queryKey: ["/api/admin/routes"],
  });

  const { data: users } = useQuery<User[]>({
    queryKey: ["/api/admin/users"],
  });

  const userMap = users?.reduce<Record<string, string>>((acc, u) => {
    acc[u.id] = u.fullName;
    return acc;
  }, {}) ?? {};

  const filteredRoutes = routes?.filter((route) => {
    if (filterUserId && route.ownerId !== filterUserId) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        route.fromAddress?.toLowerCase().includes(q) ||
        route.toAddress?.toLowerCase().includes(q) ||
        route.fromAddressName?.toLowerCase().includes(q) ||
        route.toAddressName?.toLowerCase().includes(q) ||
        route.clientNames?.some((c) => c.toLowerCase().includes(q)) ||
        route.driverName?.toLowerCase().includes(q) ||
        route.pickupTime?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filterUserName = filterUserId ? userMap[filterUserId] : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-2xl font-semibold" data-testid="text-routes-title">All Routes</h2>
          <p className="text-sm text-muted-foreground mt-1">
            {filterUserName
              ? `Showing routes for ${filterUserName}`
              : "View all routes across all users"}
          </p>
        </div>
      </div>

      {filterUserId && (
        <div className="flex items-center gap-2">
          <Badge variant="secondary" data-testid="badge-filter-routes">
            Filtered by: {filterUserName || filterUserId}
          </Badge>
          <Button variant="ghost" size="icon" onClick={() => setLocation("/admin/routes")} data-testid="button-clear-filter-routes">
            <X className="h-3 w-3" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setLocation(`/admin/users/${filterUserId}`)} data-testid="button-back-user">
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to User
          </Button>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-sm text-muted-foreground" data-testid="text-routes-count">
          Showing {filteredRoutes?.length ?? 0} routes
        </p>
        <div className="relative w-64">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search routes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8"
            data-testid="input-search-routes"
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
              {filteredRoutes?.length === 0 && (
                <div className="p-6 text-center text-muted-foreground" data-testid="text-no-routes">
                  No routes found
                </div>
              )}
              {filteredRoutes?.map((route) => (
                <div
                  key={route.id}
                  className="p-4 space-y-2"
                  data-testid={`row-route-${route.id}`}
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 flex-wrap">
                      {route.pickupTime && (
                        <span className="font-medium" data-testid={`text-route-time-${route.id}`}>
                          {route.pickupTime}
                        </span>
                      )}
                      {getStatusBadge(route)}
                      {route.isOneTime && <Badge variant="outline">One-time</Badge>}
                    </div>
                    <span className="text-sm text-muted-foreground" data-testid={`text-route-owner-${route.id}`}>
                      {userMap[route.ownerId || ""] || "Unknown"}
                    </span>
                  </div>
                  <div className="text-sm space-y-1">
                    <div data-testid={`text-route-from-${route.id}`}>
                      <span className="text-muted-foreground">From: </span>
                      {route.fromAddressName || route.fromAddress}
                    </div>
                    <div data-testid={`text-route-to-${route.id}`}>
                      <span className="text-muted-foreground">To: </span>
                      {route.toAddressName || route.toAddress}
                    </div>
                    <div className="flex items-center gap-4 flex-wrap text-muted-foreground">
                      {route.clientNames && route.clientNames.length > 0 && (
                        <span data-testid={`text-route-clients-${route.id}`}>
                          Clients: {route.clientNames.join(", ")}
                        </span>
                      )}
                      {route.driverName && (
                        <span data-testid={`text-route-driver-${route.id}`}>
                          Driver: {route.driverName}
                        </span>
                      )}
                      {route.scheduledDate && (
                        <span data-testid={`text-route-date-${route.id}`}>
                          {route.scheduledDate}
                        </span>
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
