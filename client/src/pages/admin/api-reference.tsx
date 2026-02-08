import { useQuery } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface Endpoint {
  method: string;
  path: string;
  description?: string;
  category?: string;
}

const methodColors: Record<string, string> = {
  GET: "bg-green-600 text-white",
  POST: "bg-blue-600 text-white",
  PUT: "bg-yellow-600 text-white",
  DELETE: "bg-red-600 text-white",
  PATCH: "bg-purple-600 text-white",
};

export default function AdminApiReference() {
  const { data: endpoints, isLoading } = useQuery<Endpoint[]>({
    queryKey: ["/api/admin/endpoints"],
  });

  const grouped = endpoints?.reduce<Record<string, Endpoint[]>>((acc, ep) => {
    const cat = ep.category || "Other";
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(ep);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold" data-testid="text-api-title">API Reference</h2>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {grouped &&
            Object.entries(grouped).map(([category, eps]) => (
              <Card key={category} data-testid={`card-category-${category.toLowerCase().replace(/\s+/g, "-")}`}>
                <CardHeader>
                  <CardTitle className="text-base" data-testid={`text-category-${category.toLowerCase().replace(/\s+/g, "-")}`}>
                    {category}
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="divide-y">
                    {eps.map((ep, idx) => (
                      <div
                        key={`${ep.method}-${ep.path}`}
                        className="flex items-center gap-3 p-4 flex-wrap"
                        data-testid={`row-endpoint-${idx}`}
                      >
                        <Badge
                          className={cn(
                            "no-default-hover-elevate font-mono text-xs min-w-[4rem] justify-center",
                            methodColors[ep.method] || "bg-gray-600 text-white"
                          )}
                          data-testid={`badge-method-${idx}`}
                        >
                          {ep.method}
                        </Badge>
                        <code className="text-sm font-mono" data-testid={`text-path-${idx}`}>
                          {ep.path}
                        </code>
                        {ep.description && (
                          <span className="text-sm text-muted-foreground" data-testid={`text-desc-${idx}`}>
                            {ep.description}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          {grouped && Object.keys(grouped).length === 0 && (
            <div className="text-center text-muted-foreground p-6" data-testid="text-no-endpoints">
              No endpoints found
            </div>
          )}
        </div>
      )}
    </div>
  );
}
