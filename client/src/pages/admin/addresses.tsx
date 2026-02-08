import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useSearch } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, ArrowLeft, X, Home, MapPin, School, Church, UtensilsCrossed, Store, Building2, Trees, Hospital } from "lucide-react";

interface Address {
  id: string;
  name: string;
  address: string;
  icon?: string;
  ownerId?: string;
}

interface User {
  id: string;
  fullName: string;
}

const iconMap: Record<string, typeof MapPin> = {
  home: Home,
  school: School,
  synagogue: Church,
  restaurant: UtensilsCrossed,
  store: Store,
  office: Building2,
  park: Trees,
  hospital: Hospital,
  other: MapPin,
};

export default function AdminAddresses() {
  const [, setLocation] = useLocation();
  const searchParams = useSearch();
  const params = new URLSearchParams(searchParams);
  const filterUserId = params.get("userId");
  const [search, setSearch] = useState("");

  const { data: addresses, isLoading } = useQuery<Address[]>({
    queryKey: ["/api/admin/addresses"],
  });

  const { data: users } = useQuery<User[]>({
    queryKey: ["/api/admin/users"],
  });

  const userMap = users?.reduce<Record<string, string>>((acc, u) => {
    acc[u.id] = u.fullName;
    return acc;
  }, {}) ?? {};

  const filteredAddresses = addresses?.filter((addr) => {
    if (filterUserId && addr.ownerId !== filterUserId) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        addr.name?.toLowerCase().includes(q) ||
        addr.address?.toLowerCase().includes(q) ||
        userMap[addr.ownerId || ""]?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filterUserName = filterUserId ? userMap[filterUserId] : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-2xl font-semibold" data-testid="text-addresses-title">All Addresses</h2>
          <p className="text-sm text-muted-foreground mt-1">
            {filterUserName
              ? `Showing addresses for ${filterUserName}`
              : "View all saved addresses across all users"}
          </p>
        </div>
      </div>

      {filterUserId && (
        <div className="flex items-center gap-2">
          <Badge variant="secondary" data-testid="badge-filter-addresses">
            Filtered by: {filterUserName || filterUserId}
          </Badge>
          <Button variant="ghost" size="icon" onClick={() => setLocation("/admin/addresses")} data-testid="button-clear-filter-addresses">
            <X className="h-3 w-3" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setLocation(`/admin/users/${filterUserId}`)} data-testid="button-back-user">
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to User
          </Button>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-sm text-muted-foreground" data-testid="text-addresses-count">
          Showing {filteredAddresses?.length ?? 0} addresses
        </p>
        <div className="relative w-64">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search addresses..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8"
            data-testid="input-search-addresses"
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
              <table className="w-full" data-testid="table-addresses">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Name</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Address</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Type</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Owner</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAddresses?.length === 0 && (
                    <tr>
                      <td colSpan={4} className="p-6 text-center text-muted-foreground" data-testid="text-no-addresses">
                        No addresses found
                      </td>
                    </tr>
                  )}
                  {filteredAddresses?.map((addr) => {
                    const IconComponent = iconMap[addr.icon || "other"] || MapPin;
                    return (
                      <tr key={addr.id} className="border-b last:border-b-0" data-testid={`row-address-${addr.id}`}>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <IconComponent className="h-4 w-4 text-muted-foreground shrink-0" />
                            <span className="font-medium" data-testid={`text-address-name-${addr.id}`}>
                              {addr.name}
                            </span>
                          </div>
                        </td>
                        <td className="p-4 text-sm text-muted-foreground max-w-[300px] truncate" data-testid={`text-address-addr-${addr.id}`}>
                          {addr.address}
                        </td>
                        <td className="p-4">
                          <Badge variant="outline" className="capitalize">
                            {addr.icon || "other"}
                          </Badge>
                        </td>
                        <td className="p-4 text-sm text-muted-foreground" data-testid={`text-address-owner-${addr.id}`}>
                          {userMap[addr.ownerId || ""] || "Unknown"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
