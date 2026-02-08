import { useQuery } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, MapPin, UserCircle, Car, CheckCircle, Activity } from "lucide-react";

export default function AdminDashboard() {
  const { data: stats, isLoading } = useQuery<{
    totalUsers: number;
    totalRoutes: number;
    totalClients: number;
    totalDrivers: number;
    activeRoutes: number;
    completedRoutes: number;
  }>({
    queryKey: ["/api/admin/stats"],
  });

  const primaryStats = [
    { label: "Total Users", value: stats?.totalUsers, icon: Users, testId: "stat-total-users" },
    { label: "Total Routes", value: stats?.totalRoutes, icon: MapPin, testId: "stat-total-routes" },
    { label: "Total Clients", value: stats?.totalClients, icon: UserCircle, testId: "stat-total-clients" },
    { label: "Total Drivers", value: stats?.totalDrivers, icon: Car, testId: "stat-total-drivers" },
  ];

  const secondaryStats = [
    { label: "Active Routes", value: stats?.activeRoutes, icon: Activity, testId: "stat-active-routes" },
    { label: "Completed Routes", value: stats?.completedRoutes, icon: CheckCircle, testId: "stat-completed-routes" },
  ];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold" data-testid="text-dashboard-title">Dashboard</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {primaryStats.map((stat) => (
          <Card key={stat.testId} data-testid={stat.testId}>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.label}
              </CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold" data-testid={`${stat.testId}-value`}>
                  {stat.value ?? 0}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {secondaryStats.map((stat) => (
          <Card key={stat.testId} data-testid={stat.testId}>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.label}
              </CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold" data-testid={`${stat.testId}-value`}>
                  {stat.value ?? 0}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
