import { useMutation } from "@tanstack/react-query";
import { InsertRoute } from "@shared/schema";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useCreateRoute } from "@/contexts/create-route-context";
import { CreateRouteSheet } from "@/components/create-route-sheet";

export function GlobalCreateRouteSheet() {
  const { isOpen, closeCreateSheet } = useCreateRoute();
  const { toast } = useToast();

  const createMutation = useMutation({
    mutationFn: async (route: InsertRoute) => {
      const res = await apiRequest("POST", "/api/routes", route);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/routes"] });
      closeCreateSheet();
      toast({ title: "Route created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create route", variant: "destructive" });
    },
  });

  return (
    <CreateRouteSheet
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) closeCreateSheet();
      }}
      onSubmit={(route) => createMutation.mutate(route)}
      isPending={createMutation.isPending}
    />
  );
}
