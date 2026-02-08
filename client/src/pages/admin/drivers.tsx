import { useQuery } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface Driver {
  id: number;
  name: string;
  phone?: string;
  linkedUserId?: number;
  userId?: number;
}

export default function AdminDrivers() {
  const { data: drivers, isLoading } = useQuery<Driver[]>({
    queryKey: ["/api/admin/drivers"],
  });

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold" data-testid="text-drivers-title">Drivers</h2>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">All Drivers ({drivers?.length ?? 0})</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y">
              {drivers?.length === 0 && (
                <div className="p-6 text-center text-muted-foreground" data-testid="text-no-drivers">
                  No drivers found
                </div>
              )}
              {drivers?.map((driver) => (
                <div
                  key={driver.id}
                  className="flex items-center gap-3 p-4 flex-wrap"
                  data-testid={`row-driver-${driver.id}`}
                >
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="font-medium" data-testid={`text-driver-name-${driver.id}`}>
                      {driver.name}
                    </span>
                    <div className="flex items-center gap-3 flex-wrap text-sm text-muted-foreground">
                      {driver.phone && (
                        <span data-testid={`text-driver-phone-${driver.id}`}>{driver.phone}</span>
                      )}
                      {driver.linkedUserId !== undefined && (
                        <span data-testid={`text-driver-linked-${driver.id}`}>
                          Linked User: {driver.linkedUserId}
                        </span>
                      )}
                      <span data-testid={`text-driver-owner-${driver.id}`}>
                        Owner: {driver.userId}
                      </span>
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
