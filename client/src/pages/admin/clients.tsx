import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useSearch } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, ArrowLeft, X } from "lucide-react";

interface Client {
  id: string;
  name: string;
  color?: string;
  phone?: string;
  ownerId?: string;
}

interface User {
  id: string;
  fullName: string;
}

export default function AdminClients() {
  const [, setLocation] = useLocation();
  const searchParams = useSearch();
  const params = new URLSearchParams(searchParams);
  const filterUserId = params.get("userId");
  const [search, setSearch] = useState("");

  const { data: clients, isLoading } = useQuery<Client[]>({
    queryKey: ["/api/admin/clients"],
  });

  const { data: users } = useQuery<User[]>({
    queryKey: ["/api/admin/users"],
  });

  const userMap = users?.reduce<Record<string, string>>((acc, u) => {
    acc[u.id] = u.fullName;
    return acc;
  }, {}) ?? {};

  const filteredClients = clients?.filter((client) => {
    if (filterUserId && client.ownerId !== filterUserId) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        client.name?.toLowerCase().includes(q) ||
        client.phone?.toLowerCase().includes(q) ||
        userMap[client.ownerId || ""]?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filterUserName = filterUserId ? userMap[filterUserId] : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-2xl font-semibold" data-testid="text-clients-title">All Clients</h2>
          <p className="text-sm text-muted-foreground mt-1">
            {filterUserName
              ? `Showing clients for ${filterUserName}`
              : "View all clients across all users"}
          </p>
        </div>
      </div>

      {filterUserId && (
        <div className="flex items-center gap-2">
          <Badge variant="secondary" data-testid="badge-filter-clients">
            Filtered by: {filterUserName || filterUserId}
          </Badge>
          <Button variant="ghost" size="icon" onClick={() => setLocation("/admin/clients")} data-testid="button-clear-filter-clients">
            <X className="h-3 w-3" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setLocation(`/admin/users/${filterUserId}`)} data-testid="button-back-user">
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to User
          </Button>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-sm text-muted-foreground" data-testid="text-clients-count">
          Showing {filteredClients?.length ?? 0} clients
        </p>
        <div className="relative w-64">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search clients..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8"
            data-testid="input-search-clients"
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
              <table className="w-full" data-testid="table-clients">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Client</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Phone</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Owner</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredClients?.length === 0 && (
                    <tr>
                      <td colSpan={3} className="p-6 text-center text-muted-foreground" data-testid="text-no-clients">
                        No clients found
                      </td>
                    </tr>
                  )}
                  {filteredClients?.map((client) => (
                    <tr key={client.id} className="border-b last:border-b-0" data-testid={`row-client-${client.id}`}>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          {client.color && (
                            <div
                              className="h-3 w-3 rounded-full shrink-0"
                              style={{ backgroundColor: client.color }}
                              data-testid={`dot-client-color-${client.id}`}
                            />
                          )}
                          <span className="font-medium" data-testid={`text-client-name-${client.id}`}>
                            {client.name}
                          </span>
                        </div>
                      </td>
                      <td className="p-4 text-sm text-muted-foreground" data-testid={`text-client-phone-${client.id}`}>
                        {client.phone || "N/A"}
                      </td>
                      <td className="p-4 text-sm text-muted-foreground" data-testid={`text-client-owner-${client.id}`}>
                        {userMap[client.ownerId || ""] || "Unknown"}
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
