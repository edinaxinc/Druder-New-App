import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useSearch } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, ArrowLeft, X, Link2 } from "lucide-react";

interface Driver {
  id: string;
  name: string;
  phone?: string;
  userId?: string;
  ownerId?: string;
}

interface User {
  id: string;
  fullName: string;
}

export default function AdminDrivers() {
  const [, setLocation] = useLocation();
  const searchParams = useSearch();
  const params = new URLSearchParams(searchParams);
  const filterUserId = params.get("userId");
  const [search, setSearch] = useState("");

  const { data: drivers, isLoading } = useQuery<Driver[]>({
    queryKey: ["/api/admin/drivers"],
  });

  const { data: users } = useQuery<User[]>({
    queryKey: ["/api/admin/users"],
  });

  const userMap = users?.reduce<Record<string, string>>((acc, u) => {
    acc[u.id] = u.fullName;
    return acc;
  }, {}) ?? {};

  const filteredDrivers = drivers?.filter((driver) => {
    if (filterUserId && driver.ownerId !== filterUserId) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        driver.name?.toLowerCase().includes(q) ||
        driver.phone?.toLowerCase().includes(q) ||
        userMap[driver.ownerId || ""]?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filterUserName = filterUserId ? userMap[filterUserId] : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-2xl font-semibold" data-testid="text-drivers-title">All Drivers</h2>
          <p className="text-sm text-muted-foreground mt-1">
            {filterUserName
              ? `Showing drivers for ${filterUserName}`
              : "View all drivers across all users"}
          </p>
        </div>
      </div>

      {filterUserId && (
        <div className="flex items-center gap-2">
          <Badge variant="secondary" data-testid="badge-filter-drivers">
            Filtered by: {filterUserName || filterUserId}
          </Badge>
          <Button variant="ghost" size="icon" onClick={() => setLocation("/admin/drivers")} data-testid="button-clear-filter-drivers">
            <X className="h-3 w-3" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setLocation(`/admin/users/${filterUserId}`)} data-testid="button-back-user">
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to User
          </Button>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-sm text-muted-foreground" data-testid="text-drivers-count">
          Showing {filteredDrivers?.length ?? 0} drivers
        </p>
        <div className="relative w-64">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search drivers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8"
            data-testid="input-search-drivers"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full" data-testid="table-drivers">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Driver</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Phone</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Linked User</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Owner</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDrivers?.length === 0 && (
                    <tr>
                      <td colSpan={4} className="p-6 text-center text-muted-foreground" data-testid="text-no-drivers">
                        No drivers found
                      </td>
                    </tr>
                  )}
                  {filteredDrivers?.map((driver) => (
                    <tr key={driver.id} className="border-b last:border-b-0" data-testid={`row-driver-${driver.id}`}>
                      <td className="p-4">
                        <span className="font-medium" data-testid={`text-driver-name-${driver.id}`}>
                          {driver.name}
                        </span>
                      </td>
                      <td className="p-4 text-sm text-muted-foreground" data-testid={`text-driver-phone-${driver.id}`}>
                        {driver.phone || "N/A"}
                      </td>
                      <td className="p-4">
                        {driver.userId ? (
                          <Badge variant="secondary" className="gap-1" data-testid={`badge-driver-linked-${driver.id}`}>
                            <Link2 className="h-3 w-3" />
                            {userMap[driver.userId] || driver.userId}
                          </Badge>
                        ) : (
                          <span className="text-sm text-muted-foreground">Not linked</span>
                        )}
                      </td>
                      <td className="p-4 text-sm text-muted-foreground" data-testid={`text-driver-owner-${driver.id}`}>
                        {userMap[driver.ownerId || ""] || "Unknown"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
