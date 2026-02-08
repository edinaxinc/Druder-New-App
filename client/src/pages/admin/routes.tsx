import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Search } from "lucide-react";

interface RouteItem {
  id: string;
  pickupTime?: string;
  fromAddress?: string;
  toAddress?: string;
  clientNames?: string[];
  driverName?: string;
  ownerId?: string;
  isCompleted?: boolean;
  isDisabled?: boolean;
  scheduledDate?: string;
}

function getStatusBadge(route: RouteItem) {
  if (route.isCompleted) {
    return <Badge variant="secondary" data-testid={`badge-status-${route.id}`}>Completed</Badge>;
  }
  if (route.isDisabled) {
    return <Badge variant="outline" data-testid={`badge-status-${route.id}`}>Disabled</Badge>;
  }
  return <Badge variant="default" data-testid={`badge-status-${route.id}`}>Active</Badge>;
}

export default function AdminRoutes() {
  const [search, setSearch] = useState("");

  const { data: routes, isLoading } = useQuery<RouteItem[]>({
    queryKey: ["/api/admin/routes"],
  });

  const filteredRoutes = routes?.filter((route) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      route.fromAddress?.toLowerCase().includes(q) ||
      route.toAddress?.toLowerCase().includes(q) ||
      route.clientNames?.some((c) => c.toLowerCase().includes(q)) ||
      route.driverName?.toLowerCase().includes(q) ||
      route.pickupTime?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h2 className="text-2xl font-semibold" data-testid="text-routes-title">Routes</h2>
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
          <CardHeader>
            <CardTitle className="text-base">
              All Routes ({filteredRoutes?.length ?? 0})
            </CardTitle>
          </CardHeader>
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
                    </div>
                    <span className="text-sm text-muted-foreground" data-testid={`text-route-owner-${route.id}`}>
                      Owner: {route.ownerId || "N/A"}
                    </span>
                  </div>
                  <div className="text-sm space-y-1">
                    {route.fromAddress && (
                      <div data-testid={`text-route-from-${route.id}`}>
                        <span className="text-muted-foreground">From: </span>
                        {route.fromAddress}
                      </div>
                    )}
                    {route.toAddress && (
                      <div data-testid={`text-route-to-${route.id}`}>
                        <span className="text-muted-foreground">To: </span>
                        {route.toAddress}
                      </div>
                    )}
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
                          Date: {route.scheduledDate}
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
