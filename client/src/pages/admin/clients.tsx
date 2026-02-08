import { useQuery } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface Client {
  id: string;
  name: string;
  color?: string;
  phone?: string;
  ownerId?: string;
}

export default function AdminClients() {
  const { data: clients, isLoading } = useQuery<Client[]>({
    queryKey: ["/api/admin/clients"],
  });

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold" data-testid="text-clients-title">Clients</h2>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">All Clients ({clients?.length ?? 0})</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y">
              {clients?.length === 0 && (
                <div className="p-6 text-center text-muted-foreground" data-testid="text-no-clients">
                  No clients found
                </div>
              )}
              {clients?.map((client) => (
                <div
                  key={client.id}
                  className="flex items-center gap-3 p-4 flex-wrap"
                  data-testid={`row-client-${client.id}`}
                >
                  {client.color && (
                    <div
                      className="h-3 w-3 rounded-full shrink-0"
                      style={{ backgroundColor: client.color }}
                      data-testid={`dot-client-color-${client.id}`}
                    />
                  )}
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="font-medium" data-testid={`text-client-name-${client.id}`}>
                      {client.name}
                    </span>
                    <div className="flex items-center gap-3 flex-wrap text-sm text-muted-foreground">
                      {client.phone && (
                        <span data-testid={`text-client-phone-${client.id}`}>{client.phone}</span>
                      )}
                      <span data-testid={`text-client-owner-${client.id}`}>
                        Owner: {client.ownerId || "N/A"}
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
